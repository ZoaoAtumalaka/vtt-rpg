export const atributos = ["Poder", "Mente", "Charme", "Resiliência", "Agilidade"] as const;

export function somarDados(dados: number[]) {
  const descarte = dados.indexOf(Math.min(...dados));
  const mantidos = dados.filter((_, indice) => indice !== descarte);
  return { descarte, mantidos, total: mantidos.reduce((soma, dado) => soma + dado, 0) };
}

export function lerDistribuicao(dados: unknown, distribuicao: unknown) {
  if (!Array.isArray(dados) || dados.length !== atributos.length ||
      !dados.every(rolagem => Array.isArray(rolagem) && rolagem.length === 4 &&
        rolagem.every(dado => Number.isInteger(dado) && dado >= 1 && dado <= 6))) return null;
  if (!Array.isArray(distribuicao) || distribuicao.length !== atributos.length ||
      !distribuicao.every(indice => Number.isInteger(indice) && indice >= 0 && indice < dados.length) ||
      new Set(distribuicao).size !== atributos.length) return null;
  return distribuicao.map(indice => somarDados(dados[indice]).total);
}
