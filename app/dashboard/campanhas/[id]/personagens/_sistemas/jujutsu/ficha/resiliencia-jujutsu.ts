// Talento "Resiliente" da espécie Humano.
export const maximoDeResiliencia = 3;

export function lerResiliencia(valor: unknown) {
  return typeof valor === "number" && Number.isInteger(valor)
    ? Math.min(maximoDeResiliencia, Math.max(0, valor))
    : 0;
}

export function aplicarResiliencia(valor: number, ajustes: readonly number[]) {
  return ajustes.reduce((atual, passo) => lerResiliencia(atual + passo), valor);
}
