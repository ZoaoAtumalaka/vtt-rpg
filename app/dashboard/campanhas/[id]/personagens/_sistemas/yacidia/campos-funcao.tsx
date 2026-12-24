"use client";
import { CadernoDupla } from "../../_compartilhado/caderno-criacao";
import { funcoes } from "./dados";
import { dadosFuncoes } from "./catalogo";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

export default function CamposFuncao({ valor, aoEscolher, criacao = false }: { valor: string; aoEscolher: (valor: typeof funcoes[number]) => void; criacao?:boolean }) {
  const selecionada = funcoes.find(f=>f===valor);
  const cartoes = <div role="group" aria-label="Função do personagem" className={styles.cartoesFuncao}>
    {(["Tanque", "Combatente", "Suporte"] as const).map(funcao => <button key={funcao} type="button" className={styles.cartaoEscolha} data-funcao={funcao} aria-pressed={valor === funcao} onClick={() => aoEscolher(funcao)}>
      <SimboloYacidia nome={funcao}/><strong>{funcao}</strong>{!criacao && <span>{dadosFuncoes[funcao].descricao}</span>}
    </button>)}
  </div>;
  return <div className={styles.escolhaBloco}>
    <input type="hidden" name="Função" value={valor}/>
    {criacao ? <CadernoDupla esquerda={cartoes} direita={selecionada ? <><h3>{selecionada}</h3><p>{dadosFuncoes[selecionada].descricao}</p></> : <p>Selecione uma função para consultar seus benefícios.</p>}/> : cartoes}
  </div>;
}
