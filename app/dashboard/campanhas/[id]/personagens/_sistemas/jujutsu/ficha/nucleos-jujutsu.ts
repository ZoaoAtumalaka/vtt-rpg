import { atributosJujutsu, bonusIniciais, type AtributoJujutsu } from "../criacao/atributos-jujutsu";
import { lerAjustesCombate, type ValoresCombate } from "./combate-jujutsu";

export const especieComNucleos = "corpo-amaldicoado";
export const numerosNucleos = [1, 2, 3] as const;
export const limiteNomeNucleo = 80;
export type NumeroNucleo = (typeof numerosNucleos)[number];
type AtributosNucleo = Record<AtributoJujutsu, number>;

export type Nucleo = {
  nome?: string;
  talentoCoringaId?: string;
  atributos?: AtributosNucleo;
  ajustesCombate?: ValoresCombate;
};

function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : {};
}

export function validarAtributosNucleo(ler: (id: AtributoJujutsu) => unknown): AtributosNucleo | undefined {
  const atributos = {} as AtributosNucleo;
  const usados = new Set<number>();

  for (const { id } of atributosJujutsu) {
    const recebido = ler(id);
    const valor = bonusIniciais.find((bonus) => bonus === recebido);
    if (valor === undefined || usados.has(valor)) return undefined;
    usados.add(valor);
    atributos[id] = valor;
  }
  return atributos;
}

export function lerNucleos(valor: unknown): Record<NumeroNucleo, Nucleo> {
  const registros = objeto(valor);
  function ler(numero: NumeroNucleo): Nucleo {
    const registro = objeto(registros[numero]);
    const nome = typeof registro.nome === "string" ? registro.nome.trim().slice(0, limiteNomeNucleo) : "";
    const atributos = objeto(registro.atributos);
    const base = numero === 1 ? undefined : validarAtributosNucleo((id) => atributos[id]);

    return {
      ...(nome && { nome }),
      ...(numero !== 1 && typeof registro.talentoCoringaId === "string" && { talentoCoringaId: registro.talentoCoringaId }),
      ...(base && { atributos: base }),
      ...(numero !== 1 && Boolean(registro.ajustesCombate) && { ajustesCombate: lerAjustesCombate(registro.ajustesCombate) }),
    };
  }

  return { 1: ler(1), 2: ler(2), 3: ler(3) };
}
