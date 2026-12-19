import { especies } from "./personagens/novo/especies-jujutsu";
import { estilosJujutsu } from "./personagens/novo/estilos-jujutsu";
import { bonusRecursosDaProgressao, lerProgressao } from "./personagens/[personagemId]/progressao-jujutsu";
import { calcularRecursosJujutsu } from "./personagens/[personagemId]/recursos-jujutsu";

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
