import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { HistoricoTestes, useTesteDaFicha } from "../personagens/_compartilhado/mesa-testes";
import type { Compacta } from "./resumo";
import css from "./mesa.module.css";

export type Aba = "Ficha" | "Dados" | "Histórico";

export function Lateral({aba, abrir, fichas, atual, trocar, campanha, mestre, ativo}:{
  aba:Aba|null; abrir:(a:Aba|null)=>void; fichas:Compacta[]; atual?:Compacta;
  trocar:(id:string)=>void; campanha:string; mestre:boolean; ativo:boolean;
}) {
  const testar = useTesteDaFicha();
  const router = useRouter();
  const conteudo = useRef<HTMLDivElement>(null);
  const [busca,filtrar] = useState("");
  const abas:Aba[] = mestre ? ["Dados","Histórico"] : ["Ficha","Dados","Histórico"];
  const normalizar = (s:string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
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
        <div>{fichas.length>1 ? <select aria-label="Personagem ativo" value={atual.id} onChange={e=>{trocar(e.target.value); filtrar("");}}>
          {fichas.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}
        </select> : <strong>{atual.nome}</strong>}
        <small>{atual.descricao}</small></div>
      </div>}
      {aba==="Ficha" && (atual ? <>
        <div className={css.recursos}>
          {atual.recursos.map((r,i)=>{
            const [n,max]=r.valor.split("/").map(Number);
            return <div key={i}>{r.nome}<strong>{r.valor}</strong>
              {max>0 && Number.isFinite(n) && <progress aria-label={r.nome} value={Math.max(0,n)} max={max}/>}
            </div>;
          })}
        </div>
        <div className={css.links}>
          <a href={`/dashboard/campanhas/${campanha}/personagens/${atual.id}`} target="_blank" rel="noreferrer">Ficha completa ↗</a>
          <button onClick={()=>router.refresh()}>Atualizar</button>
        </div>
        {atual.testes.length>0 && <>
          <input type="search" placeholder="Buscar teste…" aria-label="Buscar teste" value={busca} onChange={e=>filtrar(e.target.value)}/>
          {atual.testes.filter(t=>normalizar(t.nome).includes(normalizar(busca.trim()))).map(t=>
            <button className={css.teste} key={JSON.stringify([t.atributo,t.pericia])}
              disabled={!ativo || !testar} onClick={()=>void testar?.(t.atributo,t.pericia)}>
              {t.nome}<small>{t.valor} ⚄</small>
            </button>)}
        </>}
      </> : <p>Crie um personagem na campanha para ver sua ficha aqui. Você já pode consultar o histórico{ativo && " e usar os dados livres"}.</p>)}
      {!ativo && aba==="Dados" && <p>Rolagens indisponíveis nesta campanha.</p>}
      <HistoricoTestes/>
    </div>
  </aside>;
}
