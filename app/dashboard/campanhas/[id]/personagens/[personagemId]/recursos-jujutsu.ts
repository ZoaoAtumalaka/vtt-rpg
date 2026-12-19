export const recursosJujutsu = [
  { id: "pv", nome: "PV", descricao: "Pontos de Vida" },
  { id: "pea", nome: "PEA", descricao: "Pontos de Energia Amaldiçoada" },
  { id: "pd", nome: "PD", descricao: "Pontos de Determinação" },
] as const;

export type RecursoJujutsu = (typeof recursosJujutsu)[number]["id"];

type BasesDaEspecie = {
  pvBase: number;
  peaBase: number;
};

export type EstadoDosRecursos = Record<RecursoJujutsu, {
  atual: number;
  maximo: number;
}>;

export function limiteAtualDoRecurso(id: RecursoJujutsu, maximo: number) {
  return id === "pd" ? maximo : Number.MAX_SAFE_INTEGER;
}

export type AjusteDeRecurso = { id: RecursoJujutsu; delta: -1 | 1 };

export const maximoDeAjustesPorEnvio = 100;

export function aplicarAjusteDeRecurso(recursos: EstadoDosRecursos, { id, delta }: AjusteDeRecurso) {
  const { atual, maximo } = recursos[id];
  const novoAtual = Math.min(limiteAtualDoRecurso(id, maximo), Math.max(0, atual + delta));
  return atual === novoAtual ? recursos : { ...recursos, [id]: { atual: novoAtual, maximo } };
}

export function lerRecursosGastos(valor: unknown): Record<RecursoJujutsu, number> {
  const dados =
    valor && typeof valor === "object" && !Array.isArray(valor)
      ? (valor as Record<string, unknown>)
      : {};

  function lerGasto(id: RecursoJujutsu) {
    const gasto = dados[id];
    if (typeof gasto !== "number" || !Number.isSafeInteger(gasto)) return 0;

    // Para PV e PEA, um gasto negativo representa pontos acima do máximo.
    return id === "pd" ? Math.max(0, gasto) : gasto;
  }

  return { pv: lerGasto("pv"), pea: lerGasto("pea"), pd: lerGasto("pd") };
}

export const maiorMaximoDeRecurso = 9999;

export function lerAjustesMaximos(valor: unknown): Record<RecursoJujutsu, number> {
  const dados = valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};

  function ler(id: RecursoJujutsu) {
    const ajuste = dados[id];
    return typeof ajuste === "number" && Number.isSafeInteger(ajuste) ? ajuste : 0;
  }

  return { pv: ler("pv"), pea: ler("pea"), pd: ler("pd") };
}

export function lerReducaoSangramento(valor: unknown) {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 && valor <= 9999 ? valor : 0;
}

export function calcularRecursosJujutsu(
  especie: BasesDaEspecie,
  valorSalvo: unknown,
  bonus = { pv: 0, pea: 0 },
  ajustesSalvos?: unknown,
  sangramento?: unknown,
): EstadoDosRecursos {
  const gastos = lerRecursosGastos(valorSalvo);

  const ajustes = lerAjustesMaximos(ajustesSalvos);
  const pvMaximo = Math.max(0, especie.pvBase + bonus.pv + ajustes.pv - lerReducaoSangramento(sangramento));
  const peaMaximo = Math.max(0, especie.peaBase + bonus.pea + ajustes.pea);
  const pdMaximo = Math.max(0, 10 + ajustes.pd);

  return {
    pv: { atual: Math.min(limiteAtualDoRecurso("pv", pvMaximo), Math.max(0, pvMaximo - gastos.pv)), maximo: pvMaximo },
    pea: { atual: Math.min(limiteAtualDoRecurso("pea", peaMaximo), Math.max(0, peaMaximo - gastos.pea)), maximo: peaMaximo },
    pd: { atual: Math.max(0, pdMaximo - gastos.pd), maximo: pdMaximo },
  };
}
