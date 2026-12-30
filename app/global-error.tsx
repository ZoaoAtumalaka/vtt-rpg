"use client";

import Erro from "./error";

export default function ErroGlobal({retry}: {retry: () => void}) {
  return <html lang="pt-BR"><body style={{margin:0,minHeight:"100dvh",display:"grid",background:"#131111",fontFamily:"system-ui"}}>
    <Erro retry={retry}/>
  </body></html>;
}
