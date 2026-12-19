"use client";

import { useEffect, useRef, useState } from "react";
import { atributos, somarDados } from "./rolar-atributos";
import { aparenciasAtributo } from "./dados";
import styles from "./yacidia.module.css";

const faces = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
const rolar4d6 = () => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6));

type Props = {
  rolagens: (number[] | null)[];
  aoRolar: (indice: number, dados: number[]) => void;
  distribuicao: number[];
  aoDistribuir: (indice: number, valor: number) => void;
};

export default function EtapaAtributos({ rolagens, aoRolar, distribuicao, aoDistribuir }: Props) {
  const [animacao, definirAnimacao] = useState<{ indice: number; dados: number[] } | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quadros = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    if (quadros.current) clearInterval(quadros.current);
  }, []);

  function rolar(indice: number) {
    const dados = rolar4d6();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      aoRolar(indice, dados);
      return;
    }
    definirAnimacao({ indice, dados: rolar4d6() });
    quadros.current = setInterval(() => definirAnimacao({ indice, dados: rolar4d6() }), 90);
    temporizador.current = setTimeout(() => {
      if (quadros.current) clearInterval(quadros.current);
      aoRolar(indice, dados);
      definirAnimacao(null);
    }, 670);
  }

  const completos = rolagens.every(Boolean);
  return (
    <>
      <p>Faça cinco rolagens de 4d6. O menor dado de cada rolagem é descartado.</p>
      <div className={styles.gradeDados}>
        {atributos.map((atributo, indice) => {
          const dados = rolagens[indice];
          const resultado = dados ? somarDados(dados) : null;
          const animando = animacao?.indice === indice;
          const exibidos = animando ? animacao.dados : dados ?? [null, null, null, null];
          return (
            <article className={`vtt-ficha-atributo ${styles.rolagem}`} key={atributo} data-atributo={aparenciasAtributo[atributo]}>
              <h3 className="vtt-ficha-atributo-nome">{atributo}</h3>
              <div className={styles.dados} data-rolando={animando} aria-hidden="true">
                {exibidos.map((dado, posicao) => (
                  <span key={posicao} data-descartado={resultado?.descarte === posicao}>{dado ? faces[dado - 1] : "·"}</span>
                ))}
              </div>
              <p aria-live="polite" className={styles.soma}>
                {resultado ? <>{resultado.mantidos.join(" + ")} = <strong>{resultado.total}</strong><small>Descartado: {dados?.[resultado.descarte]}</small></> :
                  animando ? "Rolando…" : "Aguardando rolagem"}
              </p>
              <button type="button" className={styles.botaoRolar} disabled={!!dados || !!animacao} onClick={() => rolar(indice)}>
                Rodar<span className="sr-only"> {atributo}</span>
              </button>
            </article>
          );
        })}
      </div>

      {completos && (
        <fieldset className={styles.campos}>
          <legend>Distribua os resultados</legend>
          <p>Escolha um resultado por atributo. Se ele já estiver em outro atributo, os dois trocam de lugar.</p>
          <div className={styles.gradeNumeros}>
            {atributos.map((atributo, indice) => (
              <label key={atributo}>
                {atributo}
                <select value={distribuicao[indice]} onChange={evento => aoDistribuir(indice, Number(evento.target.value))}>
                  {rolagens.map((dados, posicao) => (
                    <option value={posicao} key={posicao}>{dados ? somarDados(dados).total : ""} · #{posicao + 1}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}
