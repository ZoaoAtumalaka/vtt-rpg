"use client";

import { useLayoutEffect, useRef, type PointerEvent } from "react";
import "./alca-item.css";

type Props = { nome: string; indice: number; total: number; mover: (de: number, para: number) => void };

function areaRolavel(card: HTMLElement) {
  for (let pai = card.parentElement; pai; pai = pai.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(pai).overflowY) && pai.scrollHeight > pai.clientHeight) return pai;
  }
  return document.documentElement;
}

export default function AlcaItem({ nome, indice, total, mover }: Props) {
  const cancelar = useRef<(() => void) | null>(null);
  const movimento = useRef(mover);
  useLayoutEffect(() => { movimento.current = mover; }, [mover]);
  useLayoutEffect(() => () => cancelar.current?.(), [indice, total]);
  if (total < 2) return null;

  function iniciar(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary || cancelar.current) return;
    const botao = e.currentTarget;
    const card = botao.closest<HTMLElement>("[data-card-item]");
    if (!card?.parentElement) return;
    const cards = Array.from(card.parentElement.querySelectorAll<HTMLElement>(":scope > [data-card-item]"));
    const de = cards.indexOf(card);
    if (de < 0 || cards.length !== total) return;
    const area = areaRolavel(card);
    const janela = area === document.documentElement;
    const limites = janela ? { top: 0, bottom: innerHeight } : area.getBoundingClientRect();
    const inicio = e.clientY;
    const scroll = area.scrollTop;
    const caixas = cards.map(c => c.getBoundingClientRect());
    const altura = caixas[de].height;
    const distancia = altura + caixas[1].top - caixas[0].bottom;
    let y = inicio, destino = de, quadro = 0;
    botao.setPointerCapture(e.pointerId);
    card.dataset.movendo = "true";

    // Durante o arraste só mudam as transformações. React recebe a ordem final uma vez.
    function desenhar() {
      quadro = 0;
      const delta = y - inicio + area.scrollTop - scroll;
      const topo = caixas[de].top + delta;
      const fundo = topo + altura;
      let para = de;
      while (para > 0 && topo < caixas[para-1].top + caixas[para-1].height / 2) para--;
      if (para === de) {
        while (para < cards.length-1 && fundo > caixas[para+1].top + caixas[para+1].height / 2) para++;
      }
      cards[de].style.transform = `translateY(${delta}px)`;
      if (para === destino) return;
      destino = para;
      cards.forEach((el,i) => {
        if (i === de) return;
        const dy = i >= destino && i < de ? distancia : i > de && i <= destino ? -distancia : 0;
        el.style.transform = dy ? `translateY(${dy}px)` : "";
      });
    }
    function atualizar() {
      const antes = area.scrollTop;
      if (y < limites.top + 40) area.scrollTop -= 10;
      else if (y > limites.bottom - 40) area.scrollTop += 10;
      desenhar();
      if (area.scrollTop !== antes) quadro = requestAnimationFrame(atualizar);
    }
    botao.onpointermove = evento => {
      if (evento.pointerId !== e.pointerId) return;
      y = evento.clientY;
      if (!quadro) quadro = requestAnimationFrame(atualizar);
    };
    function limpar() {
      cancelAnimationFrame(quadro);
      botao.onpointermove = botao.onpointerup = botao.onlostpointercapture = null;
      delete cards[de].dataset.movendo;
      cards.forEach(el => { el.style.transform = ""; });
      cancelar.current = null;
    }
    cancelar.current = limpar;
    botao.onlostpointercapture = limpar;
    botao.onpointerup = evento => {
      if (evento.pointerId !== e.pointerId) return;
      y = evento.clientY;
      cancelAnimationFrame(quadro);
      desenhar();
      limpar();
      if (destino !== de && cards.every(c => c.isConnected)) movimento.current(de, destino);
    };
  }

  return <button type="button" className="vtt-alca-item" title="Arraste ou use ↑ e ↓"
    aria-label={`Mover ${nome}, posição ${indice+1} de ${total}. Use as setas para cima e para baixo.`}
    onPointerDown={iniciar} onClick={e=>{e.preventDefault(); e.stopPropagation();}}
    onKeyDown={e=>{
      if (e.key === "Escape") cancelar.current?.();
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      const para = indice + (e.key === "ArrowUp" ? -1 : 1);
      if (!cancelar.current && para >= 0 && para < total) mover(indice, para);
    }}>
    <svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor" aria-hidden="true">
      {[4,11,18].map(y=><g key={y}><circle cx="5" cy={y} r="1.7"/><circle cx="11" cy={y} r="1.7"/></g>)}
    </svg>
  </button>;
}
