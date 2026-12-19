import { atributosJujutsu } from "../criacao/atributos-jujutsu";
import {
  atributosTecnicaJujutsu, atributosTecnicaZerados, calcularAtributosTecnica,
  lerTecnicaSalva,
} from "../criacao/atributos-tecnica-jujutsu";
import {
  estilosJujutsu, prepararPericiasDoEstilo, talentosGeraisJujutsu,
} from "../criacao/estilos-jujutsu";
import { bonusDaOrigem, lerEscolhasOrigem, origensJujutsu, periciasDaOrigem } from "../criacao/origens-jujutsu";

import { lerAtributosDaRestricao } from "../criacao/peculiaridades-jujutsu";

import { especieComNucleos, lerNucleos } from "./nucleos-jujutsu";

export const expPorNivel = 10;
export const nivelMaximo = 10;
export const pontosPorNivel = 10;

export const grausDeTreino = ["Sem treino", "Treinado", "Especialista", "Mestre", "Lendário"];
export const tiposDeCombate = [
  { id: "fisico", nome: "Físico" },
  { id: "amaldicoado", nome: "Amaldiçoado" },
] as const;
export const modificadoresHorizontais = [
  "Aumento de Dano", "Dano em Área", "Ataque à Distância", "Duração Contínua", "Condição",
];

type Evolucao = {
  pv: number;
  atributoId: string;
  pericias: string[];
  talentoId: string;
  ataque: string;
  defesa: string;
  tecnica: { tipo: string; nome: string; custo: number; modificador: string; descricao: string } | null;
};

export type ProgressaoJujutsu = { exp: number; evolucoes: Evolucao[] };

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? valor as Record<string, unknown>
    : {};
}

function texto(valor: unknown) {
  return typeof valor === "string" ? valor.trim() : "";
}

function textos(valor: unknown): string[] {
  return Array.isArray(valor)
    ? valor.filter((item): item is string => typeof item === "string")
    : [];
}

export function lerProgressao(valor: unknown): ProgressaoJujutsu {
  const dados = objeto(valor);
  const exp = typeof dados.exp === "number" && Number.isInteger(dados.exp)
    ? Math.max(0, Math.min(expPorNivel, dados.exp))
    : 0;
  const evolucoes: Evolucao[] = [];

  if (Array.isArray(dados.evolucoes)) {
    for (const item of dados.evolucoes.slice(0, nivelMaximo - 1)) {
      const campos = objeto(item);
      const pv = campos.pv;
      if (typeof pv !== "number" || !Number.isInteger(pv) || pv < 0 || pv > pontosPorNivel) break;

      const desenvolvimento = objeto(campos.tecnica);
      const custo = desenvolvimento.custo;
      evolucoes.push({
        pv,
        atributoId: texto(campos.atributoId),
        pericias: textos(campos.pericias),
        talentoId: texto(campos.talentoId),
        ataque: texto(campos.ataque),
        defesa: texto(campos.defesa),
        tecnica: typeof custo === "number" && Number.isInteger(custo) ? {
          tipo: texto(desenvolvimento.tipo),
          nome: texto(desenvolvimento.nome),
          custo,
          modificador: texto(desenvolvimento.modificador),
          descricao: texto(desenvolvimento.descricao),
        } : null,
      });
    }
  }

  return { exp, evolucoes };
}

export function bonusRecursosDaProgressao(progressao: ProgressaoJujutsu) {
  return progressao.evolucoes.reduce(
    (bonus, { pv }) => ({ pv: bonus.pv + pv, pea: bonus.pea + pontosPorNivel - pv }),
    { pv: 0, pea: 0 },
  );
}

const catalogoTalentos = [
  ...estilosJujutsu.flatMap(({ talentos }) => talentos),
  ...talentosGeraisJujutsu,
];

export function talentosDaProgressao(progressao: ProgressaoJujutsu) {
  return progressao.evolucoes.flatMap(({ talentoId }) =>
    catalogoTalentos.filter((talento) => talento.id === talentoId),
  );
}

export function calcularProgressaoFicha(dados: Record<string, unknown> | null) {
  const ficha = dados ?? {};
  const restricaoCelestial = ficha.peculiaridadeId === "restricao-celestial";
  const atributosRestricao = restricaoCelestial ? lerAtributosDaRestricao(ficha.atributosRestricao) : [];
  const progressao = lerProgressao(ficha.progressao);
  const nivel = progressao.evolucoes.length + 1;
  const proximo = nivel + 1;
  const origem = origensJujutsu.find(({ id }) => id === ficha.origemId);
  const estilo = estilosJujutsu.find(({ id }) => id === ficha.estiloId);
  const escolhas = origem
    ? lerEscolhasOrigem(origem.id, (id) => objeto(ficha.escolhasOrigem)[id])
    : null;
  const base = objeto(ficha.atributos);
  const tecnica = lerTecnicaSalva(ficha.tecnica);
  const atributosFinais = Object.fromEntries(atributosJujutsu.map(({ id }) => {
    const valor = base[id];
    return [id, (typeof valor === "number" ? valor : 0) + bonusDaOrigem(origem?.id ?? "", id, escolhas) + Number(atributosRestricao.includes(id))];
  }));
  const treino = estilo && origem
    ? prepararPericiasDoEstilo(
        estilo, periciasDaOrigem(origem, escolhas),
        atributosFinais.intelecto ?? 0, texto(ficha.periciaPrincipal),
      )
    : null;
  const pericias = treino
    ? [...new Set([...treino.treinadas, ...treino.disponiveis])].sort((a, b) => a.localeCompare(b, "pt-BR"))
    : [];
  const treinadas = new Set([...(treino?.treinadas ?? []), ...textos(ficha.periciasExtras)]);
  const ranks = Object.fromEntries(pericias.map((nome) => [nome, treinadas.has(nome) ? 1 : 0]));
  const atributosTecnica = tecnica && !restricaoCelestial
    ? calcularAtributosTecnica(tecnica.atributosBase, origem?.id ?? "", escolhas)
    : { ...atributosTecnicaZerados };
  const ataque = { fisico: 0, amaldicoado: 0 };
  const defesa = { fisico: 0, amaldicoado: 0 };

  progressao.evolucoes.forEach((evolucao, indice) => {
    if ((indice + 2) % 2 === 0) {
      const atributo = atributosTecnicaJujutsu.find(({ id }) => id === evolucao.atributoId);
      if (atributo && !restricaoCelestial) atributosTecnica[atributo.id] += 1;
      if (evolucao.ataque === "fisico" || evolucao.ataque === "amaldicoado") ataque[evolucao.ataque] += 2;
      if (evolucao.defesa === "fisico" || evolucao.defesa === "amaldicoado") defesa[evolucao.defesa] += 2;
    } else {
      const atributo = atributosJujutsu.find(({ id }) => id === evolucao.atributoId);
      if (atributo) atributosFinais[atributo.id] = (atributosFinais[atributo.id] ?? 0) + 1;
      for (const pericia of evolucao.pericias) {
        if (Object.prototype.hasOwnProperty.call(ranks, pericia)) ranks[pericia] = Math.min(4, (ranks[pericia] ?? 0) + 1);
      }
    }
  });

  const pronto = Boolean(
    tecnica && origem && estilo && escolhas &&
    atributosJujutsu.every(({ id }) => typeof base[id] === "number") &&
    typeof ficha.talentoInicialId === "string",
  );
  const disponiveis = pericias.filter((pericia) => (ranks[pericia] ?? 0) < 4);
  const faixa = proximo < 5 ? 1 : proximo < 9 ? 5 : 9;
  const adquiridos = new Set([ficha.talentoInicialId, ...progressao.evolucoes.map(({ talentoId }) => talentoId)]);
  if (ficha.especieId === especieComNucleos) {
    const nucleos = lerNucleos(ficha.nucleos);
    adquiridos.add(nucleos[2].talentoCoringaId);
    adquiridos.add(nucleos[3].talentoCoringaId);
  }
  const talentos = [...(estilo?.talentos ?? []), ...talentosGeraisJujutsu]
    .filter((talento) => talento.nivelMinimo === faixa && !adquiridos.has(talento.id));

  return {
    progressao, nivel, proximo, pronto, atributosFinais, atributosTecnica, ranks, restricaoCelestial,
    ataque, defesa, disponiveis, talentos,
  };
}

export type ContextoProgressao = ReturnType<typeof calcularProgressaoFicha>;

export function quantidadeAprimoramentos(contexto: ContextoProgressao, atributoId: string) {
  const intelecto = (contexto.atributosFinais.intelecto ?? 0) + (atributoId === "intelecto" ? 1 : 0);
  return Math.min(contexto.disponiveis.length, Math.max(1, intelecto));
}

export function tetoDaHabilidade(nivel: number) {
  return 5 + 2 * Math.floor(nivel / 2);
}

export function custoMinimoExpansaoHorizontal(modificador: string) {
  return modificador === "Ataque à Distância" || modificador === "Aumento de Dano" ? 1 : 2;
}

export function motivoTalentoDaEvolucao(
  contexto: ContextoProgressao,
  talento: ContextoProgressao["talentos"][number],
  atributoId: string,
  pericias: readonly string[],
) {
  const requisito = talento.requisito;
  if (!requisito) return null;
  if (requisito.tipo === "pericia") {
    const rank = (contexto.ranks[requisito.nome] ?? 0) + (pericias.includes(requisito.nome) ? 1 : 0);
    return rank >= (requisito.treino === "especialista" ? 2 : 1)
      ? null
      : `Requer ${requisito.treino === "especialista" ? "nível Especialista" : "treino"} em ${requisito.nome}.`;
  }
  if (requisito.tipo === "atributoTecnica") {
    const nome = atributosTecnicaJujutsu.find(({ id }) => id === requisito.id)?.nome ?? requisito.id;
    return contexto.atributosTecnica[requisito.id] >= requisito.minimo
      ? null : `Requer ${nome} +${requisito.minimo}.`;
  }

  const valor = (contexto.atributosFinais[requisito.id] ?? 0) + (atributoId === requisito.id ? 1 : 0);
  const nome = atributosJujutsu.find(({ id }) => id === requisito.id)?.nome ?? requisito.id;
  return valor >= requisito.minimo ? null : `Requer ${nome} +${requisito.minimo}.`;
}

export function validarEvolucao(contexto: ContextoProgressao, formulario: FormData): Evolucao | string {
  const proximo = contexto.proximo;
  const pvBruto = formulario.get("pv");
  const pv = typeof pvBruto === "string" && /^(10|[0-9])$/.test(pvBruto) ? Number(pvBruto) : NaN;
  const atributoId = proximo % 2 === 0 && contexto.restricaoCelestial
    ? "" : texto(formulario.get("atributoId"));

  if (!Number.isInteger(pv)) return "Distribua os 10 pontos entre PV e PEA.";
  const evolucao: Evolucao = {
    pv, atributoId, pericias: [], talentoId: "", ataque: "", defesa: "", tecnica: null,
  };

  if (proximo % 2 === 0) {
    if (!contexto.restricaoCelestial && !atributosTecnicaJujutsu.some(({ id }) => id === atributoId)) {
      return "Escolha um atributo de técnica.";
    }
    const ataque = texto(formulario.get("ataque"));
    const defesa = texto(formulario.get("defesa"));
    if (!tiposDeCombate.some(({ id }) => id === ataque) || !tiposDeCombate.some(({ id }) => id === defesa)) {
      return "Escolha os tipos de ataque e defesa.";
    }
    const tipo = texto(formulario.get("tipo"));
    const nome = texto(formulario.get("habilidade"));
    const descricao = texto(formulario.get("descricao"));
    const modificador = texto(formulario.get("modificador"));
    const custoBruto = formulario.get("custo");
    const custo = typeof custoBruto === "string" && /^\d+$/.test(custoBruto) ? Number(custoBruto) : NaN;

    if ((tipo !== "vertical" && tipo !== "horizontal") || !nome || !descricao) {
      return "Descreva a habilidade nova ou a camada adicionada.";
    }
    if (!Number.isInteger(custo) || custo > tetoDaHabilidade(proximo)) {
      return `O custo precisa ser um inteiro entre 0 e ${tetoDaHabilidade(proximo)} ${contexto.restricaoCelestial ? "PE" : "PEA"}.`;
    }
    if (tipo === "horizontal") {
      if (!modificadoresHorizontais.includes(modificador)) return "Escolha o modificador da expansão horizontal.";
      const minimo = custoMinimoExpansaoHorizontal(modificador);
      if (custo < minimo) return "O custo total precisa incluir o custo do modificador.";
    }

    return { ...evolucao, ataque, defesa, tecnica: {
      tipo, nome, custo, descricao, modificador: tipo === "horizontal" ? modificador : "",
    }};
  }

  if (!atributosJujutsu.some(({ id }) => id === atributoId)) return "Escolha um atributo de feiticeiro.";
  const recebidas = formulario.getAll("pericias");
  const pericias = textos(recebidas);
  if (
    recebidas.length !== pericias.length ||
    pericias.length !== quantidadeAprimoramentos(contexto, atributoId) ||
    new Set(pericias).size !== pericias.length ||
    !pericias.every((nome) => contexto.disponiveis.includes(nome))
  ) return "Selecione a quantidade indicada de perícias diferentes.";

  const talento = contexto.talentos.find(({ id }) => id === formulario.get("talentoId"));
  if (!talento) return "Escolha um talento da faixa desse nível.";
  const motivo = motivoTalentoDaEvolucao(contexto, talento, atributoId, pericias);
  return motivo ?? { ...evolucao, pericias, talentoId: talento.id };
}