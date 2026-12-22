"use client";
import { funcoes } from "./dados";
import { dadosFuncoes } from "./catalogo";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

export default function CamposFuncao({ valor, aoEscolher }: { valor: string; aoEscolher: (valor: typeof funcoes[number]) => void }) {
  return <div className={styles.escolhaBloco}>
    <input type="hidden" name="Função" value={valor}/>
    <div role="group" aria-label="Função do personagem" className={styles.cartoesFuncao}>
      {(["Tanque", "Combatente", "Suporte"] as const).map(funcao => <button key={funcao} type="button" className={styles.cartaoEscolha} data-funcao={funcao} aria-pressed={valor === funcao} onClick={() => aoEscolher(funcao)}>
        <SimboloYacidia nome={funcao}/><strong>{funcao}</strong><span>{dadosFuncoes[funcao].descricao}</span>
      </button>)}
    </div>
  </div>;
}
