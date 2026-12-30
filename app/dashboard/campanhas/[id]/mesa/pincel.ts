import type { Camera, Ponto } from "./geometria";
import type { Traco } from "./armazenamento";

// Mantém início e fim mesmo em traços longos e descarta microdeslocamentos.
export function amostrar(traco: Pick<Traco, "pontos">, ponto: Ponto, escala: number, ultimo = false) {
  const pontos = traco.pontos;
  const x = Math.round(ponto.x), y = Math.round(ponto.y);
  const distancia = Math.hypot(x - pontos.at(-2)!, y - pontos.at(-1)!);
  if (!distancia || (!ultimo && distancia * escala < 3)) return;
  if (pontos.length >= 192) {
    const reduzido = pontos.filter((_, i) => i % 4 < 2);
    pontos.splice(0, pontos.length, ...reduzido);
  }
  pontos.push(x, y);
}

export function desenharTracos(ctx: CanvasRenderingContext2D, camera: Camera, tracos: Traco[]) {
  ctx.save();
  ctx.translate(camera.x, camera.y);
  ctx.scale(camera.escala, camera.escala);
  ctx.lineJoin = ctx.lineCap = "round";
  for (const {cor, largura, pontos, secreto} of tracos) {
    ctx.setLineDash(secreto ? [largura * 2, largura * 1.5] : []);
    ctx.globalAlpha = secreto ? .7 : 1;
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    ctx.moveTo(pontos[0], pontos[1]);
    if (pontos.length === 2) ctx.lineTo(pontos[0], pontos[1]);
    for (let i = 2; i < pontos.length; i += 2) ctx.lineTo(pontos[i], pontos[i + 1]);
    ctx.stroke();
  }
  ctx.restore();
}
