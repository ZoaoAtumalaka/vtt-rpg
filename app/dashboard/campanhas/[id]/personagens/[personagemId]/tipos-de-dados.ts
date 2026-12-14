export const tiposDeDados = [4, 6, 8, 10, 12, 20, 100] as const;
export type FacesDado = (typeof tiposDeDados)[number];

export function eTipoDeDado(valor: unknown): valor is FacesDado {
  return tiposDeDados.some(faces => faces === valor);
}
