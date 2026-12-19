"use server";

import { revalidatePath } from "next/cache";

import type { Prisma } from "../../../../../../../../generated/prisma/client";
import { prisma } from "../../../../../../../../lib/prisma";
import { lerTecnicaSalva } from "../criacao/atributos-tecnica-jujutsu";
import { filtroFichaJujutsu } from "./acesso-ficha-jujutsu";
import { custoMinimoExpansaoHorizontal, lerProgressao, nivelMaximo, tetoDaHabilidade } from "./progressao-jujutsu";

export type DadosHabilidade = {
  descricao: string;
  evolucao: { indice: number; nome: string; custo: number; tipo: string; modificador: string } | null;
};

function objeto(valor: Prisma.JsonValue | undefined) {
  return valor && typeof valor === "object" && !Array.isArray(valor) ? valor : null;
}

export async function salvarHabilidade(
  campanhaId: string,
  personagemId: string,
  anterior: DadosHabilidade,
  formulario: FormData,
): Promise<string> {
  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro || typeof anterior?.descricao !== "string") return "Ficha inválida.";

  const descricaoBruta = formulario.get("descricao");
  const descricao = typeof descricaoBruta === "string" ? descricaoBruta.trim() : "";
  if (!descricao) return "Preencha a descrição da habilidade.";

  const indice = anterior.evolucao?.indice;
  const nomeBruto = formulario.get("nome");
  const nome = typeof nomeBruto === "string" ? nomeBruto.trim() : "";
  const custoBruto = formulario.get("custo");
  const custo = typeof custoBruto === "string" && /^\d+$/.test(custoBruto) ? Number(custoBruto) : NaN;
  if (indice !== undefined) {
    if (!Number.isInteger(indice) || indice < 0 || indice >= nivelMaximo - 1) return "Habilidade inválida.";
    if (!nome || !Number.isSafeInteger(custo)) return "Informe o nome e um custo inteiro em energia.";
  }

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const erro = await prisma.$transaction(async (tx) => {
        const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
        const ficha = objeto(personagem?.dados);
        if (!ficha) return "Ficha indisponível ou sem permissão para editar.";

        let alteracoes: Prisma.InputJsonObject;
        if (indice === undefined) {
          const tecnica = objeto(ficha.tecnica);
          const atual = lerTecnicaSalva(tecnica);
          if (!atual) return "Esta ficha ainda não tem uma técnica registrada.";
          if (atual.habilidades !== anterior.descricao) {
            return "As habilidades iniciais mudaram. Reabra a edição para carregar o texto atual.";
          }

          const versao = ficha.versaoFichaFeiticeiro;
          const versaoAtual = typeof versao === "number" && Number.isSafeInteger(versao) ? versao : 0;
          alteracoes = { tecnica: { ...tecnica, habilidades: descricao }, versaoFichaFeiticeiro: versaoAtual + 1 };
        } else {
          const progressao = objeto(ficha.progressao);
          const evolucoes = progressao?.evolucoes;
          const evolucao = Array.isArray(evolucoes) ? objeto(evolucoes[indice]) : null;
          const tecnica = objeto(evolucao?.tecnica);
          const atual = lerProgressao(progressao).evolucoes[indice]?.tecnica;
          if (!atual || !tecnica || !Array.isArray(evolucoes)) return "Habilidade indisponível.";
          const referencia = anterior.evolucao;
          if (!referencia || atual.nome !== referencia.nome || atual.custo !== referencia.custo ||
            atual.tipo !== referencia.tipo || atual.modificador !== referencia.modificador ||
            atual.descricao !== anterior.descricao) {
            return "Esta habilidade mudou. Reabra a edição para carregar os valores atuais.";
          }
          const nivel = indice + 2;
          const minimo = atual.tipo === "horizontal" ? custoMinimoExpansaoHorizontal(atual.modificador) : 0;
          const maximo = tetoDaHabilidade(nivel);
          const energia = ficha.peculiaridadeId === "restricao-celestial" ? "PE" : "PEA";
          if (custo !== atual.custo && (custo < minimo || custo > maximo)) {
            return `Para esta expansão, informe um custo de ${minimo} a ${maximo} ${energia}.`;
          }

          const novasEvolucoes = evolucoes.map((item, posicao) => posicao === indice
            ? { ...evolucao, tecnica: { ...tecnica, nome, custo, descricao } } : item);
          alteracoes = { progressao: { ...progressao, evolucoes: novasEvolucoes } };
        }

        const atualizado = await tx.personagem.updateMany({
          where: filtro,
          data: { dados: { ...ficha, ...alteracoes } },
        });
        return atualizado.count === 1 ? "" : "Ficha indisponível.";
      }, { isolationLevel: "Serializable" });

      if (!erro) revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      return erro;
    } catch (erro) {
      if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return "A ficha está sendo atualizada. Tente salvar de novo.";
}
