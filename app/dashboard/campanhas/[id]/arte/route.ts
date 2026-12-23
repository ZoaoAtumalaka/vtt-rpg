import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { baixarRetrato } from "@/lib/retratos-storage";
import { formatoUuid } from "../edicao-campanha";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const url=new URL(request.url),tipo=url.searchParams.get("tipo"),v=url.searchParams.get("v");
  if(!formatoUuid.test(id)||!v||!formatoUuid.test(v)||(tipo!=="capa"&&tipo!=="fundo"))return new Response(null,{status:404});
  const supabase=await criarClienteSupabase();
  const {data,error}=await supabase.auth.getClaims();const usuarioId=data?.claims.sub;
  if(error||!usuarioId)return new Response(null,{status:404});
  const c=await prisma.campanha.findFirst({where:{id,OR:[{mestreId:usuarioId},{participacoes:{some:{usuarioId}}}]},select:{capaId:true,fundoId:true}});
  if(!c||c[tipo==="capa"?"capaId":"fundoId"]!==v)return new Response(null,{status:404});
  try {
    const arquivo=await baixarRetrato(id,tipo+"-campanha",v);
    if(!arquivo)return new Response(null,{status:404});
    return new Response(arquivo,{headers:{"Content-Type":"image/webp","Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}});
  }catch{return new Response(null,{status:503});}
}
