import type { Camera } from "./geometria";
import type { Nevoa, Recorte } from "./armazenamento";

export type FerramentaNevoa = {
  cobrir: boolean;
  retangulo: boolean;
  raio: number;
  opacidade: number;
};

export const padraoNevoa: FerramentaNevoa = { cobrir: false, retangulo: false, raio: 64, opacidade: 50 };

function recortar(ctx: CanvasRenderingContext2D, {pontos, raio, cobrir}: Recorte) {
  ctx.globalCompositeOperation = cobrir ? "source-over" : "destination-out";
  if (!raio) {
    const [x,y,a,b] = pontos;
    ctx.fillRect(x,y,a-x,b-y);
    return;
  }
  ctx.beginPath();
  if (pontos.length === 2) {
    ctx.arc(pontos[0], pontos[1], raio, 0, Math.PI*2);
    ctx.fill();
    return;
  }
  ctx.lineWidth = raio*2;
  ctx.moveTo(pontos[0], pontos[1]);
  for (let i=2; i<pontos.length; i+=2) ctx.lineTo(pontos[i], pontos[i+1]);
  ctx.stroke();
}

// A neblina estática não muda ao arrastar tokens ou animar pings.
const mascaras = new WeakMap<HTMLCanvasElement, {camera: Camera; nevoa?: Nevoa; escala: number}>();

export function desenharNevoa(ctx: CanvasRenderingContext2D, camada: HTMLCanvasElement, camera: Camera,
  nevoa: Nevoa | undefined, previa: Recorte | undefined, opacidade: number) {
  const {width, height} = ctx.canvas;
  if (camada.width !== width || camada.height !== height) {
    mascaras.delete(camada);
    camada.width = width;
    camada.height = height;
  }
  const mascara = camada.getContext("2d");
  if (!mascara) return;
  const anterior = mascaras.get(camada);
  const escala = ctx.getTransform().a;
  if (previa || !anterior || anterior.nevoa !== nevoa || anterior.escala !== escala ||
      anterior.camera.x !== camera.x || anterior.camera.y !== camera.y || anterior.camera.escala !== camera.escala) {
    mascara.save();
    mascara.clearRect(0,0,width,height);
    mascara.fillStyle = mascara.strokeStyle = "#000";
    if (nevoa?.coberta) mascara.fillRect(0,0,width,height);
    mascara.setTransform(ctx.getTransform());
    mascara.translate(camera.x, camera.y);
    mascara.scale(camera.escala, camera.escala);
    mascara.lineJoin = mascara.lineCap = "round";
    for (const r of nevoa?.recortes ?? []) recortar(mascara,r);
    if (previa) recortar(mascara,previa);
    mascara.restore();
    if (previa) mascaras.delete(camada);
    else mascaras.set(camada,{camera:{...camera},nevoa,escala});
  }
  ctx.save();
  ctx.resetTransform();
  ctx.globalAlpha = opacidade / 100;
  ctx.drawImage(camada,0,0);
  ctx.restore();
  if (previa) {
    const [x,y,a,b] = previa.pontos;
    ctx.save();
    ctx.translate(camera.x,camera.y);
    ctx.scale(camera.escala,camera.escala);
    ctx.strokeStyle = previa.cobrir ? "#ffaf81" : "#6ff8dd";
    ctx.lineWidth = 2/camera.escala;
    ctx.beginPath();
    if (!previa.raio) ctx.rect(x,y,a-x,b-y);
    else ctx.arc(previa.pontos.at(-2)!,previa.pontos.at(-1)!,previa.raio,0,Math.PI*2);
    ctx.stroke();
    ctx.restore();
  }
}
