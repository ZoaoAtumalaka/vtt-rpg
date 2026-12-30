"use client";

import { useState, createContext, useContext, type ReactNode, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Efeito, type Destaque } from "./efeito-dados";
import { materiais, type Material } from "./dados-geometria";
import { AmostraDado } from "./dado-d20";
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

const Jogador = createContext({ autor: "", conta: "" });

export function PreferenciasJogador({ autor, conta, children }: { autor: string; conta: string; children: ReactNode }) {
  return <Jogador.Provider value={{ autor, conta }}>{children}</Jogador.Provider>;
}

export function useFiltroRolagens() {
  const { autor, conta } = useContext(Jogador);
  const chaveFiltro = "vttetas:so-minhas:" + conta;
  const ocultar = useSyncExternalStore(observarTema, () => {
    try { return (preferenciasLocais.get(chaveFiltro) ?? localStorage.getItem(chaveFiltro)) === "true"; }
    catch { return preferenciasLocais.get(chaveFiltro) === "true"; }
  }, () => false);
  return { chaveFiltro, ocultar: !!autor && ocultar, autor };
}

const paleta = {dourado:"#ffc361",oceano:"#66aaff",ametista:"#cb86ff",esmeralda:"#46d49f",carmesim:"#ff6387"};
export function useEstiloDados() {
  const { conta } = useContext(Jogador);
  const cor = "vtt:cor-dados:" + conta;
  const efeitos = "vtt:efeito-dados:" + conta;
  const chaveMaterial = "vtt:material-dados:" + conta;
  const material = useSyncExternalStore(observarTema, () => {
    try {
      const id = preferenciasLocais.get(chaveMaterial) ?? localStorage.getItem(chaveMaterial);
      return id && Object.hasOwn(materiais,id) ? id as Material : "classico";
    } catch { return "classico" as const; }
  },()=>"classico" as const);
  const personalizada = useSyncExternalStore(observarTema, () => {
    try {
      const hex = preferenciasLocais.get(cor) ?? localStorage.getItem(cor);
      return hex && /^#[a-f0-9]{6}$/i.test(hex) ? hex : undefined;
    } catch { return undefined; }
  },()=>undefined);
  const tema = useSyncExternalStore(observarTema, () => {
    try {
      const valor = preferenciasLocais.get(cor) ?? localStorage.getItem(cor);
      return temas.find(t=>t.id===valor)?.id;
    } catch { return undefined; }
  },()=>undefined);
  const ativado = useSyncExternalStore(observarTema, () => {
    try { return (preferenciasLocais.get(efeitos) ?? localStorage.getItem(efeitos)) !== "false"; }
    catch { return true; }
  },()=>true);
  const acabamento = {material,cor:personalizada ?? (tema && material!=="classico" ? paleta[tema] : undefined)};
  return {cor,efeitos,tema,ativado,chaveMaterial,acabamento,personalizada};
}

export default function TemaFicha({ children, personagemId, sistema = "jujutsu" }: { children?: ReactNode; personagemId: string; sistema?: "jujutsu" | "yacidia" }) {
  const { chave, opcoes, tema, animacaoChave, animado } = usePreferenciasFicha(personagemId, sistema);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [dialogoAberto, abrirDialogo] = useState(false);
  const opcoesId = useId();
  const { chaveFiltro, ocultar } = useFiltroRolagens();
  const estilo = useEstiloDados();
  const temaDado = useTemaFicha(personagemId, sistema);
  const [previa, simular] = useState<(Destaque & {destino:Element|null})|null>(null);
  const chaveTextura = chave + ":textura-itens";
  const textura = useSyncExternalStore(observarTema, () => {
    try { return (preferenciasLocais.get(chaveTextura) ?? localStorage.getItem(chaveTextura)) !== "false"; }
    catch { return preferenciasLocais.get(chaveTextura) !== "false"; }
  }, () => true);
  const nomeAtual = opcoes.find(({ id }) => id === tema)?.nome;
  function salvar(chave: string, valor: string) {
    try { window.localStorage.setItem(chave, valor); preferenciasLocais.delete(chave); }
    catch { preferenciasLocais.set(chave, valor); }
    window.dispatchEvent(new Event(eventoTema));
  }
  return <div className="vtt-ficha-temas" data-animado={animado} data-textura-itens={textura}>
    <button className="vtt-ficha-temas-toggle" type="button" data-tema={tema} title="Configurações da ficha" aria-haspopup="dialog" aria-controls={opcoesId}
      aria-label="Configurações da ficha" onClick={()=>{abrirDialogo(true);dialogo.current?.showModal();}}>
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="3.3"/>
        {Array.from({length:8},(_,i)=><path key={i} transform={`rotate(${45*i} 12 12)`} d="M8.93 4.61 10 4.1 10.6 1.9H13.4L14 4.1 15.07 4.61"/>)}
      </svg>
    </button>
    <dialog onClose={()=>{abrirDialogo(false);simular(null);}} ref={dialogo} className="vtt-temas-dialogo" id={opcoesId} aria-labelledby={opcoesId+"-titulo"}>
      <header><h2 id={opcoesId+"-titulo"}>Configurações da ficha</h2><button type="button" aria-label="Fechar configurações" onClick={()=>dialogo.current?.close()}>×</button></header>
      <div className="vtt-config-acoes" onClick={e => {
        if ((e.target as HTMLElement).closest("a,button")) dialogo.current?.close();
      }}>{children}</div>
      <label className="vtt-tema-animacao">
        <span><strong>Mostrar só minhas rolagens</strong><small>Oculta os dados e o histórico dos outros nas suas fichas neste navegador. A mesa continua vendo suas rolagens.</small></span>
        <input type="checkbox" checked={ocultar} onChange={e=>salvar(chaveFiltro,String(e.target.checked))}/>
      </label>
      <label className="vtt-tema-animacao">
        <span><strong>Textura do inventário</strong><small>Desative para manter apenas as cores das categorias nesta ficha.</small></span>
        <input type="checkbox" checked={textura} onChange={e=>salvar(chaveTextura,String(e.target.checked))}/>
      </label>
      <fieldset className="vtt-estilo-dados">
        <legend>Personalizar dados</legend>
        <div className="vtt-materiais" role="group" aria-label="Material dos dados">
          {(Object.keys(materiais) as Material[]).map(id=><button key={id} type="button"
            aria-pressed={estilo.acabamento.material===id} onClick={()=>salvar(estilo.chaveMaterial,id)}>
            {dialogoAberto && <AmostraDado tema={estilo.tema ?? temaDado} material={id}
              cor={estilo.personalizada ?? (estilo.tema && id!=="classico" ? paleta[estilo.tema] : undefined)}/>}
            {materiais[id]}
          </button>)}
        </div>
        <strong className="vtt-cor-dados">Cor de base</strong>
        <button type="button" aria-pressed={!estilo.tema && !estilo.personalizada} onClick={()=>salvar(estilo.cor,"")}>{estilo.acabamento.material==="classico" ? "Seguir tema" : "Cor natural"}</button>
        {temas.map(t=><button key={t.id} type="button" aria-pressed={estilo.tema===t.id} onClick={()=>salvar(estilo.cor,t.id)}>
          <i style={{background:paleta[t.id]}}/>{t.nome}
        </button>)}
        <label className="vtt-cor-livre">
          <input type="color" value={estilo.personalizada ?? "#dc8239"} onChange={e=>salvar(estilo.cor,e.target.value)}/>
          {estilo.personalizada ?? "Personalizada"}
        </label>
        <label className="vtt-tema-animacao">
          <span><strong>Crítico e desastre</strong><small>Efeito em tela cheia nas rolagens visíveis.</small></span>
          <input type="checkbox" checked={estilo.ativado} onChange={e=>salvar(estilo.efeitos,String(e.target.checked))}/>
        </label>
        {(["Crítico","Desastre"] as const).map(tipo=><button type="button" key={tipo} onClick={()=>simular({tipo,nome:"Prévia",destino:dialogo.current})}>Ver {tipo.toLowerCase()}</button>)}
        {previa && <Efeito key={previa.tipo} evento={previa} limpar={simular} destino={previa.destino}/>}
      </fieldset>
      <h3>Temas · {nomeAtual}</h3>
      <div className="vtt-temas-grade" role="group" aria-label="Tema da ficha">
        {opcoes.map(({id,nome})=><button key={id} type="button" data-tema={id} data-tema-previa={id} aria-pressed={tema===id}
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
