"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function editarNomePersonagem(
  campanhaId: string,
  personagemId: string,
  _mensagemAnterior: string,
  formData: FormData,
) {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) {
    redirect("/login");
  }

  if (!formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) {
    return "Ficha inválida.";
  }

  const nome = formData.get("nome");

  if (typeof nome !== "string" || !nome.trim()) {
    return "Digite o nome do personagem.";
  }

  try {
    const { count } = await prisma.personagem.updateMany({
      where: {
        id: personagemId,
        campanhaId,
        OR: [
          { usuarioId },
          {
            participacao: {
              is: { campanha: { is: { mestreId: usuarioId } } },
            },
          },
        ],
      },
      data: { nome: nome.trim() },
    });

    if (count === 0) {
      return "Não foi possível editar essa ficha.";
    }
  } catch {
    return "Não foi possível salvar o nome. Tente novamente.";
  }

  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  revalidatePath(caminhoCampanha);
  revalidatePath(`${caminhoCampanha}/personagens/${personagemId}`);

  return "Nome atualizado!";
}