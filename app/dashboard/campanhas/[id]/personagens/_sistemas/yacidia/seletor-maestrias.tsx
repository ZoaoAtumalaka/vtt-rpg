"use client";
import { pericias, dadosMaestria } from "./dados";
import styles from "./yacidia.module.css";

export function nomesElegiveis(ficha: Record<string,string>) {
  return pericias.filter(([nome]) => Number(ficha[nome] || 0) < 12).map(([nome]) => nome);
}
const texto = (valor: number) => valor ? "d"+valor : "Sem maestria";
export default function SeletorMaestrias({ ficha, quantidade, escolhidas, aoEscolher, bloqueado = false }: {
  ficha: Record<string,string>; quantidade: number; escolhidas: string[]; aoEscolher: (nomes: string[]) => void; bloqueado?: boolean;
}) {
  const elegiveis = nomesElegiveis(ficha);
  const limite = Math.min(quantidade, elegiveis.length);
  return <div className={styles.seletorMaestrias}>
    <div className={styles.maestriasCabecalho}><div><h3>Melhorias de perícia</h3><p>Escolha {limite} perícias diferentes para avançar um dado de maestria.</p></div><strong>{escolhidas.length}/{limite}</strong></div>
    {limite < quantidade && <p className={styles.notaMagia}>As demais perícias já alcançaram d12.</p>}
    <div className={styles.maestriasGrade}>{pericias.map(([nome, atributo]) => {
      const atual = Number(ficha[nome] || 0), proximo = dadosMaestria[Math.min(5,Math.max(0,dadosMaestria.findIndex(d=>d===atual))+1)];
      const selecionada = escolhidas.includes(nome), maximo = atual>=12;
      return <button type="button" key={nome} className={styles.maestriaEscolha} aria-pressed={selecionada} disabled={bloqueado || maximo || !selecionada && escolhidas.length>=limite}
        onClick={()=>aoEscolher(selecionada ? escolhidas.filter(n=>n!==nome) : [...escolhidas,nome])}>
        <span><strong>{nome}</strong><small>{atributo}</small></span>
        <span className={styles.maestriaEvolucao}>{texto(atual)} {maximo ? <small>Máximo</small> : <><span aria-hidden="true">→</span><b>{texto(proximo)}</b></>}</span>
        <span className={styles.maestriaCheck} aria-hidden="true">{selecionada ? "✓" : "+"}</span>
      </button>;
    })}</div>
  </div>;
}
