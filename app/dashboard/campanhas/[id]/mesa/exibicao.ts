export const padrao = {
  grade: null as boolean | null,
  opacidade: 33,
  areas: true,
  pings: true,
  turno: true,
  desenhos: true,
  vida: true,
  condicoes: true,
};

export type Exibicao = typeof padrao;

export function lerExibicao(valor: string | null): Exibicao {
  const opcoes = { ...padrao };
  if (!valor) return opcoes;
  try {
    const dados = JSON.parse(valor);
    if (typeof dados?.grade === "boolean") opcoes.grade = dados.grade;
    if (Number.isInteger(dados?.opacidade) && dados.opacidade >= 5 && dados.opacidade <= 100)
      opcoes.opacidade = dados.opacidade;
    for (const chave of ["areas", "pings", "turno", "desenhos", "vida", "condicoes"] as const) {
      if (typeof dados?.[chave] === "boolean") opcoes[chave] = dados[chave];
    }
  } catch { return opcoes; }
  return opcoes;
}

export function mostrarGrade(preferencia: Exibicao, cena: boolean) {
  return preferencia.grade ?? cena;
}
