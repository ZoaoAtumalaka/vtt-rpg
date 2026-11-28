"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { especies } from "../novo/especies-jujutsu";
import { bonusRecursosDaProgressao, lerProgressao } from "./progressao-jujutsu";
import {
  calcularRecursosJujutsu,
  lerRecursosGastos,
  limiteAtualDoRecurso,
  recursosJujutsu,
} from "./recursos-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function ajustarRecursoPersonagem(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  if (
    typeof campanhaId !== "string" ||
    typeof personagemId !== "string" ||
    !formatoUuid.test(campanhaId) ||
    !formatoUuid.test(personagemId)
  ) {
    return "Ficha inválida.";
  }

  const acao = formData.get("ajuste");
  const recurso = recursosJujutsu.find(
    ({ id }) => acao === `${id}-gastar` || acao === `${id}-recuperar`,
  );

  if (!recurso) return "Escolha um ajuste válido.";
  const delta = acao === `${recurso.id}-gastar` ? -1 : 1;

  const filtro = {
    id: personagemId,
    campanhaId,
    participacao: { is: { campanha: { is: { sistema: "Jujutsu" } } } },
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const resultado = await prisma.$transaction(
        async (tx) => {
          const personagem = await tx.personagem.findFirst({
            where: filtro,
            select: { dados: true },
          });

          if (!personagem) return "sem-acesso";

          const dados = personagem.dados;
          const dadosFicha =
            dados && typeof dados === "object" && !Array.isArray(dados) ? dados : null;
          const especie = especies.find((opcao) => opcao.id === dadosFicha?.especieId);

          if (!dadosFicha || !especie) return "sem-especie";

          const gastos = lerRecursosGastos(dadosFicha.recursosGastos);
          const bonus = bonusRecursosDaProgressao(lerProgressao(dadosFicha.progressao));
          const { atual, maximo } = calcularRecursosJujutsu(especie, gastos, bonus)[recurso.id];
          const limite = limiteAtualDoRecurso(recurso.id, maximo);
          const novoAtual = Math.min(limite, Math.max(0, atual + delta));

          if (novoAtual !== atual) {
            const alterado = await tx.personagem.updateMany({
              where: filtro,
              data: {
                dados: {
                  ...dadosFicha,
                  recursosGastos: { ...gastos, [recurso.id]: maximo - novoAtual },
                },
              },
            });

            if (alterado.count !== 1) return "sem-acesso";
          }

          return "salvo";
        },
        { isolationLevel: "Serializable" },
      );

      if (resultado === "sem-acesso") {
        return "Você não tem permissão para ajustar os recursos desta ficha.";
      }
      if (resultado === "sem-especie") {
        return "Escolha a espécie na ficha antes de ajustar os recursos.";
      }

      const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
      revalidatePath(caminhoCampanha);
      revalidatePath(`${caminhoCampanha}/personagens/${personagemId}`);
      return "";
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "P2034"
      ) {
        continue;
      }

      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente o ajuste novamente.";
}