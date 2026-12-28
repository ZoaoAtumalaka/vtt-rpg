import { antecedentes } from "./catalogo";

type Ficha = Record<string, string>;
export const maximoPorClasse = 5;
export const maximoDeAntecedentes = 5;

// "Nível" é o total do personagem. Fichas multiclasse antigas não tinham o nível da segunda classe.
export function niveisDeClasse(ficha: Ficha) {
  const total = Number(ficha.Nível) || 1;
  if (!ficha["Segunda classe"]) return { nivel1: total, nivel2: 0 };
  const salvo = ficha["Nível da segunda classe"];
  const nivel2 = salvo ? Number(salvo) || 0 : Math.max(0, total - maximoPorClasse);
  return { nivel1: total - nivel2, nivel2 };
}

export function textoClasses(ficha: Ficha) {
  if (!ficha.Classe) return "";
  const { nivel1, nivel2 } = niveisDeClasse(ficha);
  const principal = `${ficha.Classe} ${nivel1}`;
  return nivel2 ? `${principal} · ${ficha["Segunda classe"]} ${nivel2}` : principal;
}

export function antecedentesExtras(ficha: Ficha): string[] {
  try {
    const nomes = JSON.parse(ficha["Antecedentes extras"] || "[]");
    if (Array.isArray(nomes)) return nomes.filter(nome => antecedentes.some(a => a.nome === nome));
  } catch {}
  return [];
}

export function antecedentesDaFicha(ficha: Ficha) {
  return [ficha.Antecedente, ...antecedentesExtras(ficha)].filter(Boolean);
}

// Legados "clássicos" que os antecedentes do personagem oferecem para uma classe.
export function legadosClassicos(ficha: Ficha, classe: string) {
  const proprio = ficha["Tipo de antecedente"] === "personalizado" &&
    [ficha["Classe do antecedente 1"], ficha["Classe do antecedente 2"]].includes(classe)
    ? [ficha["Legado do antecedente próprio"] || ficha.Legado] : [];
  const prontos = antecedentesDaFicha(ficha).flatMap(nome => {
    if (ficha["Tipo de antecedente"] === "personalizado" && nome === ficha.Antecedente) return [];
    const opcao = antecedentes.find(a => a.nome === nome);
    return opcao?.legado && opcao.classes.includes(classe) ? [opcao.legado] : [];
  });
  return [...new Set([...proprio, ...prontos].filter(legado => legado && legado !== "Ambicioso"))];
}

export function legadosDaClasse(ficha: Ficha, classe: string) {
  return [...legadosClassicos(ficha, classe), "Ambicioso"];
}
