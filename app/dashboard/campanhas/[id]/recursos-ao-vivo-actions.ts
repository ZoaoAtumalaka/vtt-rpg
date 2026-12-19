"use server";

import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { formatoUuid } from "./edicao-campanha";
import { resumirFicha } from "./resumo-ficha";

export async function lerRecursosAoVivo(campanhaId: string, personagens?: string[]) {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)
    || (personagens !== undefined && (!Array.isArray(personagens) || personagens.length > 100
      || !personagens.every(id => typeof id === "string" && formatoUuid.test(id))))) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const mestreId = data?.claims.sub;
  if (error || !mestreId) return null;

  const fichas = await prisma.personagem.findMany({
    where: {
      campanhaId,
      ...(personagens && { id: { in: personagens } }),
      participacao: { campanha: { mestreId, sistema: "Jujutsu", encerradaEm: null } },
    },
    select: { id: true, dados: true },
  });

  return Object.fromEntries(fichas.map(({ id, dados }) => {
    const { recursos, restricaoCelestial } = resumirFicha(dados);
    return [id, { recursos, restricaoCelestial }] as const;
  }));
}
