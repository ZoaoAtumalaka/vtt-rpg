"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function salvarPaginaMundo(campanhaId: string, paginaId: string | undefined, versao: number,
  _mensagem: string, formulario: FormData): Promise<string> {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) return "Campanha inválida.";
  if (paginaId !== undefined && (typeof paginaId !== "string" || !formatoUuid.test(paginaId))) return "Página inválida.";
  if (!Number.isInteger(versao) || versao < 0 || versao > 2147483646) return "Versão da página inválida.";

  const titulo = formulario.get("titulo");
  const conteudo = formulario.get("conteudo");
  if (typeof titulo !== "string" || !titulo.trim() || titulo.length > 100) return "Informe um título de até 100 caracteres.";
  if (typeof conteudo !== "string" || conteudo.length > 40_000) return "O texto aceita até 40 mil caracteres.";

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getUser();
  const usuarioId = data.user?.id;
  if (error || !usuarioId) return "Entre na sua conta para continuar.";

  const id = await prisma.$transaction(async tx => {
    const donoDaCampanha = { id: campanhaId, mestreId: usuarioId, encerradaEm: null };
    const campanha = await tx.campanha.findFirst({ where: donoDaCampanha, select: { id: true } });
    if (!campanha) return null;

    const texto = { titulo: titulo.trim(), conteudo: conteudo.trim() };
    if (!paginaId) {
      const nova = await tx.paginaMundo.create({data: { campanhaId, ...texto }, select: { id: true }});
      return nova.id;
    }

    const resultado = await tx.paginaMundo.updateMany({
      where: { id: paginaId, campanha: { is: donoDaCampanha }, versao },
      data: { ...texto, versao: { increment: 1 } },
    });
    return resultado.count === 1 ? paginaId : null;
  });
  if (!id) return "A página mudou ou você perdeu acesso à edição. Reabra a página e confira antes de salvar.";
  const caminho = `/dashboard/campanhas/${campanhaId}`;
  revalidatePath(caminho);
  redirect(`${caminho}?aba=mundo&pagina=${id}`);
}
