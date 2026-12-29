"use server";

import { autorRolagem, salvarRolagem } from "../../_compartilhado/autor-rolagem";

import { randomInt, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Prisma } from "../../../../../../../generated/prisma/client";
import { prisma } from "../../../../../../../lib/prisma";
import { personagemEstaMorto } from "../../../../../../../lib/estado-personagem";
import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { formatoUuid } from "../../../edicao-campanha";
import { lerFichaYacidia, objetoSalvo } from "./dados";
import { bonusConjuracao } from "./magia";
import { ranqueBrasa } from "./status";
import { eModoYacidia, prepararTesteYacidia, rolarEspecialYacidia, type ModoYacidia, type OpcoesYacidia } from "./testes";

export async function rolarYacidia(
  campanhaId: string, personagemId: string, atributo: string, pericia: string | undefined, modo: ModoYacidia, opcoes:OpcoesYacidia = {},
) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string"
    || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId) || !eModoYacidia(modo) || !opcoes || typeof opcoes!=="object") return null;
  const motivacao=opcoes.motivacao??0;
  if(!Number.isInteger(motivacao)||motivacao<0||motivacao>3||opcoes.dt!==undefined&&(!Number.isInteger(opcoes.dt)||opcoes.dt<1||opcoes.dt>999)
    ||opcoes.extra!==undefined&&![4,6,8,10,12].includes(opcoes.extra)
    ||opcoes.forcar&&(!opcoes.dt||!["Poder","Agilidade","Resiliência"].includes(atributo)||opcoes.conjuracao))return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;
  const registro=await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM public."Campanha" WHERE id = ${campanhaId}::uuid FOR UPDATE`;
    const ficha = await tx.personagem.findFirst({
      where: {
        id: personagemId, campanhaId,
        participacao: { is: { campanha: { is: { sistema: "Yacidia", encerradaEm: null } } } },
        OR: [{ usuarioId }, { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } }],
      },
      select: { nome: true, dados: true },
    });
    if (!ficha || personagemEstaMorto(ficha.dados)) return null;
    const salva=lerFichaYacidia(ficha.dados);
    if(opcoes.conjuracao&&salva.Raça==="Elfo negro")return null;
    const valores=prepararTesteYacidia(ficha.dados,atributo,pericia,!!opcoes.conjuracao);
    if(!valores || 1+Number(valores.maestria>0)+motivacao+Number(!!opcoes.extra)>5) return null;
    if (motivacao>Number(salva["Fator de motivação"]||0)||opcoes.forcar&&salva["Teste forçado usado"]==="1")return null;
    const desespero=Number(salva["Desespero próximo teste"]||0);
    let bonus=valores.bonus;
    if(opcoes.conjuracao){
      bonus+=bonusConjuracao(salva);
      if((ranqueBrasa(salva).vantagem||salva.Raça==="Elfo branco")) modo=modo==="desvantagem"?"normal":"vantagem";
    }
    if(opcoes.forcar)modo=modo==="desvantagem"?"normal":"vantagem";
    if(desespero===1)modo=modo==="vantagem"?"normal":"desvantagem";
    const {maestria,...teste}=valores;
    const {dado,metadados}=rolarEspecialYacidia(maestria,modo,bonus,opcoes,desespero,faces=>randomInt(1,faces+1));
    if(motivacao||opcoes.forcar||desespero){
      if (motivacao) salva["Fator de motivação"]=String(Number(salva["Fator de motivação"]||0)-motivacao);
      if(opcoes.forcar)salva["Teste forçado usado"]="1";
      delete salva["Desespero próximo teste"];
      await tx.personagem.update({where:{id:personagemId},data:{dados:{...objetoSalvo(ficha.dados) as Prisma.JsonObject,yacidia:salva,yacidiaVersao:randomUUID()}}});
    }
    const r=await salvarRolagem(tx, {data:{autor: autorRolagem(campanhaId, usuarioId), campanhaId,personagem:ficha.nome,...teste,bonus,dado,treino:0,dados:metadados}});
    return {...r,criadaEm:r.criadaEm.toISOString()};
  });
  if(registro)revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
  return registro;
}
