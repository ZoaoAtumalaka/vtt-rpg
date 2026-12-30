"use client";

import Link from "next/link";
import { useTransition } from "react";

export default function Erro({retry}: {retry: () => void}) {
  const [tentando, iniciar] = useTransition();
  return <main role="alert" style={{margin:"auto",padding:"2rem",maxWidth:"30rem",color:"#f7ead3",background:"#201b18",borderRadius:16}}>
    <p style={{color:"#eec078"}}>VTTETAS</p>
    <h1 style={{fontSize:"1.4rem",marginBlock:"1rem"}}>Não foi possível abrir esta tela.</h1>
    <p>Confira a conexão. Se você acabou de rolar dados ou salvar uma alteração, confira o resultado antes de repetir a ação.</p>
    <button disabled={tentando} style={{marginBlock:"1.5rem",background:"#eec078",color:"#201b18",borderRadius:8,padding:".65rem 1rem",cursor:"pointer"}}
      onClick={() => iniciar(retry)}>{tentando ? "Carregando…" : "Tentar novamente"}</button>
    <Link href="/dashboard" style={{marginLeft:"1rem",textDecoration:"underline"}}>Ir ao painel</Link>
  </main>;
}
