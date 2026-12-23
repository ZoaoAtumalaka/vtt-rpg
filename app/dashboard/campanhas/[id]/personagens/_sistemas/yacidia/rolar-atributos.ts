export const atributos = ["Poder", "Mente", "Charme", "Resiliência", "Agilidade"] as const;

export function somarDados(dados: number[]) {
  const empate = dados[0] === dados[1];
  const descarte = empate ? -1 : dados.indexOf(Math.min(...dados));
  const mantidos = dados.filter((_, indice) => indice !== descarte);
  const total = empate ? (dados[0] === 1 ? 0 : -dados[0]) : Math.max(...dados);
  return { descarte, mantidos, total, empate };
}

export function lerDistribuicao(dados: unknown, distribuicao: unknown) {
  if (!Array.isArray(dados) || dados.length !== atributos.length ||
      !dados.every(rolagem => Array.isArray(rolagem) && rolagem.length === 2 &&
        rolagem.every(dado => Number.isInteger(dado) && dado >= 1 && dado <= 4))) return null;
  if (!Array.isArray(distribuicao) || distribuicao.length !== atributos.length ||
      !distribuicao.every(indice => Number.isInteger(indice) && indice >= 0 && indice < dados.length) ||
      new Set(distribuicao).size !== atributos.length) return null;
  return distribuicao.map(indice => somarDados(dados[indice]).total);
}
