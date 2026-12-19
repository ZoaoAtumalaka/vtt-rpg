export const tiposDeDados = [4, 6, 8, 10, 12, 20, 100] as const;
export type FacesDado = (typeof tiposDeDados)[number];

export function eTipoDeDado(valor: unknown): valor is FacesDado {
  return tiposDeDados.some(faces => faces === valor);
}

export const limiteDadosPorRolagem = 5;
export type ResultadoDado = { faces: FacesDado; valor: number };

function eResultadoDado(dado: unknown): dado is ResultadoDado {
  if (!dado || typeof dado !== "object" || !("faces" in dado) || !("valor" in dado)) return false;
  return eTipoDeDado(dado.faces) && typeof dado.valor === "number" &&
    Number.isInteger(dado.valor) && dado.valor >= 1 && dado.valor <= dado.faces;
}

export function lerDadosRolagem(dados: unknown, faces: unknown, valor: number): ResultadoDado[] {
  if (dados && typeof dados === "object" && "dados" in dados) dados = dados.dados;
  if (Array.isArray(dados) && dados.length > 0 && dados.length <= limiteDadosPorRolagem && dados.every(eResultadoDado)) {
    return dados;
  }
  return [{ faces: eTipoDeDado(faces) ? faces : 20, valor }];
}

export function eSelecaoDeDados(selecao: unknown): selecao is FacesDado[] {
  return Array.isArray(selecao) && selecao.length > 0 &&
    selecao.length <= limiteDadosPorRolagem && selecao.every(eTipoDeDado);
}
