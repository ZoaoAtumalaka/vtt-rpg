"use client";

import { useState } from "react";
import { BotaoDado } from "../../_compartilhado/mesa-testes";
import { atributosDaPericia } from "./testes";
import styles from "./yacidia.module.css";

export default function PericiaYacidia({ nome, maestria }: { nome: string; maestria: number }) {
  const opcoes = atributosDaPericia(nome);
  const [atributo, definirAtributo] = useState<string>(opcoes[0] ?? "");
  return (
    <div className={`vtt-ficha-item ${styles.pericia}`}>
      <dt>{nome}</dt>
      <dd>
        {opcoes.length > 1
          ? <select aria-label={`Atributo para ${nome}`} value={atributo} onChange={e => definirAtributo(e.target.value)}>
              {opcoes.map(opcao => <option key={opcao}>{opcao}</option>)}
            </select>
          : <span>{atributo}</span>}
        <strong>{maestria ? `1d${maestria}` : "—"}</strong>
        <BotaoDado atributo={atributo} nome={nome} pericia={nome} />
      </dd>
    </div>
  );
}
