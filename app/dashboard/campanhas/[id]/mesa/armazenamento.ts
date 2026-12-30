import type { Ponto } from "./geometria";

export type Token = Ponto & { secreto?: boolean; dono?: string; personagem?: string; npc?: string; id: string; imagem: Blob; nome: string; giro: number; casas: number };
export type Forma = "Círculo" | "Cone" | "Linha" | "Quadrado";
export type Area = { forma: Forma; inicio: Ponto; fim: Ponto };
export type Traco = { secreto?: boolean; cor: string; largura: number; pontos: number[] };
export type Recorte = { cobrir: boolean; raio: number; pontos: number[] };
export type Nevoa = { coberta: boolean; recortes: Recorte[] };
export type Cena = {
  nevoa?: Nevoa;
  desenhos?: Traco[];
  turno?: string;
  area?: Area;
  mapa?: Blob;
  tokens: Token[];
  grade: boolean;
  cor: string;
  passo: number;
  metros: number;
  aderir: boolean;
};

export async function abrirBanco() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const pedido = indexedDB.open("vtt-mesas-locais", 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore("cenas");
    pedido.onerror = () => reject(pedido.error);
    pedido.onsuccess = () => resolve(pedido.result);
  });
}

export function ler(db: IDBDatabase, chave: string) {
  return new Promise<Cena | undefined>((resolve, reject) => {
    const pedido = db.transaction("cenas").objectStore("cenas").get(chave);
    pedido.onerror = () => reject(pedido.error);
    pedido.onsuccess = () => resolve(pedido.result);
  });
}

export async function comprimir(arquivo: File, limite: number) {
  if (!["image/jpeg", "image/webp", "image/png"].includes(arquivo.type) || arquivo.size > 20 * 1024 ** 2)
    throw new Error("Use PNG, JPEG ou WebP de até 20 MB.");
  const imagem = await createImageBitmap(arquivo);
  const fator = Math.min(1, limite / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(imagem.width * fator));
  tela.height = Math.max(1, Math.round(imagem.height * fator));
  const ctx = tela.getContext("2d");
  try {
    if (!ctx) throw new Error();
    ctx.drawImage(imagem, 0, 0, tela.width, tela.height);
  } finally {
    imagem.close();
  }
  return new Promise<Blob>((resolve, reject) =>
    tela.toBlob(blob => blob ? resolve(blob) : reject(new Error()), "image/webp", 0.9));
}
