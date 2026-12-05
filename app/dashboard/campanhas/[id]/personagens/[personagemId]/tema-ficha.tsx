"use client";

import { useSyncExternalStore } from "react";

const temas = [
  { id: "dourado", nome: "Dourado" },
  { id: "oceano", nome: "Azul oceano" },
  { id: "ametista", nome: "Ametista" },
  { id: "esmeralda", nome: "Esmeralda" },
  { id: "carmesim", nome: "Vermelho carmesim" },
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

export default function TemaFicha({ personagemId }: { personagemId: string }) {
  const chave = `vttetas:tema-ficha:${personagemId}`;
  const tema = useSyncExternalStore(observarTema, () => lerTema(chave), temaPadrao);

  function selecionar(novoTema: Tema) {
    try {
      window.localStorage.setItem(chave, novoTema);
      preferenciasLocais.delete(chave);
    } catch {
      preferenciasLocais.set(chave, novoTema);
    }

    window.dispatchEvent(new Event(eventoTema));
  }

  return (
    <div className="vtt-ficha-temas" role="group" aria-label="Tema da ficha">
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
  );
}