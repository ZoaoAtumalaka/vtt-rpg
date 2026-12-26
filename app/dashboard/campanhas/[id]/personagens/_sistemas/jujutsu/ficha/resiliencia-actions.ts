"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import { lerResiliencia } from "./resiliencia-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function ajustarResiliencia(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  const ajuste = formData.get("ajuste");
  if (!formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId) ||
      (ajuste !== "1" && ajuste !== "-1")) {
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
      const erro = await prisma.$transaction(
        async (tx) => {
          const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
          const dados = personagem?.dados;
          if (!dados || typeof dados !== "object" || Array.isArray(dados) || dados.especieId !== "humano") {
            return "Você não pode ajustar a Resiliência desta ficha.";
          }

          const resiliencia = lerResiliencia(lerResiliencia(dados.resiliencia) + Number(ajuste));
          const { count } = await tx.personagem.updateMany({
            where: filtro,
            data: { dados: { ...dados, resiliencia } },
          });
          return count === 1 ? "" : "Ficha indisponível.";
        },
        { isolationLevel: "Serializable" },
      );

      if (!erro) revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      return erro;
    } catch (erro) {
      if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente novamente.";
}
