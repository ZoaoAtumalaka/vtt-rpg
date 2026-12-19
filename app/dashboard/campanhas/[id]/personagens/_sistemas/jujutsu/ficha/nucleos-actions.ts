"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "../../../../../../../../lib/prisma";
import { filtroFichaJujutsu } from "./acesso-ficha-jujutsu";
import { lerAjustesDoFormulario } from "./combate-jujutsu";
import {
  especieComNucleos, lerNucleos, limiteNomeNucleo, numerosNucleos,
  validarAtributosNucleo, type Nucleo,
} from "./nucleos-jujutsu";

import { calcularTalentoCoringa } from "./talento-coringa";

export async function salvarNucleo(
  campanhaId: string,
  personagemId: string,
  numero: number,
  campo: "nome" | "atributos" | "combate" | "coringa",
  _anterior: string | null,
  formulario: FormData,
): Promise<string> {
  const nucleoId = numerosNucleos.find((id) => id === numero);
  if (!nucleoId) return "Núcleo inválido.";

  let alteracao: Nucleo;
  if (campo === "nome") {
    const valor = formulario.get("nome");
    if (typeof valor !== "string" || valor.trim().length > limiteNomeNucleo) {
      return "Informe um nome de até 80 caracteres.";
    }
    alteracao = { nome: valor.trim() };
  } else if (campo === "atributos" && nucleoId !== 1) {
    const atributos = validarAtributosNucleo((id) => {
      const valor = formulario.get(id);
      return typeof valor === "string" && /^-?\d+$/.test(valor) ? Number(valor) : null;
    });
    if (!atributos) return "Distribua +3, +2, 0 e −1 uma vez cada.";
    alteracao = { atributos };
  } else if (campo === "combate" && nucleoId !== 1) {
    const ajustesCombate = lerAjustesDoFormulario(formulario);
    if (!ajustesCombate) return "Informe ajustes de combate em números inteiros.";
    alteracao = { ajustesCombate };
  } else if (campo === "coringa") {
    const talentoId = formulario.get("talentoId");
    if (typeof talentoId !== "string" || !talentoId) return "Escolha um Talento Inicial.";
    alteracao = { talentoCoringaId: talentoId };
  } else {
    return "Esse ajuste não está disponível para este núcleo.";
  }

  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro) return "Ficha inválida.";

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const salvo = await prisma.$transaction(async (tx) => {
        const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
        const ficha = personagem?.dados;
        if (!ficha || typeof ficha !== "object" || Array.isArray(ficha) || ficha.especieId !== especieComNucleos) {
          return "Os núcleos só podem ser ajustados nesta ficha de Corpo Amaldiçoado.";
        }

        const nucleos = lerNucleos(ficha.nucleos);
        let talentoInicialId: string | undefined;
        if (campo === "coringa") {
          const selecao = calcularTalentoCoringa(ficha, nucleoId);
          const talento = selecao.grupos.flatMap(({ talentos }) => talentos)
            .find(({ id }) => id === alteracao.talentoCoringaId);
          if (!talento) return "Escolha um Talento Inicial da lista.";
          if (talento.motivo) return talento.motivo;
          if (nucleoId === 1) {
            talentoInicialId = talento.id;
          } else {
            nucleos[nucleoId] = { ...nucleos[nucleoId], talentoCoringaId: talento.id };
          }
        } else {
          nucleos[nucleoId] = { ...nucleos[nucleoId], ...alteracao };
        }
        const versao = ficha.versaoFichaFeiticeiro;
        const versaoAtual = typeof versao === "number" && Number.isSafeInteger(versao) ? versao : 0;
        const atualizado = await tx.personagem.updateMany({
          where: filtro,
          data: { dados: {
            ...ficha,
            nucleos,
            ...(talentoInicialId && { talentoInicialId, versaoFichaFeiticeiro: versaoAtual + 1 }),
          } },
        });
        return atualizado.count === 1 ? "" : "Ficha indisponível.";
      }, { isolationLevel: "Serializable" });

      if (salvo) return salvo;
      revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      return "";
    } catch (erro) {
      if (typeof erro === "object" && erro && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente novamente.";
}
