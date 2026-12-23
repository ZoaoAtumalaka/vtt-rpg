import { usaFatores, type FichaStatus } from "./status";
import { fatoresSemLimite } from "./dados";

// Apenas o limite de representação exata do JavaScript, sem teto de jogo.
export function ajustarFatorSemLimite(ficha: FichaStatus, nome: string, delta: number) {
  if (!fatoresSemLimite.some(fator => fator === nome) || !Number.isSafeInteger(delta) || delta === 0) {
    throw new Error("Ajuste de fator inválido.");
  }
  if (!usaFatores(ficha)) throw new Error("Fatores são exclusivos de personagens sem técnica de assinatura.");
  const atual = Number(ficha[nome] || 0);
  const proximo = Math.max(0, atual + delta);
  if (!Number.isSafeInteger(atual) || atual < 0 || !Number.isSafeInteger(proximo)) {
    throw new Error("Não foi possível representar esta quantidade de pontos.");
  }
  ficha[nome] = String(proximo);
  return proximo;
}
