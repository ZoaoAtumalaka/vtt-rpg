"use server";

import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { bloquearCampanhaParaEdicao, formatoUuid } from "./edicao-campanha";
import { aplicarPvDeCondicao, lerTurnoCondicoes, salvarEstadoCondicoes } from "./efeitos-condicoes";
import { lerCondicoesDosPersonagens } from "./condicoes-dados";
import {
  aplicarCondicao, condicoesVazias, lerCondicao, regraCondicao, type AtualizacaoCondicoes,
  type CondicaoAtiva,
} from "./condicoes-jujutsu";

type Alteracao =
  | { tipo: "aplicar"; personagemId: string; condicao: CondicaoAtiva }
  | { tipo: "remover"; personagemId: string; id: string }
  | { tipo: "inicio-turno" | "fim-turno"; personagemId: string }
  | { tipo: "rodada" };
type Resultado = { erro: string } | { atualizacoes: AtualizacaoCondicoes[] };

async function usuarioAutenticado() {
  const cliente = await criarClienteSupabase();
  const { data, error } = await cliente.auth.getClaims();
  return error ? undefined : data?.claims.sub;
}

export async function lerCondicoesDaFicha(campanhaId: string, personagemId: string) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string"
      || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) return null;
  const usuarioId = await usuarioAutenticado();
  if (!usuarioId) return null;

  const ficha = await prisma.personagem.findFirst({
    where: {
      id: personagemId, campanhaId,
      participacao: { campanha: { sistema: "Jujutsu" } },
      OR: [{ usuarioId }, { participacao: { campanha: { mestreId: usuarioId } } }],
    },
    select: { id: true },
  });
  if (!ficha) return null;
  return (await lerCondicoesDosPersonagens([ficha.id]))[ficha.id] ?? condicoesVazias;
}

export async function alterarCondicoes(campanhaId: string, alteracao: Alteracao): Promise<Resultado> {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId) || !alteracao
      || !["aplicar", "remover", "rodada", "inicio-turno", "fim-turno"].includes(alteracao.tipo)) return { erro: "Alteração inválida." };
  const nova = alteracao.tipo === "aplicar" ? lerCondicao(alteracao.condicao) : null;
  if ((alteracao.tipo === "aplicar" && !nova) || (alteracao.tipo === "remover" && !regraCondicao(alteracao.id))
      || (alteracao.tipo !== "rodada" && (typeof alteracao.personagemId !== "string" || !formatoUuid.test(alteracao.personagemId)))) {
    return { erro: "Condição ou duração inválida." };
  }

  const mestreId = await usuarioAutenticado();
  if (!mestreId) return { erro: "Entre na sua conta para continuar." };

  return prisma.$transaction(async tx => {
    if (!await bloquearCampanhaParaEdicao(tx, campanhaId, mestreId)) {
      return { erro: "Apenas o mestre de uma campanha ativa pode alterar condições." };
    }
    const campanha = await tx.campanha.findFirst({
      where: { id: campanhaId, sistema: "Jujutsu" }, select: { id: true },
    });
    if (!campanha) return { erro: "Condições estão disponíveis para campanhas de Kegare." };

    if (alteracao.tipo === "rodada") {
      const atualizacoes = await tx.$queryRaw<AtualizacaoCondicoes[]>`
        UPDATE vtt_interno.condicoes_personagem AS c
        SET versao = c.versao + 1,
            ativas = COALESCE((
              SELECT jsonb_agg(
                CASE WHEN item->>'duracao' = 'rodadas'
                  THEN jsonb_set(item, '{rodadas}', to_jsonb((item->>'rodadas')::int - 1))
                  ELSE item END ORDER BY ordem)
              FROM jsonb_array_elements(c.ativas) WITH ORDINALITY AS lista(item, ordem)
              WHERE item->>'duracao' <> 'rodadas' OR (item->>'rodadas')::int > 1
            ), '[]'::jsonb)
        FROM public."Personagem" p
        WHERE p.id = c.personagem_id AND p."campanhaId" = ${campanhaId}::uuid
          AND c.ativas @> '[{"duracao":"rodadas"}]'::jsonb
        RETURNING c.personagem_id AS "personagemId", c.versao, c.ativas, c.em_turno AS "emTurno"
      `;
      for (const atualizacao of atualizacoes) {
        if (!atualizacao.ativas.some(item => item.id === "sangrando")) {
          await aplicarPvDeCondicao(tx, atualizacao.personagemId, 0, 0);
        }
      }
      return { atualizacoes };
    }

    const ficha = await tx.personagem.findFirst({
      where: { id: alteracao.personagemId, campanhaId }, select: { id: true },
    });
    if (!ficha) return { erro: "Personagem não encontrado nesta campanha." };
    const salvo = await lerTurnoCondicoes(tx, ficha.id);
    const semMudanca = { atualizacoes: [{ personagemId: ficha.id, ...salvo }] };
    if (alteracao.tipo === "inicio-turno") {
      if (salvo.emTurno) return semMudanca;
      const veneno = salvo.ativas.find(item => item.id === "envenenado")?.pv;
      if (veneno && !await aplicarPvDeCondicao(tx, ficha.id, veneno, undefined)) {
        return { erro: "Escolha a espécie da ficha para calcular os PV do veneno." };
      }
      return { atualizacoes: [await salvarEstadoCondicoes(tx, ficha.id, { ...salvo, emTurno: true }, salvo.ativas)] };
    }
    if (alteracao.tipo === "fim-turno") {
      if (!salvo.emTurno) return semMudanca;
      const turnos = salvo.turnos + 1;
      const ativas = salvo.ativas.filter(item => item.duracao !== "turno" || (item.expiraNoTurno ?? turnos) > turnos);
      if (!ativas.some(item => item.id === "sangrando")) await aplicarPvDeCondicao(tx, ficha.id, 0, 0);
      return { atualizacoes: [await salvarEstadoCondicoes(tx, ficha.id, { ...salvo, turnos, emTurno: false }, ativas)] };
    }

    if (nova?.duracao === "turno") nova.expiraNoTurno = salvo.turnos + (salvo.emTurno ? 2 : 1);
    const ativas = alteracao.tipo === "remover"
      ? salvo.ativas.filter(item => item.id !== alteracao.id)
      : aplicarCondicao(salvo.ativas, nova!);
    if (ativas === salvo.ativas || (alteracao.tipo === "remover" && ativas.length === salvo.ativas.length)) return semMudanca;
    const sangramento = ativas.find(item => item.id === "sangrando")?.pv ?? 0;
    const mudouSangramento = nova?.id === "sangrando" || (alteracao.tipo === "remover" && alteracao.id === "sangrando");
    if (mudouSangramento) {
      const aplicou = await aplicarPvDeCondicao(tx, ficha.id, 0, sangramento);
      if (!aplicou && sangramento) return { erro: "Escolha a espécie da ficha para calcular os PV do sangramento." };
    }

    return { atualizacoes: [await salvarEstadoCondicoes(tx, ficha.id, salvo, ativas)] };
  });
}

export async function levantarPersonagem(campanhaId: string, personagemId: string): Promise<AtualizacaoCondicoes | null> {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string"
      || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) return null;
  const usuarioId = await usuarioAutenticado();
  if (!usuarioId) return null;
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM public."Campanha" WHERE id = ${campanhaId}::uuid FOR UPDATE`;
    const ficha = await tx.personagem.findFirst({
      where: {
        id: personagemId, campanhaId,
        participacao: { campanha: { sistema: "Jujutsu", encerradaEm: null } },
        OR: [{ usuarioId }, { participacao: { campanha: { mestreId: usuarioId } } }],
      },
      select: { id: true },
    });
    if (!ficha) return null;
    const estado = await lerTurnoCondicoes(tx, ficha.id);
    return estado.ativas.some(item => item.id === "caido")
      ? salvarEstadoCondicoes(tx, ficha.id, estado, estado.ativas.filter(item => item.id !== "caido"))
      : { personagemId: ficha.id, ...estado };
  });
}
