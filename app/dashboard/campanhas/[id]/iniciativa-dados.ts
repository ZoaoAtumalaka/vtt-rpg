import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { lerIdRetrato, urlRetrato } from "../../../../lib/retrato-personagem";
import type { ItemIniciativa } from "./iniciativa-ordem";

// Quem chama precisa já ter conferido que o usuário participa da campanha.
export async function lerListaIniciativa(campanhaId: string, mestre: boolean) {
  return (await lerEstadoIniciativa(campanhaId, mestre)).lista;
}

export async function lerEstadoIniciativa(campanhaId: string, mestre: boolean) {
  const [entradas, personagens] = await Promise.all([
    prisma.iniciativaEntrada.findMany({ where: { campanhaId }, orderBy: [{ ordem: "asc" }, { id: "asc" }] }),
    // Evita transferir inventário, histórico e habilidades em cada aviso da mesa.
    prisma.$queryRaw<{ id: string; nome: string; dados: unknown }[]>`
      SELECT id, nome, jsonb_build_object('mortoEm', dados->'mortoEm', 'retratoId', dados->'retratoId') AS dados
      FROM public."Personagem" WHERE "campanhaId" = ${campanhaId}::uuid ORDER BY nome, id
    `,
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
  const posicoes = new Map(entradas.map(e => [e.personagemId ?? e.id, e.ordem]));
  return { lista, posicoes };
}
