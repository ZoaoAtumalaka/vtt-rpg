export const tiposDeDados = [4, 6, 8, 10, 12, 20, 100] as const;
export type FacesDado = (typeof tiposDeDados)[number];

export function eTipoDeDado(valor: unknown): valor is FacesDado {
  return tiposDeDados.some(faces => faces === valor);
}

export const limiteDadosPorRolagem = 15;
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

export const categoriasInventario = ["Equipamento", "Arma", "Armadura", "Escudo", "Consumível", "Munição", "Artefato", "Outro"] as const;
export type DanoArma = { nome: string; formula: string };

// Uma expressão por modo de ataque. Não interpretar texto livre como uma rolagem parcial.
export function lerDano(formula: string) {
  if (typeof formula !== "string" || formula.length > 100) return null;
  const termos = formula.trim().toLowerCase().split(/\s*\+\s*/);
  const dados: FacesDado[] = [];
  let bonus = 0;
  for (const termo of termos) {
    if (/^\d{1,4}$/.test(termo)) {
      bonus += Number(termo);
      continue;
    }
    const parte = /^(\d{0,2})d(\d{1,3})(?:\s*-\s*(\d{1,4}))?$/.exec(termo);
    if (!parte) return null;
    const quantidade = Number(parte[1] || 1);
    const faces = Number(parte[2]);
    if (!eTipoDeDado(faces) || !quantidade || dados.length + quantidade > limiteDadosPorRolagem) return null;
    for (let i = 0; i < quantidade; i++) dados.push(faces);
    bonus -= Number(parte[3] || 0);
  }
  return dados.length && Math.abs(bonus) <= 9999 ? { dados, bonus } : null;
}
