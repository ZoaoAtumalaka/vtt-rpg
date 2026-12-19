"use client";

import { useActionState } from "react";
import { salvarFichaYacidia } from "./actions";
import styles from "./yacidia.module.css";

type Props = {
  campanhaId: string;
  personagemId: string;
  nome: "Vida" | "Brasa";
  atual?: string;
  maximo?: string;
  editavel: boolean;
};

export default function Recurso({ campanhaId, personagemId, nome, atual, maximo, editavel }: Props) {
  const [erro, ajustar, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, personagemId), null);
  const valor = Number(atual || maximo || 0);
  const limite = Number(maximo || 0);
  const proporcao = limite ? Math.min(100, 100 * valor / limite) : 0;

  return (
    <form action={ajustar} className="vtt-ficha-recurso" data-recurso={nome === "Vida" ? "pv" : "brasa"}>
      <input type="hidden" name="edicao" value="recurso" />
      <input type="hidden" name="recurso" value={nome} />
      <div className="vtt-ficha-recurso-titulo"><strong>{nome}</strong></div>
      <div className="vtt-ficha-recurso-controles">
        {editavel && limite > 0 && (
          <button type="submit" className="vtt-ficha-recurso-botao" name="delta" value="-1"
            aria-label={`Reduzir ${nome}`} disabled={pendente || valor === 0}>−</button>
        )}
        <span className="vtt-ficha-recurso-preenchimento" style={{ width: `${proporcao}%` }} aria-hidden="true" />
        <span className={`vtt-ficha-recurso-valor ${styles.recursoValor}`} aria-live="polite">
          {maximo ? `${valor} / ${limite}` : "—"}
        </span>
        {editavel && limite > 0 && (
          <button type="submit" className="vtt-ficha-recurso-botao" name="delta" value="1"
            aria-label={`Aumentar ${nome}`} disabled={pendente || valor >= limite}>+</button>
        )}
      </div>
      {erro && <small className={styles.erro} role="alert">{erro}</small>}
    </form>
  );
}
