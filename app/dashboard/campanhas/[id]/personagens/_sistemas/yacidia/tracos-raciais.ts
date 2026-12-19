import { atributos } from "./rolar-atributos";

type Campo = {
  nome: string;
  opcional?: boolean;
  opcoes?: "atributos" | "pericias" | readonly string[];
  longo?: boolean;
};

export const prefixoRacial = "Racial · ";
const atributo: Campo = { nome: "Atributo com bônus", opcoes: "atributos" };
const tracoCoringa: Campo = { nome: "Traço coringa", longo: true };

export const camposPorRaca: Record<string, readonly Campo[]> = {
  Humano: [atributo],
  "Elfo negro": [atributo],
  Karáwara: [
    { nome: "Animal ancestral" },
    { nome: "Dados de Vida por nível", opcoes: ["2d4", "2d6", "2d8", "2d10"] },
    { nome: "Primeiro atributo com +2", opcoes: "atributos" },
    { nome: "Segundo atributo com +2", opcoes: "atributos" },
    { nome: "Perícia racial", opcoes: "pericias" },
    { nome: "Habilidade racial 1", longo: true },
    { nome: "Habilidade racial 2", longo: true, opcional: true },
    { nome: "Habilidade racial 3", longo: true, opcional: true },
    { nome: "Fraqueza 1", longo: true },
    { nome: "Fraqueza 2", longo: true, opcional: true },
  ],
  Construto: [
    { nome: "Tipo de construto" },
    { nome: "Coração" },
    { nome: "Fraqueza" },
    { nome: "Imunidades e resistências", longo: true },
    tracoCoringa,
  ],
  Demônio: [
    { nome: "Conceito do demônio" },
    tracoCoringa,
  ],
  "Prole demoníaca": [
    { nome: "Raça de origem" },
    { nome: "Demônio patrono" },
    tracoCoringa,
  ],
};

export function opcoesRaciais(campo: Campo, pericias: readonly string[]) {
  return campo.opcoes === "atributos" ? atributos : campo.opcoes === "pericias" ? pericias : campo.opcoes;
}

export function lerTracosRaciais(formulario: FormData, raca: string, pericias: readonly string[], criacao: boolean) {
  const dados: Record<string, string> = {};
  const campos = camposPorRaca[raca] ?? [];
  for (const campo of campos) {
    const chave = prefixoRacial + campo.nome;
    const entrada = formulario.get(chave);
    if (entrada !== null && typeof entrada !== "string") return { erro: "Confira os campos da raça." } as const;
    const valor = entrada?.trim() ?? "";
    const opcoes = opcoesRaciais(campo, pericias);
    if (valor.length > (campo.longo ? 1500 : 100) || (valor && opcoes && !opcoes.includes(valor))) {
      return { erro: `Confira o campo «${campo.nome}».` } as const;
    }
    dados[chave] = valor;
  }
  if (criacao || Object.values(dados).some(Boolean)) {
    const incompleto = campos.find(campo => !campo.opcional && !dados[prefixoRacial + campo.nome]);
    if (incompleto) return { erro: `Preencha «${incompleto.nome}» para ${raca}.` } as const;
    if (raca === "Karáwara" && dados[prefixoRacial + "Primeiro atributo com +2"] === dados[prefixoRacial + "Segundo atributo com +2"]) {
      return { erro: "Escolha dois atributos diferentes para o Karáwara." } as const;
    }
  }
  return { dados } as const;
}

export function bonusDaRaca(raca: string, atributoBase: string, dados: Record<string, string>) {
  if (raca === "Humano" || raca === "Elfo negro") {
    return dados[prefixoRacial + atributo.nome] === atributoBase ? raca === "Elfo negro" ? 4 : 2 : 0;
  }
  if (raca === "Karáwara") {
    return ["Primeiro", "Segundo"].some(ordem => dados[`${prefixoRacial}${ordem} atributo com +2`] === atributoBase) ? 2 : 0;
  }
  if (raca === "Construto" && atributoBase === "Resiliência") return 2;
  return raca === "Elfo branco" && atributoBase === "Agilidade" ? 2 : 0;
}
