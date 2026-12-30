import sharp from "sharp";
import { createHash } from "node:crypto";
import type { Nevoa } from "./armazenamento";

// Apaga os pixels antes de codificar a imagem. A máscara contém apenas
// coordenadas inteiras validadas e cores fixas, sem SVG fornecido pelo usuário.
export async function mascarar(imagem: Uint8Array, nevoa: Nevoa) {
  const { width, height } = await sharp(imagem).metadata();
  const base = nevoa.coberta ? "black" : "white";
  const formas = nevoa.recortes.map(({pontos, raio, cobrir}) => {
    const cor = cobrir ? "black" : "white";
    const [x,y,a,b] = pontos;
    if (!raio) return `<rect x="${Math.min(x,a)}" y="${Math.min(y,b)}" width="${Math.abs(a-x)}" height="${Math.abs(b-y)}" fill="${cor}"/>`;
    if (pontos.length === 2) return `<circle cx="${x}" cy="${y}" r="${raio}" fill="${cor}"/>`;
    return `<polyline points="${pontos.join(" ")}" stroke="${cor}" stroke-width="${raio*2}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${base}"/>${formas.join("")}</svg>`;
  const mask = await sharp(Buffer.from(svg)).removeAlpha().greyscale().raw().toBuffer();
  if (mask.length !== width * height) throw new Error("Máscara com dimensão inválida.");
  const {data, info} = await sharp(imagem).toColourspace("srgb").ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for (let i = 0; i < width * height; i++) {
    if (mask[i] === 255) continue;
    const j = i * 4;
    data[j] = data[j+1] = data[j+2] = 0;
    data[j+3] = 255;
  }
  const codificar = (quality: number) => sharp(data, {raw:info}).webp({quality}).toBuffer();
  const webp = await codificar(88);
  return webp.length <= 4 * 1024 * 1024 ? webp : codificar(65);
}

// Reutiliza a mesma conversão para jogadores que abrem o mapa ao mesmo tempo.
const recentes = new Map<string, Promise<Buffer>>();
export async function mapaPublico(imagem: Uint8Array, nevoa: Nevoa) {
  const chave = createHash("sha256").update(imagem).update(JSON.stringify(nevoa)).digest("hex");
  const existente = recentes.get(chave);
  if (existente) return existente;
  if (recentes.size >= 3) recentes.delete(recentes.keys().next().value!);
  const tarefa = mascarar(imagem, nevoa).catch(erro => {
    recentes.delete(chave);
    throw erro;
  });
  recentes.set(chave, tarefa);
  return tarefa;
}
