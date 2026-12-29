// Regras puras da ordem de iniciativa, usadas no servidor e no navegador.
export type ItemIniciativa = {
  chave: string; // id do personagem ou id da entrada avulsa
  nome: string;
  valor: number | null;
  foto: string | null;
  personagem: boolean;
  tipo: string | null; // só é enviado ao mestre
};

// Inclui cards ainda sem registro e corrige lacunas deixadas por remoções.
export function posicoesAlteradas(lista: ItemIniciativa[], posicoes: Map<string, number>, editar?: string) {
  return lista.flatMap((item, ordem) =>
    item.chave === editar || posicoes.get(item.chave) !== ordem ? [{ item, ordem }] : []);
}

export function moverItem<T>(lista: T[], de: number, para: number) {
  const nova = [...lista];
  const [item] = nova.splice(de, 1);
  nova.splice(para, 0, item);
  return nova;
}

// Maior valor primeiro; quem não tem valor vai para o fim; empates mantêm a ordem.
export function ordenarPorValor<T extends { valor: number | null }>(lista: T[]) {
  return [...lista].sort((a, b) => (b.valor ?? -Infinity) - (a.valor ?? -Infinity) || 0);
}

export function lerValor(texto: unknown): number | null | undefined {
  const limpo = String(texto ?? "").trim();
  if (!limpo) return null;
  const numero = Number(limpo);
  return Number.isInteger(numero) && Math.abs(numero) <= 9999 ? numero : undefined;
}

// Número do card novo quando o mesmo NPC entra mais de uma vez: "Goblin", "Goblin 2"...
export function nomeSemRepetir(nome: string, existentes: string[]) {
  let candidato = nome;
  for (let numero = 2; existentes.includes(candidato); numero++) candidato = `${nome} ${numero}`;
  return candidato;
}
