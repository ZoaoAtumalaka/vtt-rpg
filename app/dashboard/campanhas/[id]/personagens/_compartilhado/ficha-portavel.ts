import { createHmac, timingSafeEqual } from "node:crypto";
export function assinarFicha(conteudo:unknown, segredo:string){
  return createHmac("sha256",segredo).update("vttetas:ficha-portavel:v1:").update(JSON.stringify(conteudo)).digest("hex");
}
export function verificarFicha(entrada:unknown,segredo:string){
  if(!entrada||typeof entrada!=="object"||Array.isArray(entrada)||!("assinatura" in entrada))return null;
  const {assinatura,...conteudo}=entrada as Record<string,unknown>;
  if(typeof assinatura!=="string"||!/^[a-f0-9]{64}$/.test(assinatura))return null;
  if(!timingSafeEqual(Buffer.from(assinatura,"hex"),Buffer.from(assinarFicha(conteudo,segredo),"hex")))return null;
  if(conteudo.formato!=="vttetas-ficha"||conteudo.versao!==1||typeof conteudo.nome!=="string"||!conteudo.nome.trim()||conteudo.nome.length>100||!["Jujutsu","Yacidia","Generico"].includes(String(conteudo.sistema))||!conteudo.dados||typeof conteudo.dados!=="object"||Array.isArray(conteudo.dados))return null;
  return {...conteudo,modelo:conteudo.modelo,nome:conteudo.nome,sistema:String(conteudo.sistema),dados:conteudo.dados as Record<string,unknown>};
}
