"use client";

import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useState } from "react";
import css from "./livro.module.css";

const Livro = dynamic(() => import("./livro"), {loading:()=> <span role="status">Abrindo livro…</span>});

export default function Compendio({sistema,ficha,aoAbrir}:{sistema:string; ficha?:boolean; aoAbrir?:()=>void}) {
  const [aberto, abrir] = useState(false);
  if (sistema !== "Yacidia" && sistema !== "Jujutsu") return null;
  return <>
    <button className={ficha ? "vtt-rolagens-botao-historico "+css.ficha : css.abrir} title="Compêndio" aria-label="Compêndio" type="button" aria-haspopup="dialog" onClick={()=>{aoAbrir?.(); abrir(true);}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20"/>
      </svg><span>Compêndio</span>
    </button>
    {aberto && createPortal(<Livro sistema={sistema} fechar={()=>abrir(false)}/>,document.fullscreenElement ?? document.body)}
  </>;
}
