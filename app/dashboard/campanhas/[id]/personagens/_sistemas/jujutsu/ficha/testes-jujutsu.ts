import { atributosJujutsu, type AtributoJujutsu } from "../criacao/atributos-jujutsu";
import { atributosTecnicaJujutsu, lerTecnicaSalva } from "../criacao/atributos-tecnica-jujutsu";
import { especieComNucleos, lerNucleos, type NumeroNucleo } from "./nucleos-jujutsu";
import { calcularProgressaoFicha } from "./progressao-jujutsu";

export type ContextoTeste = "desviar" | "ataque" | "escapar";
export type ModoTeste = "vantagem" | "desvantagem" | "normal";
export type Pedido = { atributo: string; pericia?: string; nucleo: NumeroNucleo;
  contexto?: ContextoTeste; alvoFlanqueado?: boolean };
export type MetadadosTeste = { modo: ModoTeste; dados: { faces: 20; valor: number }[]; resultadoOposto?: { alvo: number; venceu: boolean } };
export function lerMetadadosTeste(dados: unknown): MetadadosTeste | null {
  if (!dados || typeof dados !== "object" || !("modo" in dados) || !("dados" in dados)
      || !["normal", "vantagem", "desvantagem"].includes(String(dados.modo)) || !Array.isArray(dados.dados)) return null;
  return dados as MetadadosTeste;
}
export type Rolagem = {
  autor?: string | null;
  id: string;
  campanhaId: string;
  criadaEm: string;
  personagem: string;
  atributo: string;
  bonus: number;
  pericia: string | null;
  treino: number;
  dado: number;
  dados?: unknown;
  faces?: number;
  livre?: boolean;
  secreta?: boolean;
};

export function sugerirAtributo(nome: string): AtributoJujutsu {
  if (["Atletismo", "Fortitude", "Luta"].includes(nome)) return "vigor";
  if (["Acrobacia", "Furtividade", "Pontaria", "Reflexos", "Roubo"].includes(nome)) return "agilidade";
  if (["Diplomacia", "Enganação", "Intimidação", "Intuição", "Performance", "Vontade"].includes(nome))
    return "emocao";
  return "intelecto";
}

export function modificadores(dados: unknown, { atributo, pericia, nucleo, contexto: acao }: Pedido) {
  if (!dados || typeof dados !== "object" || ![1, 2, 3].includes(nucleo)) return null;
  const ficha = dados as Record<string, unknown>;
  const corpo = ficha.especieId === especieComNucleos;
  if (nucleo !== 1 && !corpo) return null;
  const contexto = calcularProgressaoFicha(ficha);
  const tecnica = atributosTecnicaJujutsu.find((a) => a.id === atributo);
  if (tecnica) {
    if (pericia !== undefined || nucleo !== 1 || !lerTecnicaSalva(ficha.tecnica)) return null;
    return { atributo: tecnica.nome, bonus: contexto.atributosTecnica[tecnica.id], pericia: null, treino: 0 };
  }
  const comum = atributosJujutsu.find((a) => a.id === atributo);
  const base = ficha.atributos;
  if (!comum || !base || typeof base !== "object") return null;
  const valor = (base as Record<string, unknown>)[comum.id];
  if (typeof valor !== "number") return null;
  const alternativo = corpo ? lerNucleos(ficha.nucleos)[nucleo].atributos?.[comum.id] : undefined;
  const bonus = contexto.atributosFinais[comum.id] + (alternativo ?? valor) - valor;
  const periciaDeCombate = (acao === "desviar" && pericia === "Reflexos")
    || (acao === "ataque" && (pericia === "Luta" || pericia === "Pontaria"));
  if (pericia !== undefined && (typeof pericia !== "string" || (!periciaDeCombate && !Object.hasOwn(contexto.ranks, pericia))))
    return null;
  return {
    atributo: comum.nome,
    bonus,
    pericia: pericia ?? null,
    treino: pericia ? (contexto.ranks[pericia] ?? 0) * 2 : 0,
  };
}
