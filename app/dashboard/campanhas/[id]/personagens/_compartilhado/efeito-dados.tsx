import { useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Impacto } from "./impacto";
import css from "./efeito.module.css";

export type Destaque = {tipo:Impacto; nome:string};

export function Efeito({evento, limpar, destino, oculto}:{
  evento:Destaque; limpar:(v:null)=>void; destino?:Element|null; oculto?:boolean;
}) {
  useEffect(()=>{
    const timer = setTimeout(()=>limpar(null),2200);
    return ()=>clearTimeout(timer);
  },[evento,limpar]);
  if (oculto) return null;
  return createPortal(<div className={css.impacto} data-falha={evento.tipo==="Desastre"} role="status">
    <div className={css.anel} aria-hidden>
      {Array.from({length:24},(_,i)=><i key={i} style={{"--angulo":(i*15)+"deg","--raio":(21+i%4*6)+"vmin"} as CSSProperties}/>)}
    </div>
    <div className={css.faixa}><small>{evento.nome}</small><strong>{evento.tipo}</strong></div>
  </div>,destino ?? document.fullscreenElement ?? document.body);
}
