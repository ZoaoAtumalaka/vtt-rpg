/** O saldo é independente da lista de itens e não ocupa espaço no inventário. */
export const LIMITE_DINHEIRO = 999_999;

export function dinheiroValido(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor) && valor >= 0 && valor <= LIMITE_DINHEIRO;
}

export function lerSaldoDinheiro(dados: unknown) {
  const ficha = dados && typeof dados === "object" && !Array.isArray(dados)
    ? dados as Record<string, unknown>
    : {};
  return {
    saldo: dinheiroValido(ficha.dinheiro) ? ficha.dinheiro : 0,
    versao: typeof ficha.versaoDinheiro === "number" && Number.isSafeInteger(ficha.versaoDinheiro)
      && ficha.versaoDinheiro >= 0 ? ficha.versaoDinheiro : 0,
  };
}

export function prepararSaldoDinheiro(dados: Record<string, unknown>, versao: number, saldo: unknown) {
  if (!dinheiroValido(saldo) || !Number.isSafeInteger(versao) || versao < 0) return null;
  if (lerSaldoDinheiro(dados).versao !== versao || versao === Number.MAX_SAFE_INTEGER) return null;
  return { dinheiro: saldo, versaoDinheiro: versao + 1 };
}
