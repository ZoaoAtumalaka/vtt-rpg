"use client";
import { useActionState } from "react";
import { importarFicha } from "./importar-ficha-actions";
export default function ImportarFicha({campanhaId,mestreId,jogadores}:{campanhaId:string;mestreId:string;jogadores:{usuarioId:string;nome:string|null}[]}){
  const [mensagem,acao,pendente]=useActionState(importarFicha.bind(null,campanhaId),"");
  return <details className="vtt-identidade"><summary className="vtt-campanha-acao">Importar backup de ficha</summary>
    <form action={acao} className="vtt-identidade-form">
      <label>Arquivo exportado pelo VTTETAS<input type="file" name="arquivo" accept=".json,application/json" required/></label>
      <label>Proprietário da nova ficha<select name="usuarioId" defaultValue={mestreId}><option value={mestreId}>Mestre</option>{jogadores.filter(j=>j.usuarioId!==mestreId).map(j=><option key={j.usuarioId} value={j.usuarioId}>{j.nome||"Jogador"}</option>)}</select></label>
      <p>Cria uma cópia no mesmo sistema, sem retrato nem histórico de rolagens da campanha de origem.</p>
      <button className="vtt-campanha-primario" disabled={pendente}>Importar como nova ficha</button>{mensagem&&<p role="status">{mensagem}</p>}
    </form>
  </details>;
}
