"use client";
import CampoImagem from "@/app/_compartilhado/recorte-imagem";
import { useActionState, useRef, useState, startTransition } from "react";
import { comprimirArteCampanha } from "@/lib/comprimir-arte-campanha";
import { salvarIdentidade, salvarNpc } from "./identidade-actions";

export function IdentidadeCampanha({id,capa,fundo,capaId,fundoId}:{id:string;capa:string|null;fundo:string|null;capaId:string|null;fundoId:string|null}) {
  const [mensagem,acao,pendente]=useActionState(salvarIdentidade.bind(null,id),"");
  const [comprimindo,setComprimindo]=useState(false),[erro,setErro]=useState("");
  const bloqueio=useRef(false);
  return <details className="vtt-identidade">
    <summary className="vtt-campanha-acao">Personalizar campanha</summary>
    <form action={acao} className="vtt-identidade-form" onSubmit={async e=>{e.preventDefault();if(bloqueio.current||pendente)return;bloqueio.current=true;setComprimindo(true);setErro("");
      const form=new FormData(e.currentTarget);
      try{for(const tipo of ["capa","fundo"]){const file=form.get(tipo+"Arquivo");if(file instanceof File&&file.size>0)form.set(tipo+"Arquivo",await comprimirArteCampanha(file));else form.delete(tipo+"Arquivo");}startTransition(()=>acao(form));}
      catch(e){setErro(e instanceof Error?e.message:"Não foi possível abrir a imagem.");}
      finally{bloqueio.current=false;setComprimindo(false);}
    }}>
      <label>Capa (URL HTTPS)<input type="url" name="capaUrl" placeholder="https://..." defaultValue={capa||""} maxLength={2048}/></label>
      <label>Ou enviar capa<CampoImagem name="capaArquivo" proporcao={16/9} limiteMB={15} rotulo="Enquadrar capa"/></label>
      {capaId&&<label><span><input type="checkbox" name="removerCapa"/> Remover capa enviada</span></label>}
      <label>Fundo (URL HTTPS)<input type="url" name="fundoUrl" placeholder="https://..." defaultValue={fundo||""} maxLength={2048}/></label>
      <label>Ou enviar fundo<CampoImagem name="fundoArquivo" proporcao={16/9} limiteMB={15} rotulo="Enquadrar fundo"/></label>
      {fundoId&&<label><span><input type="checkbox" name="removerFundo"/> Remover fundo enviado</span></label>}
      <button className="vtt-campanha-primario" disabled={pendente||comprimindo}>{comprimindo?"Preparando imagens…":"Salvar identidade"}</button>
      {erro&&<p role="alert">{erro}</p>}
      {mensagem&&<p role="status">{mensagem}</p>}
    </form>
  </details>;
}
type Npc = {id:string;nome:string;tipo:string;vida:number;vidaMax:number;defesa:number;notas:string};
function Registro({campanhaId,npc,encerrada}:{campanhaId:string;npc?:Npc;encerrada:boolean}){
  const [mensagem,acao,pendente]=useActionState(salvarNpc.bind(null,campanhaId),"");
  return <article className="vtt-npc-card" data-tipo={npc?.tipo||"novo"}>
    {npc?<header><span aria-hidden>{npc.tipo==="Inimigo"?"⚔":"♟"}</span><div><small>{npc.tipo}</small><h3>{npc.nome}</h3></div></header>:<h3>+ Novo registro</h3>}
    {npc&&<div className="vtt-npc-vida"><span>Vida {npc.vida} / {npc.vidaMax}</span><progress max={Math.max(1,npc.vidaMax)} value={npc.vida}/></div>}
    {npc&&<p>Defesa <strong>{npc.defesa}</strong></p>}
    {npc&&npc.notas&&<p className="vtt-npc-notas">{npc.notas}</p>}
    {!encerrada&&<details open={!npc||undefined}><summary>{npc?"Editar registro":"Cadastrar NPC ou inimigo"}</summary>
      <form action={acao} className="vtt-identidade-form">
        <input type="hidden" name="id" value={npc?.id||""}/>
        <label>Nome<input name="nome" required maxLength={100} defaultValue={npc?.nome||""}/></label>
        <label>Tipo<select name="tipo" defaultValue={npc?.tipo||"NPC"}><option>NPC</option><option>Inimigo</option></select></label>
        <div className="vtt-npc-numeros">{[["vida","Vida",npc?.vida],["vidaMax","Máximo",npc?.vidaMax],["defesa","Defesa",npc?.defesa]].map(([chave,rotulo,valor])=><label key={String(chave)}>{rotulo}<input type="number" name={String(chave)} min={0} max={999999} defaultValue={valor??0} required/></label>)}</div>
        <label>Anotações privadas<textarea name="notas" rows={4} maxLength={8000} defaultValue={npc?.notas||""}/></label>
        <button disabled={pendente} className="vtt-campanha-primario">Salvar</button>
        {npc&&<button type="submit" name="operacao" value="excluir" formNoValidate className="vtt-campanha-acao" disabled={pendente} onClick={e=>{if(!confirm("Excluir este registro de NPC/inimigo?"))e.preventDefault();}}>Excluir</button>}
        {mensagem&&<p role="status">{mensagem}</p>}
      </form>
    </details>}
  </article>;
}
export function NpcsCampanha({campanhaId,npcs,encerrada}:{campanhaId:string;npcs:Npc[];encerrada:boolean}){
  return <section><div className="vtt-campanha-secao-topo"><h2>NPCs e inimigos</h2><span>🔒 Visível somente ao mestre</span></div>
    <div className="vtt-npc-grid">{npcs.map(npc=><Registro key={npc.id} campanhaId={campanhaId} npc={npc} encerrada={encerrada}/>)}{!encerrada&&<Registro campanhaId={campanhaId} encerrada={false}/>}</div>
    {encerrada&&!npcs.length&&<p>Nenhum registro.</p>}
  </section>;
}
