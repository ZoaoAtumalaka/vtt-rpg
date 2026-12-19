"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { Prisma } from "../../../../../../../generated/prisma/client";
import { prisma } from "../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { formatoUuid } from "../../../edicao-campanha";
import { dadosDoFormulario, objetoSalvo } from "./dados";

export async function salvarFichaYacidia(
  campanhaId: string,
  personagemId: string | null,
  _estado: string | null,
  formulario: FormData,
): Promise<string | null> {
  if (!formatoUuid.test(campanhaId) || (personagemId !== null && !formatoUuid.test(personagemId))) {
    return "Ficha ou campanha inválida.";
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return "Entre na sua conta para salvar a ficha.";

  const { nome, ficha, erro } = dadosDoFormulario(formulario);
  if (erro !== undefined) return erro;

  const versao = randomUUID();
  let resultado: { id: string } | { conflito: true } | null;
  try {
    resultado = await prisma.$transaction(async tx => {
      const [campanha] = await tx.$queryRaw<{ mestreId: string }[]>`
        SELECT "mestreId" FROM public."Campanha"
        WHERE id = ${campanhaId}::uuid AND sistema = 'Yacidia' AND "encerradaEm" IS NULL
        FOR UPDATE
      `;
      if (!campanha) return null;

      if (personagemId === null) {
        if (campanha.mestreId === usuarioId) return null;

        const participacao = await tx.participacao.findUnique({
          where: { campanhaId_usuarioId: { campanhaId, usuarioId } },
          select: { usuarioId: true },
        });
        if (!participacao) return null;

        return tx.personagem.create({
          data: { campanhaId, usuarioId, nome, dados: { yacidia: ficha, yacidiaVersao: versao } },
          select: { id: true },
        });
      }

      const personagem = await tx.personagem.findFirst({
        where: { id: personagemId, campanhaId },
        select: { usuarioId: true, dados: true },
      });
      if (!personagem || (personagem.usuarioId !== usuarioId && campanha.mestreId !== usuarioId)) {
        return null;
      }

      const existentes = objetoSalvo(personagem.dados) as Prisma.JsonObject;
      if ((existentes.yacidiaVersao ?? "") !== formulario.get("versao")) return { conflito: true };

      return tx.personagem.update({
        where: { id: personagemId },
        data: { nome, dados: { ...existentes, yacidia: ficha, yacidiaVersao: versao } },
        select: { id: true },
      });
    });
  } catch (erroBanco) {
    console.error("Falha ao salvar personagem de Yacidia.", erroBanco);
    return "Não foi possível salvar a ficha. Confira a campanha e tente novamente.";
  }

  if (!resultado) return "Esta campanha foi encerrada ou você não tem acesso para salvar esta ficha.";
  if ("conflito" in resultado) return "A ficha mudou enquanto você editava. Reabra a ficha para carregar os valores mais recentes.";

  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${resultado.id}`;
  revalidatePath(caminhoCampanha);
  revalidatePath("/dashboard/personagens");
  revalidatePath(caminhoFicha);
  redirect(caminhoFicha);
}
