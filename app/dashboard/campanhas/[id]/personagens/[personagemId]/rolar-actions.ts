"use server";

import { randomInt } from "node:crypto";
import { prisma } from "../../../../../../lib/prisma";
import { filtroFichaJujutsu } from "./acesso-ficha-jujutsu";
import { modificadores, type Pedido } from "./testes-jujutsu";

export async function rolar(campanhaId: string, personagemId: string, pedido: Pedido) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string" || !pedido) return null;
  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro) return null;
  return prisma.$transaction(async (tx) => {
    const ficha = await tx.personagem.findFirst({
      where: { AND: [filtro, { participacao: { is: { campanha: { is: { encerradaEm: null } } } } }] },
      select: { nome: true, dados: true },
    });
    if (!ficha) return null;
    const valores = modificadores(ficha.dados, pedido);
    if (!valores) return null;
    const registro = await tx.rolagem.create({
      data: { campanhaId, personagem: ficha.nome, ...valores, dado: randomInt(1, 21) },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}
