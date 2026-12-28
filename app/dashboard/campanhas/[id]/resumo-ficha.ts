import { especies } from "./personagens/_sistemas/jujutsu/criacao/especies-jujutsu";
import { estilosJujutsu } from "./personagens/_sistemas/jujutsu/criacao/estilos-jujutsu";
import { bonusRecursosDaProgressao, lerProgressao } from "./personagens/_sistemas/jujutsu/ficha/progressao-jujutsu";
import { calcularRecursosJujutsu } from "./personagens/_sistemas/jujutsu/ficha/recursos-jujutsu";
import { lerFichaYacidia, recursosComLimite } from "./personagens/_sistemas/yacidia/dados";

import { textoClasses } from "./personagens/_sistemas/yacidia/multiclasse";

export function resumirFicha(dados: unknown) {
  const ficha = dados && typeof dados === "object" && !Array.isArray(dados)
    ? dados as Record<string, unknown>
    : null;
  const progressao = lerProgressao(ficha?.progressao);
  const especie = especies.find(opcao => opcao.id === ficha?.especieId);
  const estilo = estilosJujutsu.find(opcao => opcao.id === ficha?.estiloId);

  return {
    nivel: progressao.evolucoes.length + 1,
    especie: especie?.nome,
    estilo: estilo?.nome,
    restricaoCelestial: ficha?.peculiaridadeId === "restricao-celestial",
    recursos: especie
      ? calcularRecursosJujutsu(
          especie,
          ficha?.recursosGastos,
          bonusRecursosDaProgressao(progressao),
          ficha?.recursosAjustesMaximos,
          ficha?.reducaoPvSangramento,
        )
      : null,
  };
}

export type ResumoFicha = ReturnType<typeof resumirFicha>;

export function resumirFichaYacidia(dados: unknown) {
  const ficha = lerFichaYacidia(dados);
  const nivel = Number(ficha.Nível);
  return {
    especie: ficha.Raça || undefined,
    estilo: textoClasses(ficha) || ficha.Função || undefined,
    nivel: Number.isInteger(nivel) && nivel > 0 ? nivel : undefined,
    recursos: null,
    restricaoCelestial: false,
    recursosYacidia: [
      ...recursosComLimite.map(({ nome, atual, maximo }) => ({
        id: nome === "Vida" ? "pv" : "pea", nome,
        valor: ficha[maximo] ? `${ficha[atual] || ficha[maximo]}/${ficha[maximo]}` : "—",
      })),
      { id: "motivacao", nome: "Motivação", valor: ficha["Fator de motivação"] || "0" },
      { id: "desespero", nome: "Desespero", valor: ficha["Fator de desespero"] || "0" },
      { id: "zelo", nome: "Zelo", valor: ficha.Zelo || "0" },
    ],
  };
}
