import "server-only";

import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "../../../../lib/prisma";
import type { AtualizacaoCondicoes } from "./condicoes-jujutsu";

export async function lerCondicoesDosPersonagens(ids: string[]) {
  if (!ids.length) return {};
  const estados = await prisma.$queryRaw<AtualizacaoCondicoes[]>`
    SELECT personagem_id AS "personagemId", versao, ativas, em_turno AS "emTurno"
    FROM vtt_interno.condicoes_personagem
    WHERE personagem_id IN (${Prisma.join(ids.map(id => Prisma.sql`${id}::uuid`))})
  `;
  return Object.fromEntries(estados.map(({ personagemId, versao, ativas, emTurno }) => [personagemId, { versao, ativas, emTurno }]));
}
