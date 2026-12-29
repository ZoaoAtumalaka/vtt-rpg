"use client";
import Image from "next/image";
import SimboloItem from "../../_compartilhado/simbolo-item";
import AlcaItem from "../../_compartilhado/alca-item";
import { moverVisivel } from "../../_compartilhado/ordem-itens";
import CampoImagem from "@/app/_compartilhado/recorte-imagem";

import { useId, type ReactNode } from "react";
import { CategoriaItem, CampoDano, RolarDano } from "../../_compartilhado/dano-arma";
import { BotaoDado } from "../../_compartilhado/mesa-testes";
import { recurso, valorInicial, type Bloco, type Campo, type Valor, type Valores } from "./modelo";
import styles from "./generico.module.css";

export type CamposProps = {
  valores: Valores; nome: string; mestre?: boolean; retrato?: string | null; editando?: boolean; previa?: boolean;
  alterar?: (id: string, valor: Valor) => void; alterarNome?: (nome: string) => void;
  escolherRetrato?: (arquivo: File | null) => void; removerRetrato?: () => void;
  ajustar?: (id: string, delta: number) => void; ocupado?: boolean; podeRolar?: boolean;
};

function Linhas({ campo, valor, editando, alterar }: {
  campo: Campo; valor: string[][]; editando?: boolean; alterar: (v: Valor) => void;
}) {
  const lista = campo.tipo === "lista";
  const colunas = lista ? ["Nome", "Descrição", "Quantidade"] : campo.opcoes;
  function mudar(i: number, j: number, v: string) {
    alterar(valor.map((linha, indice) => indice === i ? (lista && j >= 3 && linha.length === 3 ? [...linha, "", ""] : linha).map((antigo, coluna) => coluna === j ? v : antigo) : linha));
  }
  const linhas = valor.map((linha, i) => (
    lista ? <details data-card-item data-categoria-item={linha[3] || (campo.titulo === "Itens" ? "Equipamento" : undefined)} key={i} className={styles.item} open={editando || undefined}>
      <summary>
        {editando && <AlcaItem nome={linha[0] || "Item"} indice={i} total={valor.length}
          mover={(de, para) => alterar(moverVisivel(valor, valor, de, para))}/>}
        <span>{(linha[3] || campo.titulo === "Itens") && <SimboloItem categoria={linha[3] || "Equipamento"}/>}{linha[0] || "Novo item"}</span>{linha[2] && <small> × {linha[2]}</small>}</summary>
      {editando ? <div className={styles.camposLista}>
        {colunas.map((coluna, j) => <label key={coluna}>{coluna}
          {j === 1 ? <textarea maxLength={2000} value={linha[j]} onChange={e => mudar(i,j,e.target.value)}/>
            : <input maxLength={2000} value={linha[j]} onChange={e => mudar(i,j,e.target.value)}/>}
        </label>)}
        <details open={linha[3] ? true : undefined}>
          <summary>Categoria e dano</summary>
          <CategoriaItem valor={linha[3]} mudar={v=>mudar(i,3,v)}/>
          {linha[3] === "Arma" && <CampoDano valor={linha[4] || ""} mudar={v=>mudar(i,4,v)}/>}
        </details>
        <button type="button" onClick={() => alterar(valor.filter((_, n) => n !== i))}>Remover item</button>
      </div> : <><p className={styles.prosa}>{linha[1] || "Sem descrição."}</p>
        {linha[3] && <small>{linha[3]}{linha[3] === "Arma" && linha[4] && " · "+linha[4]}</small>}
        {linha[3] === "Arma" && <RolarDano nome={linha[0]} dano={linha[4]}/>}</>}
    </details> : null
  ));
  return <div className={styles.lista}>
    {lista ? linhas : <div className={styles.tabelaScroll}><table>
      <thead><tr>{colunas.map(c => <th key={c}>{c}</th>)}{editando && <th>Excluir</th>}</tr></thead>
      <tbody>{valor.map((linha,i) => <tr key={i}>{linha.map((celula,j) => <td key={j}>
        {editando ? <input aria-label={`${colunas[j]}, linha ${i+1}`} maxLength={2000} value={celula} onChange={e => mudar(i,j,e.target.value)}/> : celula || "—"}
      </td>)}{editando && <td><button type="button" aria-label={`Remover linha ${i+1}`} onClick={() => alterar(valor.filter((_, n) => n !== i))}>×</button></td>}</tr>)}</tbody>
    </table></div>}
    {!valor.length && <small className={styles.muted}>Nenhum registro.</small>}
    {editando && <button type="button" disabled={valor.length >= 80} onClick={() => alterar([...valor, colunas.map((_,i) => lista && i === 2 ? "1" : "")])}>+ {lista ? "Adicionar item" : "Adicionar linha"}</button>}
  </div>;
}
function CampoVisual({ campo, props }: { campo: Campo; props: CamposProps }) {
  const uid = useId();
  const { valores, editando: editarGeral, previa, nome, retrato, alterar, alterarNome, escolherRetrato, removerRetrato, ajustar: ajustarGeral, ocupado, podeRolar } = props;
  const protegido = !!campo.calculo || (!!campo.somenteMestre && !props.mestre);
  const editando=editarGeral && !protegido;
  const ajustar=protegido?undefined:ajustarGeral;
  const valor = valores[campo.id] ?? valorInicial(campo);
  const mudar = (v: Valor) => alterar?.(campo.id, v);
  const dado = campo.formula && !editando && (
    previa ? <span className={styles.iconeDado} aria-label="Rolagem configurada">⚄</span>
      : podeRolar && <BotaoDado atributo={campo.id} nome={campo.titulo}/>
  );
  if (campo.tipo === "retrato") return <div className={styles.retratoCampo}>
    <div className={styles.retrato}>
      {retrato ? <Image fill unoptimized src={retrato} alt="Retrato do personagem"/> : <span>{previa ? "♙" : (Array.from(nome.trim())[0] || "♙")}</span>}
    </div>
    {editando && <><label className={styles.escolherFoto} htmlFor={uid}>
        {retrato ? "Trocar foto" : "Escolher foto"}
        <CampoImagem id={uid} onFile={arquivo => escolherRetrato?.(arquivo)}/>
      </label>
      {retrato && <button type="button" onClick={removerRetrato}>Remover foto</button>}</>}
  </div>;
  if (campo.tipo === "rolagem") return <div className={styles.rolagemCampo}>
    <span>{campo.titulo}<small>{campo.formula?.dados.map(d => "d" + d).join(" + ")}</small></span>
    {dado}
  </div>;
  const r = campo.tipo === "recurso" ? recurso(valor) ?? { atual: 0, maximo: 0 } : null;
  return <div className={styles.campo} data-tipo={campo.tipo} data-cor={campo.cor}>
    <div className={styles.campoTitulo}><label htmlFor={editando ? uid : undefined}>{campo.titulo}{campo.calculo ? " · Calculado" : campo.somenteMestre ? " · Mestre" : ""}</label>{dado}</div>
    {r ? <>
      <div className={styles.barraRecurso}>
        <span style={{width: (r.maximo ? r.atual / r.maximo * 100 : 0) + "%"}}/>
        {!editando && ajustar && <button type="button" disabled={ocupado || r.atual === 0} aria-label={`Diminuir ${campo.titulo}`} onClick={() => ajustar(campo.id,-1)}>−</button>}
        <strong>{r.atual} / {r.maximo}</strong>
        {!editando && ajustar && <button type="button" disabled={ocupado || r.atual >= r.maximo} aria-label={`Aumentar ${campo.titulo}`} onClick={() => ajustar(campo.id,1)}>+</button>}
      </div>
      {editando && <div className={styles.duas}><label>Atual<input id={uid} type="number" min={0} max={r.maximo} value={r.atual} onChange={e => mudar({ ...r, atual: Math.max(0, Math.min(r.maximo, Number(e.target.value))) })}/></label>
        <label>Máximo<input type="number" min={0} max={100000} value={r.maximo} onChange={e => {const maximo = Math.max(0, Math.min(100000, Number(e.target.value))); mudar({ maximo, atual: Math.min(r.atual,maximo) });}}/></label></div>}
    </> : campo.tipo === "lista" || campo.tipo === "tabela" ?
      <Linhas campo={campo} valor={Array.isArray(valor) ? valor : []} editando={editando} alterar={mudar}/>
      : editando ? campo.tipo === "nome" ?
        <input id={uid} required maxLength={100} value={nome} onChange={e => alterarNome?.(e.target.value)}/>
      : campo.tipo === "numero" ? <input id={uid} type="number" min={-100000} max={100000} value={Number(valor)} onChange={e => mudar(Math.max(-100000,Math.min(100000,Number(e.target.value))))}/>
      : campo.tipo === "selecao" ? <select id={uid} value={String(valor)} onChange={e => mudar(e.target.value)}><option value="">Selecione</option>{campo.opcoes.map(o => <option key={o}>{o}</option>)}</select>
      : campo.tipo === "longo" ? <textarea id={uid} rows={5} maxLength={8000} value={String(valor)} onChange={e => mudar(e.target.value)}/>
      : <input id={uid} maxLength={500} value={String(valor)} onChange={e => mudar(e.target.value)}/>
      : <p className={campo.tipo === "numero" ? styles.numero : styles.prosa}>{campo.tipo === "nome" ? nome || "Personagem" : String(valor) || "—"}</p>}
  </div>;
}

export function BlocoVisual({ bloco, props, controles }: { bloco: Bloco; props: CamposProps; controles?: ReactNode }) {
  const conteudo = <div className={styles.gradeCampos} data-colunas={bloco.colunas} style={{"--colunas": bloco.colunas} as React.CSSProperties}>
    {bloco.campos.map(campo => <CampoVisual key={campo.id} campo={campo} props={props}/>)}
  </div>;
  const recolher = bloco.recolhivel || bloco.local === "direita";
  return <article className={styles.bloco} data-cor={bloco.cor}>
    {recolher ? <details open={props.editando || props.previa || undefined}>
      <summary><strong>{bloco.titulo}</strong><span className={styles.chevron}>⌄</span></summary>{conteudo}
    </details> : <><h2>{bloco.titulo}</h2>{conteudo}</>}
    {controles}
  </article>;
}
