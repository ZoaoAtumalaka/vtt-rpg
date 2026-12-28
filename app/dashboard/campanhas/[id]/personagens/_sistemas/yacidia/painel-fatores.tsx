"use client";

import { useActionState } from "react";
import { salvarFichaYacidia } from "./actions";
import { chaveDoFator, fatoresMortais, ultimoFatorUsado } from "./fatores-mortais";
import styles from "./yacidia.module.css";

type Props = { campanhaId: string; personagemId: string; ficha: Record<string, string>; editavel: boolean };

export default function PainelFatores({ campanhaId, personagemId, ficha, editavel }: Props) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, personagemId), null);
  return <section className="vtt-ficha-painel vtt-ficha-texto">
    <h2>Fatores mortais</h2>
    <p className={styles.notaMagia}>Não é possível usar o mesmo fator duas vezes seguidas.{ficha[ultimoFatorUsado] && ` Último usado: ${ficha[ultimoFatorUsado]}.`}</p>
    <div className={styles.fatoresMortais}>
      {fatoresMortais.map(({ nome, efeito }) => {
        const valor = Number(ficha[chaveDoFator(nome)] || 0);
        return <form key={nome} action={acao}>
          <input type="hidden" name="edicao" value="mortais" />
          <input type="hidden" name="fator" value={nome} />
          <header><strong>{nome}</strong><output>{valor}</output></header>
          <p>{efeito}</p>
          {editavel && <div>
            <button className={styles.secundario} name="operacao" value="remover" aria-label={`Remover 1 ponto de ${nome}`} disabled={pendente || !valor}>−</button>
            <button className={styles.secundario} name="operacao" value="ganhar" aria-label={`Ganhar 1 ponto de ${nome}`} disabled={pendente}>+</button>
            <button className={styles.primario} name="operacao" value="usar" disabled={pendente || !valor || ficha[ultimoFatorUsado] === nome}>Usar</button>
          </div>}
        </form>;
      })}
    </div>
    {erro && <p role="alert" className={styles.erro}>{erro}</p>}
  </section>;
}
