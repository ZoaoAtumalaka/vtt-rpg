"use server";

import { autorRolagem, salvarRolagem } from "./autor-rolagem";

import { randomInt } from "node:crypto";
import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { nomeDaConta } from "../../../../../../lib/supabase/conta";
import { eSelecaoDeDados, lerDano, type DanoArma } from "./tipos-de-dados";
import { personagemEstaMorto } from "../../../../../../lib/estado-personagem";
import { acessoFichaJujutsu } from "../_sistemas/jujutsu/ficha/acesso-ficha-jujutsu";
import { capacidadeInventario, totalEspacos, validarItensInventario } from "../_sistemas/jujutsu/criacao/equipamentos-jujutsu";
import { modoDaCondicao } from "../../condicoes-jujutsu";
import { lerTurnoCondicoes } from "../../efeitos-condicoes";
import { calcularProgressaoFicha } from "../_sistemas/jujutsu/ficha/progressao-jujutsu";
import { calcularTalentoCoringa } from "../_sistemas/jujutsu/ficha/talento-coringa";
import { especieComNucleos } from "../_sistemas/jujutsu/ficha/nucleos-jujutsu";
import { modificadores, type MetadadosTeste, type Pedido } from "../_sistemas/jujutsu/ficha/testes-jujutsu";

export async function rolar(campanhaId: string, personagemId: string, pedido: Pedido) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string" || !pedido) return null;
  const acesso = await acessoFichaJujutsu(campanhaId, personagemId);
  if (!acesso) return null;
  const { filtro, usuarioId } = acesso;
  return prisma.$transaction(async (tx) => {
    const { contexto } = pedido;
    if (contexto && !["desviar", "ataque", "escapar"].includes(contexto)) return null;
    if (contexto === "desviar" && (pedido.atributo !== "agilidade" || pedido.pericia !== "Reflexos")) return null;
    if (contexto === "ataque" && !["Luta", "Pontaria"].includes(pedido.pericia ?? "")) return null;
    if (contexto === "escapar" && (pedido.atributo !== "vigor" || pedido.pericia !== undefined)) return null;
    const ficha = await tx.personagem.findFirst({
      where: { AND: [filtro, { participacao: { is: { campanha: { is: { encerradaEm: null } } } } }] },
      select: { nome: true, dados: true },
    });
    if (!ficha) return null;
    const valores = modificadores(ficha.dados, pedido);
    if (!valores) return null;
    const estado = await lerTurnoCondicoes(tx, personagemId);
    if (contexto === "escapar" && !estado.ativas.some(item => item.id === "agarrado")) return null;
    const fichaDados = ficha.dados as Record<string, unknown>;
    const itens = validarItensInventario(fichaDados.itensInventario) ?? [];
    const progressao = calcularProgressaoFicha(fichaDados);
    const forma = fichaDados.especieId === especieComNucleos ? calcularTalentoCoringa(fichaDados, pedido.nucleo) : null;
    const vigor = (forma?.contexto ?? progressao).atributosFinais.vigor;
    const bemEquipado = (forma ? (forma.atual?.motivo ? null : forma.atual?.id) : fichaDados.talentoInicialId) === "bem-equipado"
      || progressao.progressao.evolucoes.some(item => item.talentoId === "bem-equipado");
    const cargaExcedida = typeof vigor === "number"
      && totalEspacos(itens) > capacidadeInventario(vigor, bemEquipado ? "bem-equipado" : null);
    const modo = modoDaCondicao(estado.ativas, pedido, cargaExcedida);
    const valoresDados = Array.from({ length: modo === "normal" ? 1 : 2 }, () => randomInt(1, 21));
    const dado = modo === "desvantagem" ? Math.min(...valoresDados) : Math.max(...valoresDados);
    const meta: MetadadosTeste = { modo, dados: valoresDados.map(valor => ({ faces: 20, valor })) };
    const registro = await salvarRolagem(tx, {
      data: { autor: autorRolagem(campanhaId, usuarioId), campanhaId, personagem: ficha.nome, ...valores, dado,
        ...(modo !== "normal" ? { dados: meta } : {}) },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function rolarDadosLivres(campanhaId: string, selecao: number[], personagemId?: string, secreta = false, ataque?: DanoArma) {
  if (typeof campanhaId !== "string" || !uuid.test(campanhaId) || !eSelecaoDeDados(selecao) || typeof secreta !== "boolean") return null;
  const dano = ataque && lerDano(ataque.formula);
  if (ataque !== undefined && (!personagemId || !dano || typeof ataque.nome !== "string" ||
    !ataque.nome.trim() || ataque.nome.length > 100 || dano.dados.join() !== selecao.join())) return null;
  if (personagemId !== undefined && (typeof personagemId !== "string" || !uuid.test(personagemId))) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;

  return prisma.$transaction(async tx => {
    // Só o nome e o estado de morte são necessários para os dados livres.
    const [acesso] = await tx.$queryRaw<{
      mestre: boolean; sistema: string; nome: string | null; estado: unknown;
    }[]>`
      SELECT c."mestreId" = ${usuarioId}::uuid AS mestre, c.sistema, p.nome,
             jsonb_build_object('mortoEm', p.dados->'mortoEm') AS estado
      FROM public."Campanha" c
      LEFT JOIN public."Personagem" p ON p."campanhaId" = c.id
        AND p.id = ${personagemId ?? null}::uuid
        AND (c."mestreId" = ${usuarioId}::uuid OR p."usuarioId" = ${usuarioId}::uuid)
      WHERE c.id = ${campanhaId}::uuid AND c."encerradaEm" IS NULL
        AND (c.sistema <> 'Generico' OR jsonb_typeof(c."modeloGenerico") = 'object')
        AND (c."mestreId" = ${usuarioId}::uuid OR EXISTS (
          SELECT FROM public."Participacao" WHERE "campanhaId" = c.id AND "usuarioId" = ${usuarioId}::uuid
        ))`;
    if (!acesso || (secreta && !acesso.mestre)) return null;
    if (personagemId && (acesso.nome === null ||
      (acesso.sistema === "Yacidia" && personagemEstaMorto(acesso.estado)))) return null;
    const personagem = acesso.nome ?? (acesso.mestre ? "Mestre" : nomeDaConta(data.claims.user_metadata?.nome) || "Jogador");
    const dados = selecao.map(faces => ({ faces, valor: randomInt(1, faces + 1) }));
    const primeiro = dados[0];
    const registro = await salvarRolagem(tx, {
      data: {
        autor: autorRolagem(campanhaId, usuarioId), campanhaId, personagem, faces: primeiro.faces,
        secreta, dado: primeiro.valor, treino: 0,
        // Reutiliza a fórmula de soma validada pelo banco e exibida no histórico.
        ...(ataque && dano ? {
          livre: false, atributo: "Dano · " + ataque.nome, bonus: dano.bonus,
          dados: { sistema: "Generico", modo: "soma", alvo: 1, dados,
            total: dados.reduce((total, d) => total + d.valor, dano.bonus) },
        } : { livre: true, atributo: "Rolagem livre", bonus: 0, dados }),
      },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}
