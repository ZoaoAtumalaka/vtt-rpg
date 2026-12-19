"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { personagemEstaMorto } from "../../../../../../lib/estado-personagem";
import { prisma } from "../../../../../../lib/prisma";
import { lerIdRetrato } from "../../../../../../lib/retrato-personagem";
import { apagarRetrato } from "../../../../../../lib/retratos-storage";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function alterarDestinoPersonagem(
  campanhaId: string,
  personagemId: string,
  _mensagemAnterior: string,
  formulario: FormData,
): Promise<string> {
  if (
    typeof campanhaId !== "string" ||
    typeof personagemId !== "string" ||
    !formatoUuid.test(campanhaId) ||
    !formatoUuid.test(personagemId)
  ) {
    return "Ficha inválida.";
  }

  const operacao = formulario.get("operacao");
  if (operacao !== "matar" && operacao !== "deletar") {
    return "Ação inválida.";
  }

  const nomeDigitado = formulario.get("nome");
  const campanhaDigitada = formulario.get("campanha");
  if (typeof campanhaDigitada !== "string" || campanhaDigitada.trim() !== campanhaId) {
    return "O ID da campanha está incorreto.";
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) redirect("/login");

  const filtro = {
    id: personagemId,
    campanhaId,
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    const resultado = await prisma.$transaction(
      async (tx) => {
        const personagem = await tx.personagem.findFirst({
          where: filtro,
          select: { nome: true, usuarioId: true, dados: true },
        });

        if (!personagem) return { erro: "Personagem indisponível." };
        if (typeof nomeDigitado !== "string" || nomeDigitado.trim() !== personagem.nome.trim()) {
          return { erro: "O nome digitado precisa ser igual ao nome da ficha." };
        }

        if (operacao === "deletar") {
          const { count } = await tx.personagem.deleteMany({ where: filtro });
          return count === 1
            ? { dono: personagem.usuarioId === usuarioId, retratoId: lerIdRetrato(personagem.dados) }
            : { erro: "Personagem indisponível." };
        }

        const dados = personagem.dados;
        if (!personagemEstaMorto(dados)) {
          const ficha = dados && typeof dados === "object" && !Array.isArray(dados) ? dados : {};
          const { count } = await tx.personagem.updateMany({
            where: filtro,
            data: { dados: { ...ficha, mortoEm: new Date().toISOString() } },
          });
          if (count !== 1) return { erro: "Personagem indisponível." };
        }

        return { dono: personagem.usuarioId === usuarioId, retratoId: null };
      },
      { isolationLevel: "Serializable" },
    ).catch((erro: unknown) => {
      if (typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2034") {
        return null;
      }

      console.error("Falha ao alterar o destino do personagem.", erro);
      return { erro: "Não foi possível concluir a ação. Atualize a ficha e tente novamente." };
    });

    if (!resultado) continue;
    if ("erro" in resultado) {
      return resultado.erro ?? "Não foi possível concluir a ação.";
    }

    const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
    const caminhoFicha = `${caminhoCampanha}/personagens/${personagemId}`;

    if (operacao === "deletar" && resultado.retratoId) {
      await apagarRetrato(campanhaId, personagemId, resultado.retratoId);
    }

    revalidatePath("/dashboard/personagens");
    revalidatePath(caminhoCampanha);
    revalidatePath(caminhoFicha);

    if (operacao === "matar") redirect(caminhoFicha);
    redirect(resultado.dono ? "/dashboard/personagens" : caminhoCampanha);
  }

  return "A ficha está sendo atualizada. Tente novamente.";
}
