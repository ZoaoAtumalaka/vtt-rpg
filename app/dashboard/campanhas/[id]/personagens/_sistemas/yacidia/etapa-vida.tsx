"use client";

import { useEffect, useRef } from "react";
import AnimacaoVida from "./animacao-vida";
import SimboloYacidia from "./simbolo-yacidia";
import { type PlanoVida, type RolagemVida } from "./status";
import styles from "./yacidia.module.css";

const sinal = (valor: number) => valor >= 0 ? "+" + valor : String(valor);
function DialogoLancamento({ vida, aoTerminar }: { vida: RolagemVida | null; aoTerminar: () => void }) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{ const el=ref.current; if(el && !el.open)el.showModal(); return ()=>el?.close(); },[]);
  return <dialog ref={ref} className={styles.dialogoNivel} aria-label="Rolagem de Vida inicial" onCancel={e=>e.preventDefault()}>
    <div className={styles.cabecalhoNivel}><SimboloYacidia nome="vida"/><h2>Vida inicial</h2><p>O destino está nos dados.</p></div>
    {vida ? <AnimacaoVida dados={vida.dados} animar aoTerminar={aoTerminar}/> : <p className={styles.esperaVida} role="status">Preparando os dados…</p>}
  </dialog>;
}
export default function EtapaVida({ plano, vida, rolando, aoRolar, aoTerminar }: {
  plano: PlanoVida; vida: RolagemVida | null; rolando: boolean; aoRolar: () => void; aoTerminar: () => void;
}) {
  const faces = [...Array<number>(plano.quantidade).fill(plano.faces), ...(plano.tanque ? [12] : [])];
  return <div className={styles.vidaEtapa}>
    <p className={styles.vidaNota}>Role seus dados raciais. Os bônus de Resiliência, classe e função já estão calculados.</p>
    <div className={styles.vidaFormula}>
      <span><small>Raça</small><strong>{plano.quantidade}d{plano.faces}</strong></span>
      {plano.tanque && <span><small>Tanque</small><strong>+1d12</strong></span>}
      <span><small>Resiliência</small><strong>{sinal(plano.resiliencia)}</strong></span>
      <span><small>Classe</small><strong>{sinal(plano.classe)}</strong></span>
    </div>
    {vida && !rolando ? <>
      <AnimacaoVida dados={vida.dados}/>
      <div className={styles.vidaResultado} role="status">
        <div><small>Vida máxima inicial</small><p>{vida.dados.map(d=>d.valor).join(" + ")} {sinal(vida.resiliencia)} {sinal(vida.classe)}</p></div>
        <strong>{vida.ganho}</strong>
      </div>
      <small className={styles.vidaNota}>Esse resultado será salvo na ficha.</small>
    </> : <>
      <div className={styles.vidaDados}>{faces.map((f,i)=><div key={i} className={styles.vidaDado}><SimboloYacidia nome="dado"/><small>d{f}</small></div>)}</div>
      <button className={styles.vidaRolar} type="button" disabled={rolando} onClick={aoRolar}><SimboloYacidia nome="dado"/>{rolando ? "Rolando…" : "Rolar dados de Vida"}</button>
    </>}
    {rolando&&<DialogoLancamento vida={vida} aoTerminar={aoTerminar}/>}
  </div>;
}
