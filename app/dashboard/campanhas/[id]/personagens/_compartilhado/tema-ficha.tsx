"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";

const temas = [
  { id: "dourado", nome: "Dourado" },
  { id: "oceano", nome: "Safira" },
  { id: "ametista", nome: "Ametista" },
  { id: "esmeralda", nome: "Esmeralda" },
  { id: "carmesim", nome: "Ruby" },
] as const;

type Tema = (typeof temas)[number]["id"];

const eventoTema = "vttetas:tema-ficha";
const preferenciasLocais = new Map<string, Tema>();

function temaPadrao(): Tema {
  return "dourado";
}

function lerTema(chave: string): Tema {
  const temporario = preferenciasLocais.get(chave);
  if (temporario) return temporario;

  try {
    const salvo = window.localStorage.getItem(chave);
    return temas.find(({ id }) => id === salvo)?.id ?? temaPadrao();
  } catch {
    return temaPadrao();
  }
}

function observarTema(atualizar: () => void) {
  window.addEventListener("storage", atualizar);
  window.addEventListener(eventoTema, atualizar);
  return () => {
    window.removeEventListener("storage", atualizar);
    window.removeEventListener(eventoTema, atualizar);
  };
}

export function useTemaFicha(personagemId?: string): Tema {
  const chave = `vttetas:tema-ficha:${personagemId}`;
  return useSyncExternalStore(observarTema, () => personagemId ? lerTema(chave) : "oceano", temaPadrao);
}

export default function TemaFicha({ personagemId }: { personagemId: string }) {
  const chave = `vttetas:tema-ficha:${personagemId}`;
  const tema = useTemaFicha(personagemId);

  const [aberto, setAberto] = useState(false);
  const opcoesId = useId();
  const botaoTema = useRef<HTMLButtonElement>(null);
  const nomeAtual = temas.find(({ id }) => id === tema)?.nome;

  function recolher() {
    setAberto(false);
    botaoTema.current?.focus();
  }

  function selecionar(novoTema: Tema) {
    try {
      window.localStorage.setItem(chave, novoTema);
      preferenciasLocais.delete(chave);
    } catch {
      preferenciasLocais.set(chave, novoTema);
    }

    window.dispatchEvent(new Event(eventoTema));
    recolher();
  }

  return (
    <div
      className="vtt-ficha-temas"
      data-aberto={aberto}
      onKeyDown={(event) => {
        if (event.key === "Escape" && aberto) recolher();
      }}
    >
      <button
        className="vtt-ficha-temas-toggle"
        type="button"
        ref={botaoTema}
        data-tema={tema}
        aria-expanded={aberto}
        aria-controls={opcoesId}
        aria-label={`Tema da ficha: ${nomeAtual}`}
        onClick={() => setAberto(!aberto)}
      >
        <span aria-hidden="true" />
        Tema
      </button>
      <div className="vtt-ficha-temas-trilho" id={opcoesId} inert={!aberto}>
        <div className="vtt-ficha-temas-opcoes" role="group" aria-label="Cores da ficha">
          {temas.map(({ id, nome }) => (
            <button
              key={id}
              type="button"
              data-tema={id}
              aria-pressed={tema === id}
              onClick={() => selecionar(id)}
            >
              <span aria-hidden="true" />
              {nome}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
