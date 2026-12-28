import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { lerIdRetrato, urlRetrato } from "../../../../lib/retrato-personagem";
import type { ItemIniciativa } from "./iniciativa-ordem";

// Quem chama precisa já ter conferido que o usuário participa da campanha.
export async function lerListaIniciativa(campanhaId: string, mestre: boolean): Promise<ItemIniciativa[]> {
  const [entradas, personagens] = await Promise.all([
    prisma.iniciativaEntrada.findMany({ where: { campanhaId }, orderBy: [{ ordem: "asc" }, { id: "asc" }] }),
    prisma.personagem.findMany({
      where: { campanhaId }, select: { id: true, nome: true, dados: true }, orderBy: [{ nome: "asc" }, { id: "asc" }],
    }),
  ]);
  const vivos = new Map(personagens.filter(p => !personagemEstaMorto(p.dados)).map(p => [p.id, p]));
  const doPersonagem = (id: string, valor: number | null): ItemIniciativa => {
    const { nome, dados } = vivos.get(id)!;
    const retrato = lerIdRetrato(dados);
    return { chave: id, nome, valor, personagem: true, tipo: null, foto: retrato ? urlRetrato(campanhaId, id, retrato) : null };
  };
  const lista: ItemIniciativa[] = entradas.flatMap(e => {
    if (e.personagemId) return vivos.has(e.personagemId) ? [doPersonagem(e.personagemId, e.valor)] : [];
    return [{ chave: e.id, nome: e.nome ?? "Sem nome", valor: e.valor, foto: null, personagem: false, tipo: mestre ? e.tipo : null }];
  });
  // Personagens novos entram sozinhos, no fim da lista.
  const presentes = new Set(lista.map(item => item.chave));
  for (const id of vivos.keys()) if (!presentes.has(id)) lista.push(doPersonagem(id, null));
  return lista;
}
