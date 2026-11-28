export const camposCombate = [
  { id: "ataqueFisico", nome: "Ataque físico", escolha: "Dano físico" },
  { id: "ataqueAmaldicoado", nome: "Ataque amaldiçoado", escolha: "Dano amaldiçoado" },
  { id: "defesaFisica", nome: "Defesa física", escolha: "Defesa física" },
  { id: "defesaAmaldicoada", nome: "Defesa amaldiçoada", escolha: "Defesa amaldiçoada" },
] as const;

type CampoCombate = (typeof camposCombate)[number]["id"];
export type ValoresCombate = Record<CampoCombate, number>;

type BonusDeCombate = {
  ataque: { fisico: number; amaldicoado: number };
  defesa: { fisico: number; amaldicoado: number };
};

export function lerAjustesCombate(valor: unknown): ValoresCombate {
  const dados =
    valor && typeof valor === "object" && !Array.isArray(valor)
      ? (valor as Record<string, unknown>)
      : {};

  function inteiro(campo: CampoCombate) {
    const numero = dados[campo];
    return typeof numero === "number" && Number.isSafeInteger(numero) ? numero : 0;
  }

  return {
    ataqueFisico: inteiro("ataqueFisico"),
    ataqueAmaldicoado: inteiro("ataqueAmaldicoado"),
    defesaFisica: inteiro("defesaFisica"),
    defesaAmaldicoada: inteiro("defesaAmaldicoada"),
  };
}

export function lerAjustesDoFormulario(formulario: FormData): ValoresCombate | null {
  const valores = lerAjustesCombate(null);

  for (const { id } of camposCombate) {
    const entrada = formulario.get(id);
    if (typeof entrada !== "string" || !/^-?\d+$/.test(entrada.trim())) return null;
    const numero = Number(entrada);
    if (!Number.isSafeInteger(numero)) return null;
    valores[id] = numero;
  }

  return valores;
}

export function calcularCombate(
  origemId: string | undefined,
  escolha: unknown,
  progressao: BonusDeCombate,
  ajustes: ValoresCombate,
) {
  const niveis: ValoresCombate = {
    ataqueFisico: progressao.ataque.fisico,
    ataqueAmaldicoado: progressao.ataque.amaldicoado,
    defesaFisica: progressao.defesa.fisico,
    defesaAmaldicoada: progressao.defesa.amaldicoado,
  };

  return camposCombate.map(({ id, nome, escolha: escolhaDaOrigem }) => {
    const fisico = id === "ataqueFisico" || id === "defesaFisica";
    const origemAplicavel =
      (fisico && origemId === "policial-mercenario") ||
      (!fisico && origemId === "ex-terrorista");
    const origem = origemAplicavel && escolha === escolhaDaOrigem ? 3 : 0;

    return {
      id,
      nome,
      origem,
      progressao: niveis[id],
      ajuste: ajustes[id],
      total: origem + niveis[id] + ajustes[id],
    };
  });
}