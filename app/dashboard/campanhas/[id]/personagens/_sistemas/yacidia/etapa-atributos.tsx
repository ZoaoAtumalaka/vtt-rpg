"use client";

import { useEffect, useRef, useState } from "react";
import { atributos, somarDados } from "./rolar-atributos";
import { rolarAtributoInicialYacidia } from "./actions";
import { aparenciasAtributo } from "./dados";
import styles from "./yacidia.module.css";

const animar2d4 = () => Array.from({ length: 2 }, () => 1 + Math.floor(Math.random() * 4));

type Props = {
  campanhaId: string;
  rolagens: (number[] | null)[];
  aoRolar: (indice: number, dados: number[], comprovante: string) => void;
  distribuicao: number[];
  aoDistribuir: (indice: number, valor: number) => void;
};

export default function EtapaAtributos({ campanhaId, rolagens, aoRolar, distribuicao, aoDistribuir }: Props) {
  const [animacao, definirAnimacao] = useState<{ indice: number; dados: number[] } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const bloqueio = useRef(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quadros = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current);
    if (quadros.current) clearInterval(quadros.current);
  }, []);

  async function rolar(indice: number) {
    if (bloqueio.current || rolagens[indice]) return;
    bloqueio.current = true; setOcupado(true); setErro("");
    try {
      const resposta = await rolarAtributoInicialYacidia(campanhaId, indice);
      if ("erro" in resposta || !resposta.comprovante || !resposta.dados) { setErro(resposta.erro || "Rolagem indisponível."); bloqueio.current = false; setOcupado(false); return; }
      const concluir = () => {
        if (quadros.current) clearInterval(quadros.current);
        aoRolar(indice, resposta.dados, resposta.comprovante);
        definirAnimacao(null); bloqueio.current = false; setOcupado(false);
      };
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { concluir(); return; }
      definirAnimacao({ indice, dados: animar2d4() });
      quadros.current = setInterval(() => definirAnimacao({ indice, dados: animar2d4() }), 90);
      temporizador.current = setTimeout(concluir, 670);
    } catch { setErro("Não foi possível rolar. Tente novamente."); bloqueio.current=false; setOcupado(false); }
  }

  const completos = rolagens.every(Boolean);
  return (
    <>
      <p>Faça cinco rolagens de 2d4. Mantenha o maior dado; números iguais dão um atributo negativo, exceto dois 1, que dão 0.</p>
      <div className={styles.gradeDados}>
        {atributos.map((atributo, indice) => {
          const dados = rolagens[indice];
          const resultado = dados ? somarDados(dados) : null;
          const animando = animacao?.indice === indice;
          const exibidos = animando ? animacao.dados : dados ?? [null, null];
          return (
            <article className={`vtt-ficha-atributo ${styles.rolagem}`} key={atributo} data-atributo={aparenciasAtributo[atributo]}>
              <h3 className="vtt-ficha-atributo-nome">{atributo}</h3>
              <div className={styles.dados} data-rolando={animando} aria-hidden="true">
                {exibidos.map((dado, posicao) => (
                  <span key={posicao} data-descartado={resultado?.descarte === posicao}>{dado ?? "?"}</span>
                ))}
              </div>
              <p aria-live="polite" className={styles.soma}>
                {resultado ? <><strong>{resultado.total > 0 ? "+" : ""}{resultado.total}</strong><small>{resultado.empate ? (resultado.total === 0 ? "Duplo 1" : "Empate · penalidade") : "Descartado: " + dados?.[resultado.descarte]}</small></> :
                  animando ? "Rolando…" : "Aguardando rolagem"}
              </p>
              <button type="button" className={styles.botaoRolar} disabled={!!dados || ocupado} onClick={() => rolar(indice)}>
                Rodar<span className="sr-only"> {atributo}</span>
              </button>
            </article>
          );
        })}
      </div>

      {erro && <p role="alert" className={styles.erro}>{erro}</p>}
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
