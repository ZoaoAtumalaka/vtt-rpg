"use client";

import { useContext, useState } from "react";
import { RolagemLivre } from "./menu-dados";
import { categoriasInventario, lerDano, tiposDeDados } from "./tipos-de-dados";

export function CategoriaItem({ valor, mudar }: { valor?: string; mudar: (v:string)=>void }) {
  return <label>Categoria
    <select className="vtt-inventario-campo" value={valor || "Equipamento"} onChange={e=>mudar(e.target.value)}>
      {categoriasInventario.map(c=><option key={c}>{c}</option>)}
    </select>
  </label>;
}

export function CampoDano({ valor, mudar }: { valor: string; mudar: (v:string)=>void }) {
  const modos = valor.split("/");
  const valido = modos.every(m => lerDano(m));
  const ultimo = modos.at(-1)?.trim() ?? "";
  return <div className="vtt-dano-arma vtt-inventario-largo">
    <label>Dano da arma
      <input name="dado" className="vtt-inventario-campo" maxLength={100} placeholder="2d6 + 1d4 + 2"
        value={valor} onChange={e=>mudar(e.target.value)}/>
    </label>
    <div role="group" aria-label="Adicionar dados de dano">
      {tiposDeDados.map(faces=>{
        const proximo = valor.trimEnd() + (ultimo ? " + " : "") + "1d" + faces;
        return <button key={faces} type="button" disabled={proximo.length > 100 || !lerDano(proximo.split("/").at(-1)!)}
          onClick={()=>mudar(proximo)}>+ d{faces}</button>;
      })}
      <button type="button" disabled={!valor} onClick={()=>mudar("")}>Limpar</button>
    </div>
    <small>{valor && !valido ? "Dano sem rolagem automática. Use até 15 dados por modo, ex.: 2d6 + 2." :
      "Até 15 dados. Separe modos de ataque com / (ex.: 4d6 / 2d4)."}</small>
  </div>;
}

export function RolarDano({ nome, dano, modos }: {
  nome: string; dano?: string; modos?: { rotulo: string; formula: string }[];
}) {
  const rolar = useContext(RolagemLivre);
  const [pendente, aguardar] = useState(false);
  if (!rolar) return null;
  const opcoes = modos ?? (dano || "").split("/").map(texto => ({ rotulo: "", formula: texto.trim() }));
  return <div className="vtt-dano-arma"><div>
    {opcoes.map(({ rotulo, formula },i)=>{
      const ataque = lerDano(formula);
      if (!ataque) return <small key={i}>{formula ? "Fórmula inválida: "+formula+"." : "Arma sem dano."} Edite o item e informe os dados, por exemplo 2d6 + 2.</small>;
      return <button key={i} type="button" disabled={pendente} onClick={async ()=>{
        aguardar(true);
        try { await rolar(ataque.dados, { nome: (rotulo ? nome+" · "+rotulo : nome).trim().slice(0, 100) || "Arma", formula }); }
        finally { aguardar(false); }
      }}>{rotulo || "Rolar dano"} · {formula}</button>;
    })}
  </div></div>;
}
