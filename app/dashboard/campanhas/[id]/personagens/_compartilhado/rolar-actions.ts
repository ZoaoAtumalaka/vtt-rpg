"use server";

import { randomInt } from "node:crypto";
import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { nomeDaConta } from "../../../../../../lib/supabase/conta";
import { eSelecaoDeDados } from "./tipos-de-dados";
import { personagemEstaMorto } from "../../../../../../lib/estado-personagem";
import { filtroFichaJujutsu } from "../_sistemas/jujutsu/ficha/acesso-ficha-jujutsu";
import { capacidadeInventario, totalEspacos, validarItensInventario } from "../_sistemas/jujutsu/criacao/equipamentos-jujutsu";
import { modoDaCondicao } from "../../condicoes-jujutsu";
import { lerTurnoCondicoes } from "../../efeitos-condicoes";
import { calcularProgressaoFicha } from "../_sistemas/jujutsu/ficha/progressao-jujutsu";
import { calcularTalentoCoringa } from "../_sistemas/jujutsu/ficha/talento-coringa";
import { especieComNucleos } from "../_sistemas/jujutsu/ficha/nucleos-jujutsu";
import { modificadores, type MetadadosTeste, type Pedido } from "../_sistemas/jujutsu/ficha/testes-jujutsu";

export async function rolar(campanhaId: string, personagemId: string, pedido: Pedido) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string" || !pedido) return null;
  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro) return null;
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
    const registro = await tx.rolagem.create({
      data: { campanhaId, personagem: ficha.nome, ...valores, dado,
        ...(modo !== "normal" ? { dados: meta } : {}) },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function rolarDadosLivres(campanhaId: string, selecao: number[], personagemId?: string, secreta = false) {
  if (typeof campanhaId !== "string" || !uuid.test(campanhaId) || !eSelecaoDeDados(selecao) || typeof secreta !== "boolean") return null;
  if (personagemId !== undefined && (typeof personagemId !== "string" || !uuid.test(personagemId))) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;

  return prisma.$transaction(async tx => {
    const campanha = await tx.campanha.findFirst({
      where: {
        id: campanhaId,
        encerradaEm: null,
        OR: [{ mestreId: usuarioId }, { participacoes: { some: { usuarioId } } }],
      },
      select: { mestreId: true, sistema: true, modeloGenerico: true },
    });
    if (!campanha || (campanha.sistema === "Generico" && !campanha.modeloGenerico)) return null;

    const mestre = campanha.mestreId === usuarioId;
    if (secreta && !mestre) return null;
    let personagem = mestre ? "Mestre" : nomeDaConta(data.claims.user_metadata?.nome) || "Jogador";
    if (personagemId) {
      const ficha = await tx.personagem.findFirst({
        where: { id: personagemId, campanhaId, ...(mestre ? {} : { usuarioId }) },
        select: { nome: true, dados: true },
      });
      if (!ficha || (campanha.sistema === "Yacidia" && personagemEstaMorto(ficha.dados))) return null;
      personagem = ficha.nome;
    }
    const dados = selecao.map(faces => ({ faces, valor: randomInt(1, faces + 1) }));
    const primeiro = dados[0];
    const registro = await tx.rolagem.create({
      data: {
        campanhaId, personagem, faces: primeiro.faces, livre: true, secreta, dado: primeiro.valor, dados,
        atributo: "Rolagem livre", bonus: 0, treino: 0,
      },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}
