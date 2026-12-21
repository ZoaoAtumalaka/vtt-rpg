"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { sistemasCampanha } from "./sistemas-campanha";

export async function criarCampanha(_estadoAnterior: string, formulario: FormData): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const mestreId = data?.claims.sub;

  if (error || !mestreId) redirect("/login");

  const sistemaId = formulario.get("sistema");
  const sistema = sistemasCampanha.find(({ id }) => id === sistemaId);
  if (!sistema) return "Escolha um sistema.";
  if (!sistema.disponivel) return `${sistema.nome} ainda está em desenvolvimento.`;

  const nomeRecebido = formulario.get("nome");
  const nome = typeof nomeRecebido === "string" ? nomeRecebido.trim() : "";
  if (!nome) return "Informe o nome da campanha.";

  const sinopseRecebida = formulario.get("sinopse");
  const sinopse = typeof sinopseRecebida === "string" ? sinopseRecebida.trim() : "";

  const id = randomUUID();
  try {
    await prisma.campanha.create({
      data: {
        id,
        nome,
        sinopse,
        sistema: sistema.id,
        mestreId,
        codigoConvite: randomBytes(8).toString("hex").toUpperCase(),
      },
    });
  } catch (erro) {
    console.error("Falha ao criar campanha.", erro);
    return "Não foi possível criar a campanha. Tente novamente.";
  }

  revalidatePath("/dashboard/campanhas");
  redirect(sistema.id === "Generico" ? `/dashboard/campanhas/${id}/modelo` : "/dashboard/campanhas");
}
