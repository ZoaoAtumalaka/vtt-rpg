"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import { validarItensInventario } from "../criacao/equipamentos-jujutsu";
import { dinheiroValido, prepararSaldoDinheiro } from "./dinheiro-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type ResultadoInventario =
  | { versao: number }
  | { erro: string; conflito?: true };

export async function salvarInventarioPersonagem(
  campanhaId: string,
  personagemId: string,
  versao: number,
  itensRecebidos: unknown,
): Promise<ResultadoInventario> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) return { erro: "Entre novamente para salvar o inventário." };

  if (
    typeof campanhaId !== "string" || !formatoUuid.test(campanhaId) ||
    typeof personagemId !== "string" || !formatoUuid.test(personagemId) ||
    !Number.isSafeInteger(versao) || versao < 0
  ) return { erro: "Ficha inválida." };

  const itens = validarItensInventario(itensRecebidos);
  if (!itens) return { erro: "Confira os nomes, quantidades e espaços dos itens." };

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

          if (!personagem) return { erro: "Você não tem acesso a este inventário." };

          const dados = personagem.dados;
          const dadosAtuais =
            dados && typeof dados === "object" && !Array.isArray(dados) ? dados : null;
          const versaoSalva = dadosAtuais?.versaoInventario;
          const versaoAtual =
            typeof versaoSalva === "number" && Number.isSafeInteger(versaoSalva)
              ? versaoSalva
              : 0;

          if (versaoAtual !== versao) {
            return {
              erro: "Alguém salvou este inventário em outra aba. Copie suas alterações e reabra a ficha.",
              conflito: true as const,
            };
          }

          const proximaVersao = versaoAtual + 1;
          const salvo = await tx.personagem.updateMany({
            where: filtro,
            data: { dados: { ...dadosAtuais, itensInventario: itens, versaoInventario: proximaVersao } },
          });

          return salvo.count === 1
            ? { versao: proximaVersao }
            : { erro: "Você não tem acesso a este inventário." };
        },
        { isolationLevel: "Serializable" },
      );

      if ("versao" in resultado && typeof resultado.versao === "number") {
        revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      }

      return resultado;
    } catch (erro) {
      if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2034") {
        continue;
      }
      throw erro;
    }
  }

  return { erro: "A ficha está sendo atualizada. Tente salvar novamente." };
}

/** Saldo tem versão própria: editar dinheiro não invalida a edição dos itens. */
export async function salvarDinheiroPersonagem(
  campanhaId: string, personagemId: string, versao: number, saldo: unknown,
): Promise<ResultadoInventario> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return { erro: "Entre novamente para salvar o saldo." };
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId) ||
      typeof personagemId !== "string" || !formatoUuid.test(personagemId) ||
      !Number.isSafeInteger(versao) || versao < 0 || !dinheiroValido(saldo)) {
    return { erro: "Informe um saldo inteiro válido (0 a 999.999)." };
  }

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
      const resultado = await prisma.$transaction(async tx => {
        const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
        if (!personagem) return { erro: "Você não tem acesso a este inventário." };
        const dados = personagem.dados && typeof personagem.dados === "object" && !Array.isArray(personagem.dados)
          ? personagem.dados : {};
        const alteracoes = prepararSaldoDinheiro(dados, versao, saldo);
        if (!alteracoes) {
          return { erro: "O saldo foi alterado em outra aba. Reabra a ficha antes de salvar.", conflito: true as const };
        }
        const salvo = await tx.personagem.updateMany({
          where: filtro,
          data: { dados: { ...dados, ...alteracoes } },
        });
        return salvo.count === 1
          ? { versao: alteracoes.versaoDinheiro }
          : { erro: "Você não tem acesso a este inventário." };
      }, { isolationLevel: "Serializable" });

      if ("versao" in resultado && typeof resultado.versao === "number") {
        revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      }
      return resultado;
    } catch (erro) {
      if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }
  return { erro: "A ficha está sendo atualizada. Tente salvar novamente." };
}
