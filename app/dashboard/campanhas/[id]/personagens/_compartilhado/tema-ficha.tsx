"use client";

import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { conectarVideoFundo } from "./fundo-video";

import "./personalizacao-ficha.css";

const temas = [
  { id: "dourado", nome: "Dourado" },
  { id: "oceano", nome: "Safira" },
  { id: "ametista", nome: "Ametista" },
  { id: "esmeralda", nome: "Esmeralda" },
  { id: "carmesim", nome: "Ruby" },
] as const;

type Tema = (typeof temas)[number]["id"];
type Fundo = Tema | "yacidia-brasa" | "amazonia" | "yacidia" | "brasa";

function fundoDoTema(tema: string, sistema: "jujutsu" | "yacidia"): Fundo {
  if (sistema === "yacidia") {
    if (tema === "amazonia" || tema === "yacidia" || tema === "brasa") return tema;
    return "yacidia-brasa";
  }
  return temas.find(t => t.id === tema)?.id ?? "dourado";
}

const pastaFundos = "/imgs/fundos-ficha";
const consultaMovimento = "(prefers-reduced-motion: reduce)";
function observarMovimento(atualizar: () => void) {
  const consulta = window.matchMedia(consultaMovimento);
  consulta.addEventListener("change", atualizar);
  return () => consulta.removeEventListener("change", atualizar);
}
function lerMovimento() { return window.matchMedia(consultaMovimento).matches; }
function semMovimentoNoServidor() { return true; }

// O vídeo é um descendente real da ficha; Activity também o oculta na navegação.
function FundoAnimado({ fundo, ativo }: { fundo: Fundo; ativo: boolean }) {
  const reduzir = useSyncExternalStore(observarMovimento, lerMovimento, semMovimentoNoServidor);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!ativo || reduzir || !ref.current) return;
    return conectarVideoFundo(ref.current, pastaFundos + "/" + fundo + ".mp4", document);
  }, [ativo, reduzir, fundo]);
  if (!ativo || reduzir) return null;
  return <video key={fundo} ref={ref}
    poster={pastaFundos + "/" + fundo + ".webp"} loop muted playsInline preload="metadata"
    disablePictureInPicture disableRemotePlayback tabIndex={-1} />;
}
const temasYacidia = [
  { id: "dourado", nome: "Brasa" },
  { id: "amazonia", nome: "Amazônia" },
  { id: "yacidia", nome: "Yacidia" },
  { id: "brasa", nome: "Praia" },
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

function usePreferenciasFicha(personagemId: string, sistema: "jujutsu" | "yacidia") {
  const chave = sistema === "yacidia" ? `vttetas:tema-ficha:yacidia:${personagemId}` : `vttetas:tema-ficha:${personagemId}`;
  const opcoes: readonly { id: string; nome: string }[] = sistema === "yacidia" ? temasYacidia : temas;
  const tema = useSyncExternalStore(observarTema, () => lerTema(chave, opcoes), temaPadrao);
  const animacaoChave = chave + ":animado";
  const animado = useSyncExternalStore(observarTema, () => {
    try { return (preferenciasLocais.get(animacaoChave) ?? window.localStorage.getItem(animacaoChave)) === "true"; }
    catch { return preferenciasLocais.get(animacaoChave) === "true"; }
  }, () => false);
  return { chave, opcoes, tema, animacaoChave, animado };
}

// Renderizado como filho direto de main.vtt-ficha, nunca no body.
// O Next pode preservar fichas antigas ocultas. A camada fica oculta com elas.
export function FundoFicha({ personagemId, sistema = "jujutsu" }: { personagemId: string; sistema?: "jujutsu" | "yacidia" }) {
  const { tema, animado } = usePreferenciasFicha(personagemId, sistema);
  const fundo = fundoDoTema(tema, sistema);
  return <div className="vtt-fundo-ficha" data-fundo={fundo} aria-hidden="true">
    <FundoAnimado fundo={fundo} ativo={animado}/>
  </div>;
}

export default function TemaFicha({ personagemId, sistema = "jujutsu" }: { personagemId: string; sistema?: "jujutsu" | "yacidia" }) {
  const { chave, opcoes, tema, animacaoChave, animado } = usePreferenciasFicha(personagemId, sistema);
  const dialogo = useRef<HTMLDialogElement>(null);
  const opcoesId = useId();
  const nomeAtual = opcoes.find(({ id }) => id === tema)?.nome;
  function salvar(chave: string, valor: string) {
    try { window.localStorage.setItem(chave, valor); preferenciasLocais.delete(chave); }
    catch { preferenciasLocais.set(chave, valor); }
    window.dispatchEvent(new Event(eventoTema));
  }
  return <div className="vtt-ficha-temas" data-animado={animado}>
    <button className="vtt-ficha-temas-toggle" type="button" data-tema={tema} aria-pressed="true" aria-haspopup="dialog" aria-controls={opcoesId}
      aria-label={`Temas da ficha: ${nomeAtual}`} onClick={()=>dialogo.current?.showModal()}>
      <span aria-hidden="true"/> Temas
    </button>
    <dialog ref={dialogo} className="vtt-temas-dialogo" id={opcoesId} aria-labelledby={opcoesId+"-titulo"}>
      <header><h2 id={opcoesId+"-titulo"}>Personalizar ficha</h2><button type="button" aria-label="Fechar temas" onClick={()=>dialogo.current?.close()}>×</button></header>
      <div className="vtt-temas-grade" role="group" aria-label="Tema da ficha">
        {opcoes.map(({id,nome})=><button key={id} type="button" data-tema-previa={id} aria-pressed={tema===id}
          className="vtt-tema-cartao" onClick={()=>salvar(chave,id)}>
          <div className="vtt-tema-previa" aria-hidden="true" style={{backgroundImage: `url(${pastaFundos}/${fundoDoTema(id, sistema)}.webp)`}}/>
          <strong>{nome}</strong><small>{tema===id?"Selecionado":"Selecionar"}</small>
        </button>)}
      </div>
      <label className="vtt-tema-animacao"><span><strong>Fundo animado</strong><small>Texturas fluidas em movimento contínuo.</small></span>
        <input type="checkbox" checked={animado} onChange={e=>salvar(animacaoChave,String(e.target.checked))}/>
      </label>
      <footer><button type="button" onClick={()=>dialogo.current?.close()}>Concluir</button></footer>
    </dialog>
  </div>;
}
