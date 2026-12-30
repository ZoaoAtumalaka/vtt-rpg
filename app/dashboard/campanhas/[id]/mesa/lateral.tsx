import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HistoricoTestes, useTesteDaFicha } from "../personagens/_compartilhado/mesa-testes";
import { RolarDano } from "../personagens/_compartilhado/dano-arma";
import { Recursos } from "./recursos";
import type { Compacta } from "./resumo";
import css from "./mesa.module.css";

export type Aba = "Ficha" | "Dados" | "Histórico";

export function Lateral({sistema,nucleo,mudarNucleo,aba, abrir, fichas, atual, trocar, campanha, mestre, ativo}:{
  sistema:string; nucleo:1|2|3; mudarNucleo:(n:1|2|3)=>void;
  aba:Aba|null; abrir:(a:Aba|null)=>void; fichas:Compacta[]; atual?:Compacta;
  trocar:(id:string)=>void; campanha:string; mestre:boolean; ativo:boolean;
}) {
  const router = useRouter();
  const conteudo = useRef<HTMLDivElement>(null);
  const abas:Aba[] = mestre ? ["Dados","Histórico"] : ["Ficha","Dados","Histórico"];
  return <aside hidden={!aba} className={css.lateral} aria-label="Painel de jogo" onKeyDown={e => {
    e.stopPropagation();
    if(e.key==="Escape") abrir(null);
  }}>
    <nav aria-label="Painel de jogo">
      {abas.map(a => <button key={a} aria-pressed={a===aba} onClick={()=>{conteudo.current?.scrollTo(0,0); abrir(a);}}>{a}</button>)}
      <button aria-label="Recolher painel" onClick={()=>abrir(null)}>×</button>
    </nav>
    <div ref={conteudo} className={css.conteudo}>
      {atual && aba!=="Histórico" && <div className={css.heroi}>
        <b style={atual.foto ? {backgroundImage:'url("'+atual.foto+'")'} : undefined}>{!atual.foto && atual.nome[0]}</b>
        <div>{fichas.length>1 ? <select aria-label="Personagem ativo" value={atual.id} onChange={e=>{trocar(e.target.value);}}>
          {fichas.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}
        </select> : <strong>{atual.nome}</strong>}
        <small>{atual.descricao}</small></div>
      </div>}
      {aba==="Ficha" && (atual ? <>
        {atual.nucleos && <select aria-label="Núcleo ativo" value={nucleo} onChange={e=>mudarNucleo(Number(e.target.value) as 1|2|3)}>
          {atual.nucleos.map(n=><option value={n.numero} key={n.numero}>{n.nome}</option>)}
        </select>}
        <Recursos key={"recursos-"+atual.id} campanha={campanha} ficha={atual} sistema={sistema} ativo={ativo}/>
        <div className={css.links}>
          <a href={`/dashboard/campanhas/${campanha}/personagens/${atual.id}`} target="_blank" rel="noreferrer">Ficha completa ↗</a>
          <button onClick={()=>router.refresh()}>Atualizar</button>
        </div>
        {atual.armas.length>0 && <details className={css.armas} key={"armas-"+atual.id}>
          <summary>Armas · {atual.armas.length}</summary>
          {atual.armas.map((arma,i)=><div key={i}><strong>{arma.nome}</strong><RolarDano {...arma}/></div>)}
        </details>}
        <Testes key={"testes-"+atual.id} ficha={atual} ativo={ativo} nucleo={nucleo}/>
      </> : <p>Crie um personagem na campanha para ver sua ficha aqui. Você já pode consultar o histórico{ativo && " e usar os dados livres"}.</p>)}
      {!ativo && aba==="Dados" && <p>Rolagens indisponíveis nesta campanha.</p>}
      <HistoricoTestes/>
    </div>
  </aside>;
}

const normalizar = (s:string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");

function Testes({ficha,ativo,nucleo}:{ficha:Compacta; ativo:boolean; nucleo:1|2|3}) {
  const testar = useTesteDaFicha();
  const chave = "vtt:favoritos:"+ficha.id;
  const [busca,filtrar] = useState("");
  const [favoritos, definir] = useState<string[]>(()=>{
    try {
      const ids = JSON.parse(localStorage.getItem(chave) || "[]");
      return Array.isArray(ids) ? ids : [];
    } catch { return []; }
  });
  function alternar(id:string) {
    const lista = favoritos.includes(id) ? favoritos.filter(t=>t!==id) : [...favoritos,id];
    definir(lista);
    try { localStorage.setItem(chave,JSON.stringify(lista)); } catch {}
  }
  if (!ficha.testes.length) return null;
  const filtro = normalizar(busca.trim());
  const testes = ficha.testes.filter(t=>normalizar(t.nome).includes(filtro)).map(t=>{
    const id = JSON.stringify([t.atributo,t.pericia]);
    return {t,id,favorito:favoritos.includes(id)};
  }).sort((a,b)=>Number(b.favorito)-Number(a.favorito));
  return <>
    <input type="search" placeholder="Buscar teste…" aria-label="Buscar teste" value={busca} onChange={e=>filtrar(e.target.value)}/>
    {!testes.length && <p>Nenhum teste encontrado.</p>}
    {testes.map(({t,id,favorito})=><div className={css.linhaTeste} key={id}>
      <button aria-label={"Favoritar "+t.nome+" · "+t.atributo} aria-pressed={favorito} onClick={()=>alternar(id)}>{favorito?"★":"☆"}</button>
      <button className={css.teste} disabled={!ativo || !testar} onClick={()=>void testar?.(t.atributo,t.pericia)}>
        {t.nome}<small>{(!t.pericia && ficha.nucleos?.[nucleo-1]?.bonus[t.atributo]) || t.valor} ⚄</small>
      </button>
    </div>)}
  </>;
}
