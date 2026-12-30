"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import css from "./tutorial.module.css";

const painel = [
  ["inicio", "Boas-vindas ao VTTetas!", "Este é o atalho para o início. Vamos passar pelos menus que você vai usar antes e durante a sessão."],
  ["campanhas", "Entre na sua primeira mesa", "Abra Minhas Campanhas e escolha Entrar com convite. Cole o código do mestre. Se já entrou, abra o cartão da campanha para acessar a mesa."],
  ["personagens", "Encontre sua ficha", "Crie seu primeiro personagem dentro da campanha, na aba de personagens. Depois, Meus Personagens leva direto às suas fichas. Na ficha, procure a engrenagem para editar ou mudar o tema."],
  ["sistemas", "Conheça os sistemas", "Aqui fica o catálogo dos sistemas de RPG disponíveis. Cada campanha usa o sistema escolhido pelo mestre."],
  ["perfil", "Sua conta", "Abra Meu perfil para consultar seus dados. Use Sair ao lado para encerrar a sessão em computadores compartilhados."],
  ["ajuda", "E na hora de jogar?", "Dentro da campanha, procure as abas de personagens, mundo, testes, combate e mesa virtual. O botão de ajuda lá mostra cada uma delas. Aqui, ele repete este tour."],
];
const mesa = [
  ["voltar", "Você está na campanha", "Volte por aqui para trocar de campanha. No painel, Meus Personagens dá acesso às suas fichas, Sistemas abre o catálogo e Meu perfil reúne seus dados."],
  ["personagens", "Abra sua ficha", "Aqui ficam os personagens. Se ainda não tiver um, procure Criar personagem na campanha. Na ficha, clique nas perícias para rolar testes e use a engrenagem para editar ou mudar o tema."],
  ["mundo", "Consulte o mundo", "Procure aqui as páginas que o mestre compartilhou sobre o cenário e a história."],
  ["historico", "Confira as rolagens", "Abra o histórico para consultar os resultados dos testes da sessão."],
  ["combate", "De quem é a vez?", "Em Combate, acompanhe a ordem de iniciativa e veja quem está agindo."],
  ["mesa", "Jogue no mapa", "Abra a Mesa virtual para ver a cena publicada pelo mestre. No Guia do jogador, escolha Praticar no mapa para treinar sem alterar a partida."],
  ["ajuda", "Reveja quando quiser", "Este botão repete o tour da campanha. No painel, o mesmo botão apresenta os menus do site."],
];

type Props = { usuario: string; feito: boolean; campanha?: boolean };

export default function Tutorial({ usuario, feito, campanha }: Props) {
  const [aberto, abrir] = useState(false);
  const [gravando, salvar] = useState(false);
  const [erro, avisar] = useState(false);
  const [indice, mudar] = useState(0);
  const dialogo = useRef<HTMLDialogElement>(null);
  const destaque = useRef<HTMLDivElement>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const passos = campanha ? mesa : painel;
  const [id, titulo, texto] = passos[indice];
  const chave = "vtt:tour-site:v1:" + usuario;

  useEffect(() => {
    if (feito) return;
    try { if (localStorage.getItem(chave)) return; } catch {}
    const frame = requestAnimationFrame(() => abrir(true));
    return () => cancelAnimationFrame(frame);
  }, [feito, chave]);

  useLayoutEffect(() => {
    if (!aberto) return;
    const d = dialogo.current!;
    const x = window.scrollX, y = window.scrollY;
    d.showModal();
    return () => {
      d.close();
      window.scrollTo({left:x, top:y, behavior:"instant"});
    };
  }, [aberto]);

  useLayoutEffect(() => {
    if (!aberto) return;
    const elemento = document.querySelector<HTMLElement>('[data-tour="' + id + '"]');
    const foco = destaque.current!, caixa = cartao.current!;
    elemento?.scrollIntoView({block:"nearest", inline:"nearest", behavior:"instant"});
    caixa.querySelector<HTMLButtonElement>("footer button:last-child")?.focus({preventScroll:true});
    caixa.scrollTop = 0;
    function posicionar() {
      const r = elemento?.getBoundingClientRect();
      const w = window.innerWidth, h = window.innerHeight;
      const visivel = r && r.width && r.bottom > 0 && r.top < h;
      foco.hidden = !visivel;
      if (r && visivel) {
        Object.assign(foco.style, {left:r.left-4+"px", top:r.top-4+"px", width:r.width+8+"px", height:r.height+8+"px"});
      }
      const acima = r && visivel && r.top > h-r.bottom;
      const espaco = r && visivel ? (acima ? r.top : h-r.bottom)-28 : h-24;
      caixa.style.maxHeight = Math.min(h-24, Math.max(160, espaco))+"px";
      const centro = r && visivel ? r.left+r.width/2 : w/2;
      const topo = r && visivel ? (acima ? r.top-16-caixa.offsetHeight : r.bottom+16) : (h-caixa.offsetHeight)/2;
      caixa.style.left = Math.max(12,Math.min(w-caixa.offsetWidth-12,centro-caixa.offsetWidth/2))+"px";
      caixa.style.top = Math.max(12,Math.min(h-caixa.offsetHeight-12,topo))+"px";
    }
    posicionar();
    const observer = new ResizeObserver(posicionar);
    observer.observe(caixa);
    if (elemento) observer.observe(elemento);
    window.addEventListener("resize", posicionar);
    window.addEventListener("scroll", posicionar, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", posicionar);
      window.removeEventListener("scroll", posicionar, true);
    };
  }, [aberto, id]);

  async function terminar() {
    if (gravando) return;
    if (feito) return abrir(false);
    salvar(true);
    try {
      let concluido = false;
      try { concluido = !!localStorage.getItem(chave); } catch {}
      if (!concluido) {
        const cliente = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
        const {data,error} = await cliente.auth.updateUser({data:{tour_site_v1:true}});
        if (error || data.user?.id !== usuario) throw new Error();
        try { localStorage.setItem(chave,"feito"); } catch {}
      }
      abrir(false);
    } catch { avisar(true); }
    finally { salvar(false); }
  }

  return <>
    <button type="button" className={css.ajuda} data-tour="ajuda" aria-label={campanha ? "Tour da campanha" : "Tour do site"}
      title={campanha ? "Tour da campanha" : "Tour do site"} onClick={() => {mudar(0); avisar(false); abrir(true);}}>?</button>
    {aberto && createPortal(
      <dialog ref={dialogo} className={css.tour} aria-labelledby="titulo-tour" onCancel={e => {e.preventDefault(); if (!gravando) abrir(false);}}>
        <div aria-hidden="true" ref={destaque} className={css.foco}/>
        <div ref={cartao} className={css.dialogo}>
          <header><small>{campanha ? "CAMPANHA" : "VTTETAS"} · {indice+1}/{passos.length}</small>
            <button disabled={gravando} onClick={terminar}>{feito ? "Fechar" : "Pular tour"}</button></header>
          <progress aria-label="Progresso" value={indice+1} max={passos.length}/>
          <section aria-live="polite"><h2 id="titulo-tour">{titulo}</h2><p>{texto}</p></section>
          {erro && <p role="alert">Não foi possível salvar. Tente de novo ou pressione Esc para sair por enquanto.</p>}
          <footer>
            {indice > 0 && <button disabled={gravando} onClick={() => mudar(indice-1)}>Voltar</button>}
            <button className={css.ouro} disabled={gravando} onClick={() => indice+1 === passos.length ? terminar() : mudar(indice+1)}>
              {gravando ? "Salvando…" : indice+1 === passos.length ? "Concluir" : "Avançar →"}
            </button>
          </footer>
        </div>
      </dialog>, document.body)}
  </>;
}
