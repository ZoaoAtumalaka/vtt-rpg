export const atributosJujutsu = [
  { id: "vigor", nome: "Vigor" },
  { id: "agilidade", nome: "Agilidade" },
  { id: "intelecto", nome: "Intelecto" },
  { id: "emocao", nome: "Emoção" },
] as const;

export const bonusIniciais = [3, 2, 0, -1] as const;

export type AtributoJujutsu = (typeof atributosJujutsu)[number]["id"];