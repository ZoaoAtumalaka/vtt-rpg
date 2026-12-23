"use server";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { formatoUuid } from "./edicao-campanha";
import { verificarFicha } from "./personagens/_compartilhado/ficha-portavel";
import { objeto, validarModelo, todosCampos, separarValores, valoresFicha } from "./personagens/_sistemas/generico/modelo";
import { lerFichaYacidia } from "./personagens/_sistemas/yacidia/dados";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";

// Uma cópia, nunca sobrescreve ou altera uma ficha existente. Mestres decidem o proprietário.
export async function importarFicha(campanhaId:string,_estado:string,form:FormData){
  const donoId=String(form.get("usuarioId")||"");
  const arquivo=form.get("arquivo");
  if(!formatoUuid.test(campanhaId)||!formatoUuid.test(donoId)||!(arquivo instanceof File)||arquivo.size<10||arquivo.size>600000)return "Escolha um jogador e um arquivo JSON válido, de até 600 KB.";
  const supabase=await criarClienteSupabase();
  const {data,error}=await supabase.auth.getClaims();
  const mestreId=data?.claims.sub;
  if(error||!mestreId)return "Entre na sua conta.";
  const segredo=process.env.VTT_FICHA_SIGNING_KEY||process.env.DATABASE_URL;
  if(!segredo)return "Servidor sem chave de importação.";
  let origem:ReturnType<typeof verificarFicha>;
  try{origem=verificarFicha(JSON.parse(await arquivo.text()),segredo);}catch{return "Arquivo inválido.";}
  if(!origem)return "A assinatura não confere. Use o backup exportado pelo próprio VTTETAS, sem alterações.";
  const id=randomUUID();
  try{
    const retorno=await prisma.$transaction(async tx=>{
      const c=await tx.campanha.findFirst({where:{id:campanhaId,mestreId,encerradaEm:null},select:{sistema:true,modeloGenerico:true}});
      if(!c)return "Somente o mestre da campanha pode importar fichas.";
      if(c.sistema!==origem.sistema)return "O sistema da ficha não corresponde à campanha.";
      const dados={...origem.dados};delete dados.retratoId;delete dados.yacidiaVersao;
      if(c.sistema==="Yacidia"){
        const ficha=lerFichaYacidia(dados);
        if(!ficha.Raça||!ficha.Nível)return "Ficha Yacidia incompleta.";
        dados.yacidia=ficha;dados.yacidiaVersao=randomUUID();
      }else if(c.sistema==="Jujutsu"){
        if(typeof dados.especieId!=="string"||typeof dados.estiloId!=="string")return "Ficha Jujutsu incompleta.";
      }else{
        const modelo=validarModelo(c.modeloGenerico),original=validarModelo(origem.modelo);
        if(!modelo||!original)return "O sistema genérico precisa de um modelo publicado.";
        const ant=new Map(todosCampos(original).map(c=>[c.id,c.tipo]));
        const dest=todosCampos(modelo);
        if(dest.some(c=>ant.get(c.id)!==c.tipo)||ant.size!==dest.length)return "O modelo de ficha precisa ter os mesmos campos da origem. Importe o modelo primeiro.";
        const valores=valoresFicha(modelo,dados);
        dados.generico={...separarValores(modelo,valores,null),versao:1};
      }
      if(donoId===mestreId)await tx.participacao.upsert({where:{campanhaId_usuarioId:{campanhaId,usuarioId:donoId}},create:{campanhaId,usuarioId:donoId},update:{}});
      else if(!await tx.participacao.findUnique({where:{campanhaId_usuarioId:{campanhaId,usuarioId:donoId}},select:{usuarioId:true}}))return "O jogador não pertence à campanha.";
      await tx.personagem.create({data:{id,campanhaId,usuarioId:donoId,nome:origem.nome,dados:JSON.parse(JSON.stringify(objeto(dados))) as Prisma.InputJsonValue}});
      return null;
    },{isolationLevel:"Serializable"});
    if(retorno)return retorno;
    revalidatePath(`/dashboard/campanhas/${campanhaId}`);revalidatePath("/dashboard/personagens");
    return "Ficha importada como novo personagem.";
  }catch{return "Não foi possível importar. Nenhuma ficha existente foi sobrescrita.";}
}
