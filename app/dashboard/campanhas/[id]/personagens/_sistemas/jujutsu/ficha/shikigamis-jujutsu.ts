import { talentosDaTecnica, type ValoresTecnica } from "../criacao/atributos-tecnica-jujutsu";

export const camposShikigami = [
  { id: "nome", nome: "Nome", limite: 80 },
  { id: "pv", nome: "PV atuais / máximos", limite: 40 },
  { id: "atributos", nome: "Atributos", limite: 600 },
  { id: "combate", nome: "Ataques e defesas", limite: 600 },
  { id: "habilidades", nome: "Habilidades, talentos e notas", limite: 2400 },
] as const;

export type CampoShikigami = (typeof camposShikigami)[number]["id"];
export type Shikigami = Record<CampoShikigami, string> & { id: string; revisao: number };

export function talentoDeShikigami(valores: ValoresTecnica | null) {
  return valores && talentosDaTecnica(valores).filter(({ atributo }) => atributo === "Shikigamis").at(-1);
}

export function lerShikigamis(valor: unknown): Shikigami[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter((item): item is Shikigami =>
    item && typeof item === "object" &&
    typeof item.id === "string" && Number.isSafeInteger(item.revisao) &&
    camposShikigami.every(({ id, limite }) => typeof item[id] === "string" && item[id].length <= limite),
  );
}
