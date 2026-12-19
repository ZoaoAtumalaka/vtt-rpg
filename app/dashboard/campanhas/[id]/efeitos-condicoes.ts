import "server-only";

import type { Prisma } from "../../../../generated/prisma/client";
import {
  condicoesVazias, type AtualizacaoCondicoes, type CondicaoAtiva, type EstadoCondicoes,
} from "./condicoes-jujutsu";
import { resumirFicha } from "./resumo-ficha";
import { lerReducaoSangramento, lerRecursosGastos } from "./personagens/_sistemas/jujutsu/ficha/recursos-jujutsu";

type Turno = EstadoCondicoes & { turnos: number; emTurno: boolean };

export async function lerTurnoCondicoes(tx: Prisma.TransactionClient, personagemId: string): Promise<Turno> {
  const [estado] = await tx.$queryRaw<Turno[]>`
    SELECT versao, ativas, turnos, em_turno AS "emTurno"
    FROM vtt_interno.condicoes_personagem WHERE personagem_id = ${personagemId}::uuid
  `;
  return estado ?? { ...condicoesVazias, turnos: 0, emTurno: false };
}

export async function salvarEstadoCondicoes(tx: Prisma.TransactionClient, personagemId: string,
  estado: Turno, ativas: CondicaoAtiva[]) {
  const [salvo] = await tx.$queryRaw<AtualizacaoCondicoes[]>`
    INSERT INTO vtt_interno.condicoes_personagem AS c (personagem_id, ativas, turnos, em_turno)
    VALUES (${personagemId}::uuid, ${JSON.stringify(ativas)}::jsonb, ${estado.turnos}, ${estado.emTurno})
    ON CONFLICT (personagem_id) DO UPDATE SET ativas = EXCLUDED.ativas, versao = c.versao + 1,
      turnos = EXCLUDED.turnos, em_turno = EXCLUDED.em_turno
    RETURNING personagem_id AS "personagemId", versao, ativas, em_turno AS "emTurno"
  `;
  return salvo;
}

export async function aplicarPvDeCondicao(tx: Prisma.TransactionClient, personagemId: string,
  dano: number, reducao: number | undefined) {
  const [personagem] = await tx.$queryRaw<{ dados: unknown }[]>`
    SELECT dados FROM public."Personagem" WHERE id = ${personagemId}::uuid FOR UPDATE
  `;
  const dados = personagem?.dados;
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) return false;
  const ficha = dados as Record<string, unknown>;
  const recursos = resumirFicha(ficha).recursos;
  if (!recursos) return false;
  const anterior = lerReducaoSangramento(ficha.reducaoPvSangramento);
  const nova = reducao ?? anterior;
  const agora = Math.max(0, recursos.pv.atual - dano - Math.max(0, nova - anterior));
  if (agora === recursos.pv.atual && anterior === nova) return true;
  const novoMaximo = resumirFicha({ ...ficha, reducaoPvSangramento: nova }).recursos!.pv.maximo;
  const gastos = lerRecursosGastos(ficha.recursosGastos);
  gastos.pv = novoMaximo - agora;
  await tx.$executeRaw`
    UPDATE public."Personagem"
    SET dados = dados || ${JSON.stringify({
      recursosGastos: gastos, reducaoPvSangramento: nova, alteracaoPvCondicao: crypto.randomUUID(),
    })}::jsonb
    WHERE id = ${personagemId}::uuid
  `;
  return true;
}
