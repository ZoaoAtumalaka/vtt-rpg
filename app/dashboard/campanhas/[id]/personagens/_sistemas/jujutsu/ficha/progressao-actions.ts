"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import {
  calcularProgressaoFicha, expPorNivel, nivelMaximo, validarEvolucao,
} from "./progressao-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function ganharExperiencia(
  campanhaId: string, personagemId: string, _anterior: string, formulario: FormData,
) {
  return salvarProgressao(campanhaId, personagemId, "exp", formulario);
}

export async function removerExperiencia(
  campanhaId: string, personagemId: string, _anterior: string, formulario: FormData,
) {
  return salvarProgressao(campanhaId, personagemId, "remover-exp", formulario);
}

export async function confirmarEvolucao(
  campanhaId: string, personagemId: string, _anterior: string, formulario: FormData,
) {
  return salvarProgressao(campanhaId, personagemId, "evoluir", formulario);
}

async function salvarProgressao(
  campanhaId: string, personagemId: string, acao: "exp" | "remover-exp" | "evoluir", formulario: FormData,
): Promise<string> {
  if (
    typeof campanhaId !== "string" ||
    typeof personagemId !== "string" ||
    !formatoUuid.test(campanhaId) ||
    !formatoUuid.test(personagemId)
  ) return "Ficha inválida.";
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) redirect("/login");

  const somenteMestre = acao === "remover-exp";
  const filtro = {
    id: personagemId,
    campanhaId,
    participacao: {
      is: { campanha: { is: { sistema: "Jujutsu", ...(somenteMestre && { mestreId: usuarioId }) } } },
    },
    ...(!somenteMestre && {
      OR: [
        { usuarioId },
        { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
      ],
    }),
  };
  const semAcesso = somenteMestre
    ? "Apenas o mestre da campanha pode remover EXP."
    : "Você não tem acesso à progressão desta ficha.";

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const mensagem = await prisma.$transaction(async (tx) => {
        const ficha = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
        if (!ficha) return semAcesso;

        const origemDosDados = ficha.dados;
        const dados = origemDosDados && typeof origemDosDados === "object" && !Array.isArray(origemDosDados)
          ? origemDosDados : null;
        const contexto = calcularProgressaoFicha(dados);
        const { nivel, progressao } = contexto;

        if (nivel >= nivelMaximo) return "Este personagem já chegou ao nível máximo.";
        if (
          formulario.get("nivelAtual") !== String(nivel) ||
          formulario.get("expAtual") !== String(progressao.exp)
        ) return "A progressão mudou. Confira os valores atualizados antes de tentar de novo.";

        if (acao === "exp") {
          if (progressao.exp >= expPorNivel) return "Confirme a evolução antes de adicionar mais EXP.";
          progressao.exp += 1;
        } else if (somenteMestre) {
          if (progressao.exp === 0) return "Este personagem já está com 0 EXP.";
          progressao.exp -= 1;
        } else {
          if (progressao.exp !== expPorNivel) return "O personagem precisa de 10 EXP para evoluir.";
          if (!contexto.pronto) return "Complete a ficha do feiticeiro e da técnica para evoluir.";
          const evolucao = validarEvolucao(contexto, formulario);
          if (typeof evolucao === "string") return evolucao;

          progressao.evolucoes.push(evolucao);
          progressao.exp = 0;
        }

        const progressaoSalva = dados?.progressao;
        const progressaoAtualizada = somenteMestre && progressaoSalva &&
          typeof progressaoSalva === "object" && !Array.isArray(progressaoSalva)
          ? { ...progressaoSalva, exp: progressao.exp }
          : progressao;
        const resultado = await tx.personagem.updateMany({
          where: filtro,
          data: { dados: { ...dados, progressao: progressaoAtualizada } },
        });

        return resultado.count === 1 ? "" : semAcesso;
      }, { isolationLevel: "Serializable" });

      revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      return mensagem;
    } catch (erro) {
      if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente novamente.";
}