"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { bloquearCampanhaParaEdicao, formatoUuid } from "./edicao-campanha";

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
    if (!await bloquearCampanhaParaEdicao(tx, campanhaId, usuarioId)) return null;
    const donoDaCampanha = { id: campanhaId, mestreId: usuarioId, encerradaEm: null };

    const texto = { titulo: titulo.trim(), conteudo: conteudo.trim() };
    if (!paginaId) {
      const { _max } = await tx.paginaMundo.aggregate({ where: { campanhaId }, _max: { ordem: true } });
      const nova = await tx.paginaMundo.create({
        data: { campanhaId, ...texto, ordem: (_max.ordem ?? -1) + 1 },
        select: { id: true },
      });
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

export async function moverPaginaMundo(campanhaId: string, _erro: string, formulario: FormData): Promise<string> {
  const comando = formulario.get("mover");
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) return "Campanha inválida.";
  if (typeof comando !== "string") return "Selecione uma página para mover.";
  const [paginaId, direcao, extra] = comando.split(":");
  if (extra !== undefined || !formatoUuid.test(paginaId) || (direcao !== "subir" && direcao !== "descer")) {
    return "Movimento inválido.";
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getUser();
  const usuarioId = data.user?.id;
  if (error || !usuarioId) return "Entre na sua conta para continuar.";

  const mensagem = await prisma.$transaction(async tx => {
    if (!await bloquearCampanhaParaEdicao(tx, campanhaId, usuarioId)) return "Apenas o mestre pode reordenar páginas de uma campanha ativa.";

    const paginas = await tx.paginaMundo.findMany({
      where: { campanhaId },
      select: { id: true, ordem: true },
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
    const indice = paginas.findIndex(pagina => pagina.id === paginaId);
    const vizinha = paginas[indice + (direcao === "subir" ? -1 : 1)];
    if (indice < 0 || !vizinha) return "A página já está no limite da lista ou deixou de existir.";

    await tx.paginaMundo.update({ where: { id: paginaId, campanhaId }, data: { ordem: vizinha.ordem } });
    await tx.paginaMundo.update({ where: { id: vizinha.id, campanhaId }, data: { ordem: paginas[indice].ordem } });
    return "";
  });

  if (!mensagem) revalidatePath(`/dashboard/campanhas/${campanhaId}`);
  return mensagem;
}
