"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { projetarDado } from "./dados-geometria";
import { limiteDadosPorRolagem, tiposDeDados, type DanoArma, type FacesDado } from "./tipos-de-dados";

export const RolagemLivre = createContext<null | ((selecao: FacesDado[], ataque?: DanoArma) => Promise<boolean>)>(null);

function ImagemDado({ faces }: { faces: FacesDado }) {
  const percentual = faces === 100;
  const plano = projetarDado(percentual ? 10 : faces, 1, .23, 1);
  const centros = percentual ? [12,28] : [20];
  const escala = percentual ? 9 : 15;
  return (
    <svg viewBox="0 0 40 40" width="37" height="37" aria-hidden="true">
      {centros.map(centro => (
        <g key={centro} transform={`translate(${centro} 20) scale(${escala})`}>
          {plano.map(({ valor, plano: pontos, luz }) => (
            <polygon
              key={valor}
              points={pontos.map(p => p.join(",")).join(" ")}
              fill="currentColor"
              fillOpacity={.24+.58*luz}
              stroke="currentColor"
              strokeWidth={.06}
              strokeLinejoin="round"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function MenuDados({ flutuante = false, embutido = false }: { embutido?: boolean; flutuante?: boolean }) {
  const rolar = useContext(RolagemLivre);
  const [aberto, abrir] = useState(false);
  const [selecao, selecionar] = useState<FacesDado[]>([]);
  const [enviando, enviar] = useState(false);
  const painelId = useId();
  const menu = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (evento: PointerEvent) => {
      if (evento.target instanceof Node && !menu.current?.contains(evento.target)) abrir(false);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [aberto]);

  if (!rolar) return null;
  async function lancar() {
    if (!rolar || !selecao.length || enviando) return;
    enviar(true);
    abrir(false);
    botao.current?.focus({ preventScroll: true });
    try {
      if (await rolar(selecao)) selecionar([]);
    } finally {
      enviar(false);
    }
  }

  return (
    <div ref={menu} className={flutuante ? "vtt-dados-flutuante" : "vtt-menu-dados"} onKeyDown={evento => {
      if (evento.key === "Escape" && aberto) {
        abrir(false);
        botao.current?.focus();
      }
    }}>
      {!embutido && <button ref={botao} type="button" className={flutuante ? "vtt-dados-abrir" : "vtt-rolagens-botao-historico"}
        aria-label={flutuante ? "Dados livres" : "Dados"} aria-expanded={aberto}
        aria-controls={painelId} onClick={() => abrir(!aberto)} disabled={enviando}>
        <ImagemDado faces={20} />
        {!flutuante && "Dados"}
      </button>}
      {(aberto || embutido) && (
        <div id={painelId} className="vtt-dados-seletor" role="group" aria-label="Escolher dados">
          {tiposDeDados.map(faces => {
            const quantidade = selecao.filter(dado => dado === faces).length;
            return (
              <div key={faces} className="vtt-dados-tipo" style={{ gridArea: `d${faces}` }}>
                <button type="button" className="vtt-dados-adicionar" aria-label={`Adicionar d${faces}`}
                  disabled={enviando || selecao.length >= limiteDadosPorRolagem}
                  onClick={() => selecionar(atuais => atuais.length < limiteDadosPorRolagem ? [...atuais, faces] : atuais)}>
                  <ImagemDado faces={faces} />
                  <span>d{faces} <b>×{quantidade}</b></span>
                </button>
                {quantidade > 0 && <button disabled={enviando} className="vtt-dados-remover" type="button" aria-label={`Remover um d${faces}`}
                  onClick={() => selecionar(atuais => {
                    const posicao = atuais.lastIndexOf(faces);
                    return atuais.filter((_, indice) => indice !== posicao);
                  })}>−</button>}
              </div>
            );
          })}
          <button type="button" className="vtt-dados-rolar" disabled={enviando || !selecao.length} onClick={() => void lancar()}>Rolar</button>
          <span className="vtt-dados-contagem" aria-live="polite">{selecao.length} / {limiteDadosPorRolagem}</span>
        </div>
      )}
    </div>
  );
}
