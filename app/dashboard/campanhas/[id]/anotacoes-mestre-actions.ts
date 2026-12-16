"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { bloquearCampanhaParaEdicao, formatoUuid } from "./edicao-campanha";

export async function salvarAnotacoesMestre(campanhaId: string, estado: {
  versao: number; sucesso: boolean; mensagem: string;
}, formulario: FormData) {
  const falha = (mensagem: string) => ({ versao: estado.versao, sucesso: false, mensagem });
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) return falha("Campanha inválida.");
  if (!Number.isInteger(estado.versao) || estado.versao < 0 || estado.versao > 2147483646) {
    return falha("Versão inválida. Reabra a campanha para continuar.");
  }
  const conteudo = formulario.get("anotacoes");
  if (typeof conteudo !== "string" || conteudo.length > 20_000) {
    return falha("As anotações aceitam até 20 mil caracteres.");
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getUser();
  const usuarioId = data.user?.id;
  if (error || !usuarioId) return falha("Entre na sua conta para continuar.");

  const versao = estado.versao + 1;
  const mensagem = await prisma.$transaction(async tx => {
    if (!await bloquearCampanhaParaEdicao(tx, campanhaId, usuarioId)) {
      return "Apenas o mestre pode editar as anotações de uma campanha ativa.";
    }

    const atual = await tx.anotacoesMestre.findUnique({ where: { campanhaId }, select: { versao: true } });
    if ((atual?.versao ?? 0) !== estado.versao) {
      return "As anotações foram atualizadas em outra aba. Copie seu texto e recarregue a campanha antes de salvar.";
    }

    await tx.anotacoesMestre.upsert({
      where: { campanhaId },
      create: { campanhaId, conteudo, versao },
      update: { conteudo, versao },
    });
    return "";
  });

  if (mensagem) return falha(mensagem);
  revalidatePath(`/dashboard/campanhas/${campanhaId}`);
  return { versao, sucesso: true, mensagem: "Anotações salvas." };
}
