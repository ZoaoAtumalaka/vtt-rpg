"use server";

import { redirect } from "next/navigation";

import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import { aplicarResiliencia, lerResiliencia } from "./resiliencia-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function ajustarResiliencia(
  campanhaId: string,
  personagemId: string,
  ajustes: number[],
): Promise<number | string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  if (!formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId) ||
      !Array.isArray(ajustes) || !ajustes.length || ajustes.length > 50 ||
      !ajustes.every(passo => passo === 1 || passo === -1)) {
    return "Ajuste inválido.";
  }

  const filtro = {
    id: personagemId,
    campanhaId,
    participacao: { is: { campanha: { is: { sistema: "Jujutsu", encerradaEm: null } } } },
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
          const dados = personagem?.dados;
          if (!dados || typeof dados !== "object" || Array.isArray(dados) || dados.especieId !== "humano") {
            return "Você não pode ajustar a Resiliência desta ficha.";
          }

          const resiliencia = aplicarResiliencia(lerResiliencia(dados.resiliencia), ajustes);
          const { count } = await tx.personagem.updateMany({
            where: filtro,
            data: { dados: { ...dados, resiliencia } },
          });
          return count === 1 ? resiliencia : "Ficha indisponível.";
        },
        { isolationLevel: "Serializable" },
      );
    } catch (erro) {
      if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente novamente.";
}
