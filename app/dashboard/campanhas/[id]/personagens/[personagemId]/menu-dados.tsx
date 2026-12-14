"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { projetarDado } from "./dados-geometria";
import { tiposDeDados, type FacesDado } from "./tipos-de-dados";

export const RolagemLivre = createContext<null | ((faces: FacesDado) => void)>(null);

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

export function MenuDados() {
  const rolar = useContext(RolagemLivre);
  const [aberto, abrir] = useState(false);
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
  return (
    <div ref={menu} className="vtt-menu-dados" onKeyDown={evento => {
      if (evento.key === "Escape" && aberto) {
        abrir(false);
        botao.current?.focus();
      }
    }}>
      <button ref={botao} type="button" className="vtt-rolagens-botao-historico" aria-expanded={aberto}
        aria-controls={painelId} onClick={() => abrir(!aberto)}>
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="m12 2 9 5v10l-9 5-9-5V7zM12 2 5.5 15h13L12 2m0 20-6.5-7M12 22l6.5-7" />
        </svg>
        Dados
      </button>
      {aberto && (
        <div id={painelId} className="vtt-menu-dados-opcoes" role="group" aria-label="Escolher dado">
          {tiposDeDados.map(faces => (
            <button key={faces} type="button" aria-label={`Rolar d${faces}`} onClick={() => rolar(faces)}>
              <ImagemDado faces={faces} />
              <span>d{faces}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
