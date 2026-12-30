export type Ponto = { x: number; y: number };
export type Camera = Ponto & { escala: number };

export function mundo(p: Ponto, c: Camera) {
  return { x: (p.x - c.x) / c.escala, y: (p.y - c.y) / c.escala };
}

export function ampliar(c: Camera, foco: Ponto, fator: number) {
  const p = mundo(foco, c);
  const escala = Math.max(0.02, Math.min(6, c.escala * fator));
  return { x: foco.x - p.x * escala, y: foco.y - p.y * escala, escala };
}

export function encaixar(p: Ponto, passo: number, tamanho: number) {
  const centro = tamanho / 2;
  const alinhar = (n: number) => Math.round((n - centro) / passo) * passo + centro;
  return { x: alinhar(p.x), y: alinhar(p.y) };
}

export function distancia(a: Ponto, b: Ponto, passo: number, metros: number) {
  return Math.hypot(b.x - a.x, b.y - a.y) * metros / passo;
}
