"use client";

import { useActionState, useState } from "react";
import { salvarFichaYacidia } from "./actions";
import styles from "./yacidia.module.css";

type Props = { campanhaId: string; personagemId: string; nome: "Vida" | "Brasa"; atual?: string; maximo?: string; editavel: boolean };

export default function Recurso({ campanhaId, personagemId, nome, atual, maximo, editavel }: Props) {
  const [erro, ajustar, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, personagemId), null);
  const [direcao, definirDirecao] = useState(-1);
  const [aberto, abrir] = useState(false);
  const [quantidade, definirQuantidade] = useState("1");
  const valor = Number(atual || maximo || 0);
  const limite = Number(maximo || 0);
  const proporcao = limite ? Math.min(100, 100 * valor / limite) : 0;
  const ajuste = Number(quantidade);
  const valido = Number.isInteger(ajuste) && ajuste > 0 && ajuste <= 999999;

  return (
    <form action={ajustar} className="vtt-ficha-recurso" data-recurso={nome === "Vida" ? "pv" : "brasa"}>
      <input type="hidden" name="edicao" value="recurso" />
      <input type="hidden" name="recurso" value={nome} />
      <div className="vtt-ficha-recurso-titulo"><strong>{nome}</strong></div>
      <div className="vtt-ficha-recurso-controles">
        {editavel && limite > 0 && <button type={nome === "Brasa" ? "button" : "submit"}
          className="vtt-ficha-recurso-botao" name="delta" value="-1" aria-label={`Reduzir ${nome}`}
          onClick={() => { if(nome === "Brasa") { definirDirecao(-1); definirQuantidade("1"); abrir(true); } }}
          disabled={pendente || valor === 0}>−</button>}
        <span className="vtt-ficha-recurso-preenchimento" style={{ width: `${proporcao}%` }} aria-hidden="true" />
        <span className={`vtt-ficha-recurso-valor ${styles.recursoValor}`} aria-live="polite">{maximo ? `${valor} / ${limite}` : "—"}</span>
        {editavel && limite > 0 && <button type={nome === "Brasa" ? "button" : "submit"}
          className="vtt-ficha-recurso-botao" name="delta" value="1" aria-label={`Aumentar ${nome}`}
          onClick={() => { if(nome === "Brasa") { definirDirecao(1); definirQuantidade("1"); abrir(true); } }}
          disabled={pendente || valor >= limite}>+</button>}
      </div>
      {aberto && <div className={styles.recursoPopup} role="group" aria-label="Ajustar Brasa">
        <label>{direcao < 0 ? "Retirar" : "Adicionar"} Brasa
          <input type="number" min={1} max={999999} autoFocus value={quantidade} onChange={e => definirQuantidade(e.target.value)} />
        </label>
        <small>Resultado: {valido ? Math.max(0, Math.min(limite, valor + direcao * ajuste)) : valor} / {limite}</small>
        <div className={styles.linhaAcoes}>
          <button type="button" onClick={() => abrir(false)}>Cancelar</button>
          <button type="submit" name="delta" value={direcao * ajuste} disabled={!valido || pendente}>Confirmar</button>
        </div>
      </div>}
      {erro && <small className={styles.erro} role="alert">{erro}</small>}
    </form>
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
