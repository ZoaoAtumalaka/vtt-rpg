export const camposDetalhes = [
  { id: "historia", nome: "História" },
  { id: "personalidade", nome: "Personalidade" },
  { id: "aparencia", nome: "Aparência" },
  { id: "anotacoes", nome: "Anotações gerais" },
  { id: "aliados", nome: "Aliados" },
] as const;

export type CampoDetalhe = (typeof camposDetalhes)[number]["id"];
export type DetalhesPersonagem = Record<CampoDetalhe, string>;

export const detalhesVazios: DetalhesPersonagem = {
  historia: "",
  personalidade: "",
  aparencia: "",
  anotacoes: "",
  aliados: "",
};

export function lerDetalhesSalvos(valor: unknown): DetalhesPersonagem {
  const detalhes = { ...detalhesVazios };
  if (!valor || typeof valor !== "object" || Array.isArray(valor)) return detalhes;
  const dados = valor as Record<string, unknown>;

  for (const { id } of camposDetalhes) {
    const texto = dados[id];
    if (typeof texto === "string") detalhes[id] = texto;
  }

  return detalhes;
}

export function lerDetalhesDoFormulario(formulario: FormData): DetalhesPersonagem {
  const detalhes = { ...detalhesVazios };

  for (const { id } of camposDetalhes) {
    const texto = formulario.get(`detalhe-${id}`);
    if (typeof texto === "string") detalhes[id] = texto.trim();
  }

  return detalhes;
}