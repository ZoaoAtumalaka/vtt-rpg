"use server";

import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { formatoUuid } from "./edicao-campanha";
import { recursosGenericos, validarModelo } from "./personagens/_sistemas/generico/modelo";
import { resumirFicha, resumirFichaYacidia } from "./resumo-ficha";
import { lerCondicoesDosPersonagens } from "./condicoes-dados";
import { condicoesVazias } from "./condicoes-jujutsu";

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
      participacao: { campanha: { mestreId, sistema: { in: ["Jujutsu", "Yacidia", "Generico"] }, encerradaEm: null } },
    },
    select: { id: true, dados: true, participacao: { select: { campanha: { select: { sistema: true, modeloGenerico: true } } } } },
  });

  const condicoes = personagens ? undefined : await lerCondicoesDosPersonagens(fichas
    .filter(ficha => ficha.participacao.campanha.sistema === "Jujutsu").map(ficha => ficha.id));
  return Object.fromEntries(fichas.map(({ id, dados, participacao }) => {
    if (participacao.campanha.sistema === "Generico") {
      const modelo = validarModelo(participacao.campanha.modeloGenerico);
      return [id, { recursos: null, restricaoCelestial: false, recursosGenericos: modelo ? recursosGenericos(modelo, dados) : [], condicoes: undefined }] as const;
    }
    if (participacao.campanha.sistema === "Yacidia") {
      const { recursos, restricaoCelestial, recursosYacidia } = resumirFichaYacidia(dados);
      return [id, { recursos, restricaoCelestial, recursosYacidia, condicoes: undefined }] as const;
    }
    const { recursos, restricaoCelestial } = resumirFicha(dados);
    return [id, { recursos, restricaoCelestial, condicoes: condicoes ? condicoes[id] ?? condicoesVazias : undefined }] as const;
  }));
}
