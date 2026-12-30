import type { Area } from "./armazenamento";
import type { Camera } from "./geometria";

export function desenharArea(ctx: CanvasRenderingContext2D, area: Area, camera: Camera, passo: number) {
  const { inicio, fim, forma } = area;
  const dx = fim.x - inicio.x, dy = fim.y - inicio.y;
  const comprimento = Math.hypot(dx, dy) * camera.escala;
  if (comprimento < 1) return;
  ctx.save();
  ctx.translate(camera.x + inicio.x * camera.escala, camera.y + inicio.y * camera.escala);
  ctx.fillStyle = "#ef995c45";
  ctx.strokeStyle = "#ffbd77";
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (forma === "Círculo") ctx.arc(0, 0, comprimento, 0, Math.PI * 2);
  else if (forma === "Quadrado") ctx.rect(-comprimento/2, -comprimento/2, comprimento, comprimento);
  else {
    ctx.rotate(Math.atan2(dy, dx));
    if (forma === "Cone") {
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, comprimento, -Math.PI / 6, Math.PI / 6);
      ctx.closePath();
    } else {
      const largura = passo * camera.escala;
      ctx.rect(0, -largura/2, comprimento, largura);
    }
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
