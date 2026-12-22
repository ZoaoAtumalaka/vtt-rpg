"use client";

import { useState } from "react";
import { BotaoDado } from "../../_compartilhado/mesa-testes";
import { atributosDaPericia } from "./testes";
import styles from "./yacidia.module.css";

const dados = [4, 6, 8, 10, 12] as const;
const formas: Record<number, string> = { 4:"16,3 29,28 3,28", 6:"4,4 28,4 28,28 4,28", 8:"16,2 30,16 16,30 2,16", 10:"16,2 29,12 25,24 16,30 7,24 3,12", 12:"16,2 29,9 29,23 16,30 3,23 3,9" };
function Face({ faces }: { faces: number }) {
  return <svg viewBox="0 0 32 32" aria-hidden="true"><polygon points={formas[faces]} fill="currentColor" fillOpacity=".09" stroke="currentColor" strokeWidth="1.4"/><text x="16" y={faces===4?"22":"19.5"} textAnchor="middle" fill="currentColor" fontSize="10" fontWeight="700">{faces}</text></svg>;
}
function TrilhaMaestria({ maestria, aoAlterar, nome }: { maestria: number; aoAlterar?: (valor: number) => void; nome: string }) {
  return <div className={styles.trilhaMaestria} role="group" aria-label={aoAlterar ? `Maestria de ${nome}` : maestria ? `Maestria 1d${maestria}` : "Sem maestria"}>
    {dados.map(faces => aoAlterar ? <button key={faces} type="button" className={styles.dadoMaestria} data-conquistado={faces <= maestria} data-atual={faces===maestria} aria-pressed={faces===maestria} aria-label={`1d${faces}`} title={faces===maestria?"Remover maestria":`Selecionar 1d${faces}`} onClick={()=>aoAlterar(faces===maestria?0:faces)}><Face faces={faces}/></button>
    : <span key={faces} className={styles.dadoMaestria} data-conquistado={faces<=maestria} data-atual={faces===maestria}><Face faces={faces}/></span>)}
  </div>;
}
export function MaestriaEditavel({ nome, inicial }: { nome: string; inicial: number }) {
  const [maestria, definirMaestria] = useState(inicial);
  return <div className={styles.periciaEdicao}>
    <strong>{nome}</strong><input type="hidden" name={nome} value={maestria}/>
    <TrilhaMaestria nome={nome} maestria={maestria} aoAlterar={definirMaestria}/>
    <button type="button" className={styles.limparMaestria} onClick={()=>definirMaestria(0)} disabled={!maestria} aria-label={`Retirar maestria de ${nome}`}>×</button>
  </div>;
}

export default function PericiaYacidia({ nome, maestria }: { nome: string; maestria: number }) {
  const opcoes = atributosDaPericia(nome);
  const [atributo, definirAtributo] = useState<string>(opcoes[0] ?? "");
  return (
    <div className={styles.periciaLinha}>
      <dt>{nome}</dt>
      <dd className={styles.periciaAtributo}>
        {opcoes.length > 1
          ? <select aria-label={`Atributo para ${nome}`} value={atributo} onChange={e => definirAtributo(e.target.value)}>
              {opcoes.map(opcao => <option key={opcao}>{opcao}</option>)}
            </select>
          : <span>{atributo}</span>}
      </dd>
      <dd><TrilhaMaestria nome={nome} maestria={maestria}/></dd>
      <dd className={styles.periciaRolar}><BotaoDado atributo={atributo} nome={nome} pericia={nome} /></dd>
    </div>
  );
}
