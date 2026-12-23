import { assinarFicha } from "../../_compartilhado/ficha-portavel";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { formatoUuid } from "../../../edicao-campanha";
import { lerFichaYacidia, objetoSalvo } from "../../_sistemas/yacidia/dados";

export async function GET(_request:Request,{params}:{params:Promise<{id:string;personagemId:string}>}){
  const {id,personagemId}=await params;
  if(!formatoUuid.test(id)||!formatoUuid.test(personagemId))return new Response(null,{status:404});
  const supabase=await criarClienteSupabase();
  const {data,error}=await supabase.auth.getClaims();
  const usuarioId=data?.claims.sub;
  if(error||!usuarioId)return new Response(null,{status:401});
  const ficha=await prisma.personagem.findFirst({
    where:{id:personagemId,campanhaId:id,OR:[{usuarioId},{participacao:{campanha:{mestreId:usuarioId}}}]},
    select:{nome:true,dados:true,participacao:{select:{campanha:{select:{sistema:true,modeloGenerico:true}}}}}
  });
  if(!ficha)return new Response(null,{status:404});
  const campanha=ficha.participacao.campanha;
  const dados={...objetoSalvo(ficha.dados)};
  delete dados.retratoId;delete dados.yacidiaVersao;
  if(campanha.sistema==="Yacidia")dados.yacidia=lerFichaYacidia(dados);
  const payload={formato:"vttetas-ficha",versao:1,sistema:campanha.sistema,nome:ficha.nome,dados,...(campanha.sistema==="Generico"?{modelo:campanha.modeloGenerico}:{})};
  const segredo=process.env.VTT_FICHA_SIGNING_KEY||process.env.DATABASE_URL;
  if(!segredo)return new Response(null,{status:503});
  const conteudo=JSON.stringify({...payload,assinatura:assinarFicha(payload,segredo)},null,2);
  return new Response(conteudo,{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":"attachment; filename=\"ficha-vttetas.json\"","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
