"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function encerrarCampanha(
  campanhaId: string,
  _anterior: string,
  formulario: FormData,
): Promise<string> {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) {
    return "Campanha inválida.";
  }

  const nomeDigitado = formulario.get("nome");
  if (typeof nomeDigitado !== "string" || !nomeDigitado.trim()) {
    return "Digite o nome da campanha para confirmar.";
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) redirect("/login");

  const filtro = { id: campanhaId, mestreId: usuarioId };
  const campanha = await prisma.campanha.findFirst({
    where: filtro,
    select: { nome: true, encerradaEm: true },
  });

  if (!campanha) return "Você não pode encerrar esta campanha.";
  if (nomeDigitado.trim() !== campanha.nome.trim()) {
    return "O nome digitado precisa ser igual ao nome da campanha.";
  }

  if (!campanha.encerradaEm) {
    const { count } = await prisma.campanha.updateMany({
      where: { ...filtro, nome: campanha.nome, encerradaEm: null },
      data: { encerradaEm: new Date() },
    });

    if (count !== 1) {
      return "A campanha mudou. Atualize a página para conferir o status.";
    }
  }

  revalidatePath("/dashboard/campanhas");
  revalidatePath(`/dashboard/campanhas/${campanhaId}`, "page");
  redirect("/dashboard/campanhas");
}