"use client";

import { useEstiloDados } from "../../_compartilhado/tema-ficha";
import { useEffect, useRef, useState } from "react";
import { desenharDadoLivre } from "../../_compartilhado/dados-geometria";
import { tocarSomRolagem } from "../../_compartilhado/som-rolagens";
import styles from "./yacidia.module.css";

type Dado = { faces: number; valor: number };
export const duracaoVida = 2350;

function DadoVisual({ dado, animar, indice }: { dado: Dado; animar: boolean; indice: number }) {
  const {acabamento:{cor,material}} = useEstiloDados();
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const el=tela.current, ctx=el?.getContext("2d");
    if (!el || !ctx || ![4,6,8,10,12].includes(dado.faces)) return;
    const reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inicio = performance.now();
    let frame=0;
    const faces = dado.faces as 4|6|8|10|12;
    const direcao = indice%2 ? 1 : -1;
    const desenhar = (agora:number) => {
      const t = animar && !reduzido ? Math.min(1,(agora-inicio)/(duracaoVida-100)) : 1;
      const resto = (1-t)**2;
      const salto = Math.abs(Math.sin(t*Math.PI*5))*resto;
      const lado = direcao*resto*36;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,el.width,el.height);
      ctx.translate(110+lado,154);
      ctx.save();ctx.scale(1,.32);
      const sombra=ctx.createRadialGradient(0,0,0,0,0,69);
      sombra.addColorStop(0,"#000a");sombra.addColorStop(1,"#0000");
      ctx.fillStyle=sombra;ctx.fillRect(-70,-70,140,140);ctx.restore();
      ctx.translate(0,-57-salto*57);ctx.rotate(direcao*resto*10);
      desenharDadoLivre(ctx,faces,dado.valor,65+salto*4,resto*28,direcao,43,{material,cor});
      if(t<1) frame=requestAnimationFrame(desenhar);
    };
    frame=requestAnimationFrame(desenhar);
    return ()=>cancelAnimationFrame(frame);
  },[dado.faces,dado.valor,animar,indice,material,cor]);
  return <canvas ref={tela} width={220} height={190} aria-hidden="true"/>;
}

export default function AnimacaoVida({ dados, animar = false, aoTerminar }: { dados: Dado[]; animar?: boolean; aoTerminar?: () => void }) {
  const [terminou,definirTerminou] = useState(!animar);
  const callback = useRef(aoTerminar);
  useEffect(()=>{callback.current=aoTerminar;},[aoTerminar]);
  useEffect(()=>{
    if(!animar)return;
    const reduzido=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duracao=reduzido?100:duracaoVida;
    const pararSom=reduzido?undefined:tocarSomRolagem(performance.now(),duracao);
    const timer=window.setTimeout(()=>{definirTerminou(true);callback.current?.();},duracao);
    return ()=>{window.clearTimeout(timer);pararSom?.();};
  },[animar]);
  return <div className={styles.lancamentoDados} data-animando={!terminou} aria-label={terminou ? "Resultado dos dados de Vida" : "Dados de Vida em movimento"}>
    {dados.map((d,i)=><div className={styles.dadoCena} key={i}>
      <DadoVisual dado={d} animar={animar} indice={i}/>
      <span>d{d.faces}{terminou && <> · <strong>{d.valor}</strong></>}</span>
    </div>)}
  </div>;
}
