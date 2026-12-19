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
const temasYacidia = [
  { id: "dourado", nome: "Dourado" },
  { id: "amazonia", nome: "Amazônia" },
  { id: "yacidia", nome: "Yacidia" },
  { id: "brasa", nome: "Brasa" },
] as const;

const eventoTema = "vttetas:tema-ficha";
const preferenciasLocais = new Map<string, string>();

function temaPadrao(): Tema {
  return "dourado";
}

function lerTema<Id extends string>(chave: string, opcoes: readonly { id: Id }[]): Id | "dourado" {
  try {
    const salvo = preferenciasLocais.get(chave) ?? window.localStorage.getItem(chave);
    return opcoes.find(({ id }) => id === salvo)?.id ?? "dourado";
  } catch {
    return "dourado";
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

export function useTemaFicha(personagemId?: string, sistema: "jujutsu" | "yacidia" = "jujutsu") {
  const chave = sistema === "yacidia" ? `vttetas:tema-ficha:yacidia:${personagemId}` : `vttetas:tema-ficha:${personagemId}`;
  return useSyncExternalStore(observarTema, () => personagemId
    ? sistema === "yacidia" ? lerTema(chave, temasYacidia) : lerTema(chave, temas)
    : "oceano", temaPadrao);
}

export default function TemaFicha({ personagemId, sistema = "jujutsu" }: { personagemId: string; sistema?: "jujutsu" | "yacidia" }) {
  const chave = sistema === "yacidia" ? `vttetas:tema-ficha:yacidia:${personagemId}` : `vttetas:tema-ficha:${personagemId}`;
  const opcoes: readonly { id: string; nome: string }[] = sistema === "yacidia" ? temasYacidia : temas;
  const tema = useSyncExternalStore(observarTema, () => lerTema(chave, opcoes), temaPadrao);

  const [aberto, setAberto] = useState(false);
  const opcoesId = useId();
  const botaoTema = useRef<HTMLButtonElement>(null);
  const nomeAtual = opcoes.find(({ id }) => id === tema)?.nome;

  function recolher() {
    setAberto(false);
    botaoTema.current?.focus();
  }

  function selecionar(novoTema: string) {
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
          {opcoes.map(({ id, nome }) => (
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
