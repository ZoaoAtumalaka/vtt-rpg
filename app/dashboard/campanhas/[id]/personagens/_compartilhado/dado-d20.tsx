"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

import { acabamento, desenharDadoLivre, type Acabamento } from "./dados-geometria";
import type { FacesDado } from "./tipos-de-dados";
import { tocarSomRolagem } from "./som-rolagens";

export const duracaoLancamentoMs = 2350;
const matizes = { dourado: 40, oceano: 215, ametista: 275, esmeralda: 151, carmesim: 345, amazonia: 112, yacidia: 43, brasa: 224 };
type TemaDado = keyof typeof matizes;

type Ponto = [number, number, number];
const volta = Math.PI * 2;
const vertices: Ponto[] = [
  [0, 1, 0],
  [0, -1, 0],
];
const faces: Ponto[] = [];
for (let i = 0; i < 5; i++) {
  for (const lado of [0, 1]) {
    const a = ((i + lado / 2) * volta) / 5;
    vertices.push([
      (2 * Math.sin(a)) / Math.sqrt(5),
      (1 - 2 * lado) / Math.sqrt(5),
      (2 * Math.cos(a)) / Math.sqrt(5),
    ]);
  }
  const a = 2 + i * 2,
    b = 2 + ((i + 1) % 5) * 2;
  faces.push([0, a, b], [a, a + 1, b], [a + 1, b + 1, b], [1, b + 1, a + 1]);
}

// A normal da primeira face termina apontada para a câmera.
const inclinacao = Math.atan2(Math.sqrt(5) + 2, 4 * Math.cos(Math.PI / 5));
function girar([x, y, z]: Ponto, horizontal: number, vertical: number): Ponto {
  const fundo = z * Math.cos(horizontal) - x * Math.sin(horizontal);
  return [
    x * Math.cos(horizontal) + z * Math.sin(horizontal),
    y * Math.cos(vertical) - fundo * Math.sin(vertical),
    y * Math.sin(vertical) + fundo * Math.cos(vertical),
  ];
}


// Ordena os três vértices de cada face no sentido horário para projetar os algarismos.
for (const face of faces) {
  const [a, b, c] = face.map((i) => vertices[i]);
  const det =
    a[0] * (b[1] * c[2] - b[2] * c[1]) +
    a[1] * (b[2] * c[0] - b[0] * c[2]) +
    a[2] * (b[0] * c[1] - b[1] * c[0]);
  if (det > 0) [face[1], face[2]] = [face[2], face[1]];
}

// Faces opostas somam 21. A numeração é definida antes do primeiro quadro.
function numerar(valor: number) {
  const numeros = Array<number>(20).fill(0);
  const centrais = faces.map((f) => [0, 1, 2].map((e) => f.reduce((s, i) => s + vertices[i][e], 0)));
  let n = valor;
  for (let i = 0; i < 20; i++) {
    if (numeros[i]) continue;
    const oposta = centrais.findIndex((p) => p.every((v, j) => Math.abs(v + centrais[i][j]) < 1e-6));
    numeros[i] = n;
    numeros[oposta] = 21 - n;
    if (numeros.every(Boolean)) break;
    do {
      n = ((n + 6) % 20) + 1;
    } while (numeros.includes(n));
  }
  return numeros;
}

function desenhar(
  ctx: CanvasRenderingContext2D,
  numeros: number[],
  raio: number,
  angulo: number,
  direcao: number,
  matiz: number,
  estilo: Acabamento,
) {
  const pontos = vertices.map((p) => {
    const [x, y, z] = girar(p, -Math.PI / 5 + angulo * direcao, inclinacao + angulo * 0.43);
    const escala = (raio * 3.9) / (4 - z);
    return [x * escala, -y * escala, z];
  });
  faces.forEach((face, i) => {
    const [a, b, c] = face.map((v) => pontos[v]);
    const dx = c[0] - b[0],
      dy = c[1] - b[1];
    const ux = (b[0] + c[0]) / 2 - a[0],
      uy = (b[1] + c[1]) / 2 - a[1];
    if (dx * uy - dy * ux >= 0) return;
    const x = (a[0] + b[0] + c[0]) / 3,
      y = (a[1] + b[1] + c[1]) / 3;
    const luz = ctx.createLinearGradient(x - raio * 0.34, y - raio * 0.46, x + raio * 0.3, y + raio * 0.42);
    const l = 52 - (16 * y) / raio - (10 * x) / raio + 6 * (a[2] + b[2] + c[2]);
    luz.addColorStop(0, `hsl(${matiz} 88% ${Math.min(89, l + 18)}%)`);
    luz.addColorStop(1, `hsl(${matiz - 8} 72% ${l - 7}%)`);
    ctx.save();
    const poligono = new Path2D();
    poligono.moveTo(a[0], a[1]);
    poligono.lineTo(b[0], b[1]);
    poligono.lineTo(c[0], c[1]);
    poligono.closePath();
    const tinta=acabamento(ctx,poligono,luz,matiz,estilo,x,y,raio,Math.atan2(dy,dx),l/90,i);
    ctx.lineJoin = "round";
    ctx.strokeStyle = tinta.borda;
    ctx.lineWidth = 1.3;
    ctx.stroke(poligono);
    ctx.clip(poligono);
    ctx.transform(-dx / 100, -dy / 100, ux / 86.6, uy / 86.6, x, y);
    ctx.fillStyle = tinta.numero;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 35px Arial";
    if(tinta.contorno) {
      ctx.strokeStyle="#180e12"; ctx.lineWidth=4;
      ctx.strokeText(String(numeros[i]),0,4);
    }
    ctx.fillText(String(numeros[i]), 0, 4);
    if ([6, 9].includes(numeros[i])) ctx.fillRect(-8, 19, 16, 2);
    ctx.restore();
  });
}

// Gravidade constante entre impactos. A restituição reduz o impulso a cada salto.
function altura(t: number) {
  const g = 26;
  let h = 3.8,
    v = 1.6;
  for (let i = 0; i < 6; i++) {
    const impacto = Math.sqrt(v * v + 2 * g * h);
    const tempo = (v + impacto) / g;
    if (t <= tempo) return h + v * t - (g * t * t) / 2;
    t -= tempo;
    h = 0;
    v = impacto * 0.53;
  }
  return 0;
}

export default function DadoD20({
  chave,
  valor,
  faces = 20,
  emLote = false,
  comSom = true,
  tema, estilo,
  posicao,
  bandeja,
  inicioMs,
  parar,
  children,
  terminar,
  rever,
}: {
  chave: string;
  valor: number;
  faces?: FacesDado;
  emLote?: boolean;
  comSom?: boolean;
  tema: TemaDado; estilo: Acabamento;
  posicao: number;
  bandeja?: RefObject<HTMLDivElement | null>;
  inicioMs: number;
  parar: (chave: string) => void;
  children: ReactNode;
  terminar: (chave: string) => void;
  rever: boolean;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const camada = useRef<HTMLDivElement>(null);
  const soma = useRef<HTMLDivElement>(null);
  const visual = useRef(estilo);
  const matiz = useRef(matizes[tema]);
  useEffect(() => {
    visual.current = estilo;
    matiz.current = matizes[tema];
  }, [tema, estilo]);

  useEffect(() => {
    const el = tela.current,
      painel = camada.current;
    if (!el || !painel) return;
    const ctx = el.getContext("2d");
    const reduzido = !rever && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const numeros = faces === 20 ? numerar(valor) : [];
    const esquerda = posicao % 2 === 0;
    const sentido = esquerda ? -1 : 1;
    const linha = Math.floor(posicao / 2);
    const duracao = duracaoLancamentoMs / 1000;
    const revelarEm = reduzido ? .65 : duracao;
    let inicio: number | undefined;
    let pararSom: (() => void) | undefined;
    let quadro = 0;
    let parou = false;
    function animar(agora: number) {
      if (!el || !painel) return;
      if (inicio === undefined) {
        // Uma aba pode receber o evento antes de conseguir pintar o primeiro quadro.
        inicio = reduzido ? agora : Math.max(inicioMs, agora - 250);
        if (comSom) pararSom = tocarSomRolagem(inicio, revelarEm * 1000);
      }
      const tempo = Math.max(0, (agora - inicio) / 1000);
      const t = Math.min(tempo / revelarEm, 1);
      const area = bandeja?.current?.getBoundingClientRect();
      const limites = area && area.width > 0 && area.height > 0 && area.top >= 0 && area.bottom <= innerHeight
        && area.left >= 0 && area.right <= innerWidth ? area : undefined;
      const w = limites?.width ?? innerWidth;
      const h = limites?.height ?? innerHeight;
      if (limites) {
        painel.style.inset = `${limites.top}px auto auto ${limites.left}px`;
        painel.style.width = w + "px";
        painel.style.height = h + "px";
        painel.classList.add("vtt-rolagens-na-bandeja");
      } else if (painel.classList.contains("vtt-rolagens-na-bandeja")) {
        // A bandeja some ao trocar de aba ou pode sair da tela com a rolagem da página.
        painel.style.inset = "0";
        painel.style.removeProperty("width");
        painel.style.removeProperty("height");
        painel.classList.remove("vtt-rolagens-na-bandeja");
      }
      const r = Math.max(12, Math.min(limites ? 34 : 74, w * (emLote ? .095 : .12), h * .092));
      const dpr = Math.min(devicePixelRatio, 2);
      const tamanho = Math.ceil(3.8 * r * dpr);
      if (el.width !== tamanho) el.width = el.height = tamanho;
      el.style.width = el.style.height = tamanho / dpr + "px";
      const sal = reduzido || t === 1 ? 0 : altura(t * duracao);
      const avanco = 1 - (1 - t) ** 2;
      // Rebote lateral contra a borda da mesa, seguido de atrito.
      const percurso = -r + (w * 1.34 + 0.1 * r) * avanco;
      const limite = w - r * 1.11;
      const centro = percurso < limite ? percurso : limite - (percurso - limite) * 0.72;
      const trajeto = sentido > 0 ? centro : w - centro;
      const desaceleracao = Math.max(0, (avanco - .78) / .22);
      const estabilizar = desaceleracao ** 2 * (3 - 2 * desaceleracao);
      const destinoX = w * (posicao === 4 ? .5 : esquerda ? .23 : .77);
      const x = reduzido ? destinoX : trajeto + (destinoX - trajeto) * estabilizar;
      const alturaFinal = posicao === 4 ? .43 : limites ? .18 + linha * .47 : .23 + linha * .42;
      const y = h * (alturaFinal + (reduzido ? 0 : .13 * (1 - avanco)));
      const z = sal * r * 0.37;
      el.style.transform =
        "translate3d(" + (x - tamanho / dpr / 2) + "px," + (y - tamanho / dpr / 2) + "px,0)";
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, tamanho / 2, tamanho / 2);
        ctx.clearRect(-2 * r, -2 * r, 4 * r, 4 * r);
        ctx.save();
        ctx.translate(6 + z * 0.12, r * 0.3 + z * 0.3);
        ctx.scale(1, 0.84);
        const sombra = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.2);
        sombra.addColorStop(0, "rgba(0,0,0," + 0.85 / (1 + sal) + ")");
        sombra.addColorStop(1, "#00000000");
        ctx.fillStyle = sombra;
        ctx.fillRect(-2 * r, -2 * r, 4 * r, 4 * r);
        ctx.restore();
        ctx.translate(0, -z * 0.44);
        ctx.rotate(sentido * (1 - avanco) * (reduzido ? .14 : volta));
        const raio = r * (1 + 0.075 * sal);
        const giro = (reduzido ? .9 : volta * 3) * (1 - avanco);
        if (faces === 20) desenhar(ctx, numeros, raio, giro, sentido, matiz.current, visual.current);
        else desenharDadoLivre(ctx, faces, valor, raio, giro, sentido, matiz.current, visual.current);
      }
      if (t === 1 && soma.current) {
        const folga = limites ? 4 : 10;
        soma.current.style.maxWidth = Math.min(w * .48, 320) + "px";
        soma.current.style.left = x + "px";
        soma.current.style.top = Math.min(y + r + folga, h - soma.current.offsetHeight - folga) + "px";
        soma.current.style.visibility = "visible";
      }
      if (t === 1 && !parou) {
        parou = true;
        parar(chave);
      }
      if (tempo >= revelarEm + 2.6) {
        terminar(chave);
        return;
      }
      if (tempo > revelarEm + 2.1) painel.style.opacity = String((revelarEm + 2.6 - tempo) * 2);
      quadro = requestAnimationFrame(animar);
    }
    quadro = requestAnimationFrame(animar);
    return () => {
      cancelAnimationFrame(quadro);
      pararSom?.();
    };
  }, [bandeja, chave, comSom, emLote, faces, inicioMs, parar, posicao, terminar, valor, rever]);
  return createPortal(
    <div
      ref={camada}
      style={{ position: "fixed", inset: 0, zIndex: 120, pointerEvents: "none", overflow: "hidden" }}
    >
      <canvas
        ref={tela}
        aria-hidden="true"
        style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, maxWidth: "none" }}
      />
      {children && <div
        ref={soma}
        role="status"
        className="vtt-rolagens-resultado"
        style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", visibility: "hidden" }}
      >
        {children}
      </div>}
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

export function AmostraDado({tema,material,cor}:{tema:TemaDado} & Acabamento) {
  const tela=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const ctx=tela.current?.getContext("2d");
    if(!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0,0,180,180);
    ctx.translate(90,90);
    desenhar(ctx,numerar(20),82,0,1,matizes[tema],{material,cor});
  },[tema,material,cor]);
  return <canvas ref={tela} width="180" height="180" aria-hidden="true"/>;
}
