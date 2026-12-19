"use server";

import { randomInt } from "node:crypto";

import { prisma } from "../../../../../../../lib/prisma";
import { personagemEstaMorto } from "../../../../../../../lib/estado-personagem";
import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { formatoUuid } from "../../../edicao-campanha";
import { eModoYacidia, prepararTesteYacidia, rolarTesteYacidia, type ModoYacidia } from "./testes";

export async function rolarYacidia(
  campanhaId: string, personagemId: string, atributo: string, pericia: string | undefined, modo: ModoYacidia,
) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string"
    || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId) || !eModoYacidia(modo)) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;

  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM public."Campanha" WHERE id = ${campanhaId}::uuid FOR SHARE`;
    const ficha = await tx.personagem.findFirst({
      where: {
        id: personagemId, campanhaId,
        participacao: { is: { campanha: { is: { sistema: "Yacidia", encerradaEm: null } } } },
        OR: [{ usuarioId }, { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } }],
      },
      select: { nome: true, dados: true },
    });
    if (!ficha || personagemEstaMorto(ficha.dados)) return null;

    const valores = prepararTesteYacidia(ficha.dados, atributo, pericia);
    if (!valores) return null;
    const { maestria, ...teste } = valores;
    const { dado, metadados } = rolarTesteYacidia(maestria, modo, faces => randomInt(1, faces + 1));
    const registro = await tx.rolagem.create({
      data: { campanhaId, personagem: ficha.nome, ...teste, dado, treino: 0, dados: metadados },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}
