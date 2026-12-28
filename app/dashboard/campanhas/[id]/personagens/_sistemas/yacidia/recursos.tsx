"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { salvarFichaYacidia } from "./actions";
import type { fatoresSemLimite } from "./dados";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

type Props = { campanhaId: string; personagemId: string; nome: "Vida" | "Brasa" | typeof fatoresSemLimite[number]; atual?: string; maximo?: string; editavel: boolean };

export default function Recurso({ campanhaId, personagemId, nome, atual, maximo, editavel }: Props) {
  const [direcao, definirDirecao] = useState(-1);
  const [aberto, abrir] = useState(false);
  const [quantidade, definirQuantidade] = useState("1");
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, ajustar, pendente] = useActionState(async (_estado: string | null, dados: FormData) => {
    const falha = await salvarFichaYacidia(campanhaId, personagemId, null, dados);
    if (!falha) abrir(false);
    return falha;
  }, null);
  useEffect(() => {
    const el = dialogo.current;
    if (aberto && el && !el.open) el.showModal();
    if (!aberto && el?.open) el.close();
  }, [aberto]);
  const semLimite = nome !== "Vida" && nome !== "Brasa";
  const tipo = nome === "Vida" ? "pv" : nome === "Brasa" ? "brasa" : nome === "Fator de motivação" ? "motivacao" : nome === "Zelo" ? "zelo" : "desespero";
  const valor = Number(atual || maximo || 0);
  const limite = Number(maximo || 0);
  const proporcao = limite ? Math.max(0, Math.min(100, 100 * valor / limite)) : 0;
  const ajuste = Number(quantidade);
  const maxAjuste = semLimite ? Number.MAX_SAFE_INTEGER : 999999;
  const disponivel = direcao < 0 ? valor : semLimite ? Number.MAX_SAFE_INTEGER - valor : Math.max(0,limite-valor);
  const valido = Number.isInteger(ajuste) && ajuste > 0 && ajuste <= maxAjuste;
  const resultado = valido ? Math.max(0, semLimite ? valor+direcao*ajuste : Math.min(limite,valor+direcao*ajuste)) : valor;
  const podeAjustar = editavel && (semLimite || limite > 0);
  function abrirAjuste(delta: number) { definirDirecao(delta); definirQuantidade("1"); abrir(true); }

  return (
    <div className="vtt-ficha-recurso" data-recurso={tipo} data-sem-limite={semLimite || undefined}>
      <div className="vtt-ficha-recurso-titulo"><strong>{nome}</strong></div>
      <div className="vtt-ficha-recurso-controles">
        {podeAjustar && <button type="button"
          className="vtt-ficha-recurso-botao" aria-label={`Reduzir ${nome}`}
          onClick={() => abrirAjuste(-1)} disabled={pendente || valor === 0}>−</button>}
        {!semLimite && <span className="vtt-ficha-recurso-preenchimento" style={{ width: `${proporcao}%` }} aria-hidden="true" />}
        <span className={`vtt-ficha-recurso-valor ${styles.recursoValor}`} aria-live="polite">{semLimite ? valor.toLocaleString("pt-BR") : maximo ? `${valor} / ${limite}` : "—"}</span>
        {podeAjustar && <button type="button"
          className="vtt-ficha-recurso-botao" aria-label={`Aumentar ${nome}`}
          onClick={() => abrirAjuste(1)} disabled={pendente || (semLimite ? valor >= Number.MAX_SAFE_INTEGER : valor >= limite)}>+</button>}
      </div>
      <dialog ref={dialogo} className={styles.recursoDialogo} aria-label={`Ajustar ${nome}`} onCancel={e=>{e.preventDefault();if(!pendente)abrir(false);}}>
        <header className={styles.recursoDialogoTitulo}>
          <div><SimboloYacidia nome={nome==="Vida"?"vida":nome==="Fator de motivação"?"recompensa":nome==="Fator de desespero"?"Maldição":"Canalização do arcano"}/><h2>{direcao < 0 ? "Retirar" : "Adicionar"} {nome}</h2></div>
          <button type="button" className={styles.secundario} aria-label="Fechar" onClick={()=>abrir(false)} disabled={pendente}>×</button>
        </header>
        {aberto&&<form action={ajustar} className={styles.uiForm}>
          <input type="hidden" name="edicao" value="recurso"/><input type="hidden" name="recurso" value={nome}/>
          <div className={styles.recursoComparacao}><div><small>Atual</small><strong>{valor.toLocaleString("pt-BR")}</strong></div><span>→</span><div><small>Após ajuste</small><strong>{resultado.toLocaleString("pt-BR")}</strong></div></div>
          {!semLimite && <><div className={styles.recursoTrilha}><span style={{width:`${limite>0?resultado/limite*100:0}%`}}/></div><small className={styles.notaMagia}>Máximo: {limite.toLocaleString("pt-BR")}</small></>}
          <label>Quantidade<input type="number" min={1} max={maxAjuste} autoFocus required value={quantidade} onChange={e=>definirQuantidade(e.target.value)}/></label>
          <div className={styles.ajustesRapidos}>
            {[1,10,100].map(n=><button type="button" key={n} className={styles.secundario} onClick={()=>definirQuantidade(String(Math.min(disponivel,n)))} disabled={disponivel<n}>{n}</button>)}
            {(!semLimite || direcao < 0) && <button type="button" className={styles.secundario} onClick={()=>definirQuantidade(String(Math.min(maxAjuste, disponivel)))} disabled={disponivel<=0}>Tudo</button>}
          </div>
          {erro&&<p className={styles.erro} role="alert">{erro}</p>}
          <div className={styles.dialogoRodape}>
            <button type="button" className={styles.secundario} onClick={()=>abrir(false)} disabled={pendente}>Cancelar</button>
            <button type="submit" className={styles.primario} name="delta" value={direcao*ajuste} disabled={!valido||pendente||(semLimite && !Number.isSafeInteger(resultado))}>{pendente?"Salvando…":"Confirmar"}</button>
          </div>
        </form>}
      </dialog>
    </div>
  );
}

export function Descanso({campanhaId,personagemId,versao}:{campanhaId:string;personagemId:string;versao:string}) {
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  return <details className={styles.painelInterno}><summary>Descanso</summary>
    <form action={acao} className={styles.painelInterno}>
      <input type="hidden" name="edicao" value="descanso"/><input type="hidden" name="versao" value={versao}/>
      <label>Tipo de descanso<select name="tipo" required><option value="incompleto">Incompleto (4h)</option><option value="longo">Longo (8h)</option><option value="completo">Completo (8h + alimentação)</option></select></label>
      <button disabled={pendente} type="submit">Confirmar descanso</button>
      {erro&&<p role="alert" className={styles.erro}>{erro}</p>}
    </form>
  </details>;
}
