"use server";
import { randomUUID } from "node:crypto";
import { apagarRetrato, salvarRetrato, validarRetrato } from "@/lib/retratos-storage";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { formatoUuid } from "./edicao-campanha";

function imagem(v: FormDataEntryValue | null): string | null | undefined {
  if (typeof v !== "string" || v.length > 2048) return undefined;
  if (!v.trim()) return null;
  try {
    const u = new URL(v.trim());
    return u.protocol === "https:" && !u.username && !u.password ? u.href : undefined;
  } catch { return undefined; }
}
export async function salvarIdentidade(id: string, _estado: string, form: FormData) {
  if (!formatoUuid.test(id)) return "Campanha inválida.";
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return "Entre na sua conta.";
  const capaUrl = imagem(form.get("capaUrl")), fundoUrl = imagem(form.get("fundoUrl"));
  if (capaUrl === undefined || fundoUrl === undefined) return "Use URLs HTTPS de imagens ou deixe vazio.";
  const uploads: { tipo:"capa"|"fundo"; id:string; file:File }[]=[];
  try {
    const atual=await prisma.campanha.findFirst({where:{id,mestreId:data.claims.sub,encerradaEm:null},select:{capaId:true,fundoId:true,capaUrl:true,fundoUrl:true}});
    if(!atual)return "Somente o mestre pode editar esta campanha.";
    for(const tipo of ["capa","fundo"] as const){
      const file=form.get(tipo+"Arquivo");
      if(file instanceof File&&file.size>0){
        if(!await validarRetrato(file,true))return "Arte inválida. Use WebP não animado de até 1600 pixels e 300 KB.";
        uploads.push({tipo,id:randomUUID(),file});
      }
    }
    for(const u of uploads)await salvarRetrato(id,u.tipo+"-campanha",u.id,u.file);
    const capaId=uploads.find(u=>u.tipo==="capa")?.id??(form.get("removerCapa")==="on"||capaUrl?null:atual.capaId);
    const fundoId=uploads.find(u=>u.tipo==="fundo")?.id??(form.get("removerFundo")==="on"||fundoUrl?null:atual.fundoId);
    const r=await prisma.campanha.updateMany({where:{id,mestreId:data.claims.sub,encerradaEm:null,...atual},data:{capaId,fundoId,capaUrl:capaId?null:capaUrl,fundoUrl:fundoId?null:fundoUrl}});
    if(!r.count)throw Error("conflito");
    if(atual.capaId&&atual.capaId!==capaId)await apagarRetrato(id,"capa-campanha",atual.capaId);
    if(atual.fundoId&&atual.fundoId!==fundoId)await apagarRetrato(id,"fundo-campanha",atual.fundoId);
    revalidatePath("/dashboard/campanhas");
    revalidatePath(`/dashboard/campanhas/${id}`);
    return "Identidade visual salva.";
  } catch {
    // Se a confirmação do banco falhar, não apague um arquivo que pode estar referenciado.
    try{
      const salvo=await prisma.campanha.findUnique({where:{id},select:{capaId:true,fundoId:true}});
      for(const u of uploads)if(salvo?.[u.tipo==="capa"?"capaId":"fundoId"]!==u.id)await apagarRetrato(id,u.tipo+"-campanha",u.id);
    }catch{}
    return "Não foi possível salvar. Confira imagem, Storage e conexão.";
  }
}

export async function salvarNpc(campanhaId: string, _estado: string, form: FormData) {
  if (!formatoUuid.test(campanhaId)) return "Campanha inválida.";
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return "Entre na sua conta.";
  const mestreId=data.claims.sub;
  const id = String(form.get("id") || "");
  const operacao = form.get("operacao");
  if (id && !formatoUuid.test(id)) return "NPC inválido.";
  const nome=String(form.get("nome")||"").trim(), tipo=String(form.get("tipo")||"");
  const vida=Number(form.get("vida")), vidaMax=Number(form.get("vidaMax")), defesa=Number(form.get("defesa")), notas=String(form.get("notas")||"");
  if (operacao !== "excluir" && (!nome || nome.length>100 || !["NPC","Inimigo"].includes(tipo) || notas.length>8000 || ![vida,vidaMax,defesa].every(n=>Number.isInteger(n)&&n>=0&&n<=999999) || vida>vidaMax)) return "Confira o nome, tipo, Vida, Defesa e anotações.";
  try {
    const ok=await prisma.$transaction(async tx=>{
      const campanha=await tx.campanha.findFirst({where:{id:campanhaId,mestreId,encerradaEm:null},select:{id:true}});
      if(!campanha) return false;
      if(operacao==="excluir") return !!id && (await tx.npcCampanha.deleteMany({where:{id,campanhaId}})).count===1;
      const dados={nome,tipo,vida,vidaMax,defesa,notas};
      if(id) return (await tx.npcCampanha.updateMany({where:{id,campanhaId},data:dados})).count===1;
      await tx.npcCampanha.create({data:{...dados,campanhaId}});return true;
    },{isolationLevel:"Serializable"});
    if(!ok) return "Registro indisponível ou sem permissão.";
    revalidatePath(`/dashboard/campanhas/${campanhaId}`);
    return operacao==="excluir"?"Registro removido.":"Registro salvo.";
  }catch{return "Não foi possível salvar. Atualize e tente novamente.";}
}
