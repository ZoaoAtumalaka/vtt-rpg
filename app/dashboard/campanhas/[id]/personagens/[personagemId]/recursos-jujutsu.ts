export const recursosJujutsu = [
  { id: "pv", nome: "PV", descricao: "(PV) Pontos de Vida" },
  { id: "pea", nome: "PEA", descricao: "(PEA) Pontos de Energia Amaldiçoada" },
  { id: "pd", nome: "PD", descricao: "(PD) Pontos de Determinação" },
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

export function calcularRecursosJujutsu(
  especie: BasesDaEspecie,
  valorSalvo: unknown,
  bonus = { pv: 0, pea: 0 },
): EstadoDosRecursos {
  const gastos = lerRecursosGastos(valorSalvo);

  const pvMaximo = especie.pvBase + bonus.pv;
  const peaMaximo = especie.peaBase + bonus.pea;
  const pdMaximo = 10;

  return {
    pv: { atual: Math.min(limiteAtualDoRecurso("pv", pvMaximo), Math.max(0, pvMaximo - gastos.pv)), maximo: pvMaximo },
    pea: { atual: Math.min(limiteAtualDoRecurso("pea", peaMaximo), Math.max(0, peaMaximo - gastos.pea)), maximo: peaMaximo },
    pd: { atual: Math.max(0, pdMaximo - gastos.pd), maximo: pdMaximo },
  };
}