import type { Token } from "./armazenamento";
import type { ItemIniciativa } from "../iniciativa-ordem";

export type Vida = { atual: number; maximo: number };
export type Indicador = { vida?: Vida; condicoes: string[] };

export function lerVida(recursos?: {nome: string; valor: string}[]): Vida | undefined {
  const recurso = recursos?.find(r => /^(vida|pv|hp|pontos de vida)$/i.test(r.nome.trim()));
  const partes = recurso?.valor.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (!partes || Number(partes[2]) <= 0) return;
  return {atual: Number(partes[1]), maximo: Number(partes[2])};
}

// As entradas avulsas de iniciativa não têm chave de NPC. Cada nome consome
// uma única ocorrência, mantendo tokens sem correspondência no fim da lista.
export function ordenarTokens(tokens: Token[], iniciativa: ItemIniciativa[]) {
  const restantes = [...tokens];
  const ordem: Token[] = [];
  for (const item of iniciativa) {
    const i = restantes.findIndex(t => item.personagem ? t.personagem === item.chave :
      !t.personagem && t.nome.trim().toLowerCase() === item.nome.trim().toLowerCase());
    if (i >= 0) ordem.push(...restantes.splice(i, 1));
  }
  return [...ordem, ...restantes];
}

export function proximo(ordem: Token[], turno?: string) {
  if (!ordem.length) return;
  return ordem[(ordem.findIndex(t => t.id === turno) + 1) % ordem.length].id;
}

const simbolos: Record<string, string> = {
  atordoado: "✦", debilitado: "−", confuso: "?", abalado: "!", fraco: "↓",
  pesado: "⚓", lento: "◷", "terreno-dificil": "△", flanqueado: "⇥",
  caido: "⊥", agarrado: "⛓", envenenado: "☠", sangrando: "♦",
};

export function desenharIndicador(ctx: CanvasRenderingContext2D, x: number, y: number, raio: number,
  turno: boolean, info?: Indicador, exibir = { vida: true, condicoes: true }) {
  if (!turno && !info) return;
  ctx.save();
  if (turno) {
    ctx.beginPath();
    ctx.arc(x, y, raio + 5, 0, 2 * Math.PI);
    ctx.strokeStyle = "#70f6f1";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#18bcbf";
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (info && raio >= 8) {
    const largura = Math.min(100, Math.max(28, raio * 1.8));
    const topo = y - raio - (turno ? 17 : 11);
    if (exibir.vida && info.vida && info.vida.maximo > 0) {
      const proporcao = Math.max(0, Math.min(1, info.vida.atual / info.vida.maximo));
      ctx.fillStyle = "#170e12";
      ctx.fillRect(x - largura / 2 - 1, topo - 1, largura + 2, 7);
      ctx.fillStyle = proporcao > .5 ? "#6be3a3" : proporcao > .25 ? "#ffbf62" : "#ff6677";
      ctx.fillRect(x - largura / 2, topo, largura * proporcao, 5);
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px system-ui";
    const quantidade = exibir.condicoes ? Math.min(4, info.condicoes.length) : 0;
    for (let i = 0; i < quantidade; i++) {
      const cx = x + (i - (quantidade - 1) / 2) * 17;
      const cy = y + raio + 6;
      ctx.fillStyle = "#351727";
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd4c5";
      ctx.fillText(i === 3 && info.condicoes.length > 4 ? "+" : simbolos[info.condicoes[i]] ?? "!", cx, cy);
    }
  }
  ctx.restore();
}
