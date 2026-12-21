"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";

export async function entrarCampanha(_anterior: string, formulario: FormData): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) redirect("/login");

  const valor = formulario.get("codigoConvite");
  const codigo = typeof valor === "string" ? valor.trim().toUpperCase() : "";
  if (!codigo) return "Digite o código de convite.";

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    let resultado;
    try {
      resultado = await prisma.$transaction(
        async (tx) => {
          const campanha = await tx.campanha.findFirst({
            where: { codigoConvite: codigo },
            select: {
              id: true,
              mestreId: true,
              sistema: true,
              modeloGenerico: true,
              encerradaEm: true,
              participacoes: { where: { usuarioId }, select: { usuarioId: true }, take: 1 },
            },
          });

          if (!campanha) return { ok: false as const, mensagem: "Código de convite inválido." };
          if (campanha.encerradaEm) {
            return { ok: false as const, mensagem: "Esta campanha foi encerrada e o convite expirou." };
          }

          if (campanha.sistema === "Generico" && !campanha.modeloGenerico && campanha.mestreId !== usuarioId) {
            return { ok: false as const, mensagem: "O mestre ainda não publicou o modelo de ficha desta campanha." };
          }
          if (campanha.mestreId !== usuarioId && campanha.participacoes.length === 0) {
            await tx.participacao.create({ data: { campanhaId: campanha.id, usuarioId } });
          }

          return { ok: true as const, campanhaId: campanha.id };
        },
        { isolationLevel: "Serializable" },
      );
    } catch (erro) {
      if (
        typeof erro === "object" && erro !== null && "code" in erro &&
        (erro.code === "P2034" || erro.code === "P2002")
      ) continue;

      console.error("Falha ao entrar na campanha.", erro);
      return "Não foi possível entrar na campanha. Tente novamente.";
    }

    if (!resultado.ok) return resultado.mensagem;

    const caminhoCampanha = `/dashboard/campanhas/${resultado.campanhaId}`;
    revalidatePath("/dashboard/campanhas");
    revalidatePath(caminhoCampanha);
    redirect(caminhoCampanha);
  }

  return "A campanha está sendo atualizada. Tente novamente.";
}