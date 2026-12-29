"use server";

import { randomUUID } from "node:crypto";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { formatoUuid } from "./edicao-campanha";
import { lerEstadoIniciativa, lerListaIniciativa } from "./iniciativa-dados";
import { posicoesAlteradas, lerValor, nomeSemRepetir, type ItemIniciativa } from "./iniciativa-ordem";

type Resultado = { itens: ItemIniciativa[] } | { erro: string };
export type MudancaIniciativa =
  | { tipo: "ordem"; chaves: string[] }
  | { tipo: "valor"; chave: string; valor: number | null }
  | { tipo: "npc"; npcId: string }
  | { tipo: "avulso"; nome: string; valor: number | null }
  | { tipo: "remover"; chave: string };

async function acesso(campanhaId: string) {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) return null;
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;
  const campanha = await prisma.campanha.findFirst({
    where: { id: campanhaId, OR: [{ mestreId: usuarioId }, { participacoes: { some: { usuarioId } } }] },
    select: { mestreId: true, encerradaEm: true },
  });
  return campanha ? { mestre: campanha.mestreId === usuarioId, encerrada: campanha.encerradaEm !== null } : null;
}

export async function lerIniciativa(campanhaId: string): Promise<Resultado> {
  const permitido = await acesso(campanhaId);
  if (!permitido) return { erro: "Iniciativa indisponível." };
  return { itens: await lerListaIniciativa(campanhaId, permitido.mestre) };
}

export async function alterarIniciativa(campanhaId: string, mudanca: MudancaIniciativa): Promise<Resultado> {
  const permitido = await acesso(campanhaId);
  if (!permitido?.mestre || permitido.encerrada) return { erro: "Somente o mestre pode alterar a iniciativa." };

  try {
    const { lista, posicoes } = await lerEstadoIniciativa(campanhaId, true);
    const porChave = new Map(lista.map(item => [item.chave, item]));

    // Grava a posição (e, se informado, o valor) de um card que já está na lista.
    const gravar = (item: ItemIniciativa, dados: { ordem: number; valor?: number | null }) => item.personagem
      ? prisma.iniciativaEntrada.upsert({
          where: { campanhaId_personagemId: { campanhaId, personagemId: item.chave } },
          create: { campanhaId, personagemId: item.chave, valor: item.valor, ...dados },
          update: dados,
        })
      : prisma.iniciativaEntrada.updateMany({ where: { id: item.chave, campanhaId }, data: dados });

    if (mudanca.tipo === "ordem") {
      if (!Array.isArray(mudanca.chaves) || mudanca.chaves.length > 200) return { erro: "Ordem inválida." };
      const pedidos = [...new Set(mudanca.chaves)].flatMap(chave => porChave.get(chave) ?? []);
      const resto = lista.filter(item => !mudanca.chaves.includes(item.chave));
      await prisma.$transaction(posicoesAlteradas([...pedidos, ...resto], posicoes).map(({item, ordem}) => gravar(item, { ordem })));
    } else if (mudanca.tipo === "valor") {
      const item = porChave.get(mudanca.chave);
      if (!item || lerValor(mudanca.valor) === undefined) return { erro: "Valor inválido." };
      await prisma.$transaction(posicoesAlteradas(lista, posicoes, item.chave).map(({item: outro, ordem}) =>
        gravar(outro, outro.chave === item.chave ? { ordem, valor: mudanca.valor } : { ordem })));
    } else if (mudanca.tipo === "remover") {
      if (!formatoUuid.test(mudanca.chave)) return { erro: "Card inválido." };
      await prisma.iniciativaEntrada.deleteMany({ where: { id: mudanca.chave, campanhaId, personagemId: null } });
    } else {
      if (lista.length >= 200) return { erro: "A iniciativa está cheia." };
      let nome: string, tipo: string | null = null, valor: number | null = null;
      if (mudanca.tipo === "npc") {
        if (!formatoUuid.test(mudanca.npcId)) return { erro: "NPC inválido." };
        const npc = await prisma.npcCampanha.findFirst({ where: { id: mudanca.npcId, campanhaId }, select: { nome: true, tipo: true } });
        if (!npc) return { erro: "Esse registro não existe mais." };
        nome = nomeSemRepetir(npc.nome, lista.map(item => item.nome));
        tipo = npc.tipo;
      } else {
        nome = String(mudanca.nome ?? "").trim();
        if (!nome || nome.length > 100 || lerValor(mudanca.valor) === undefined) return { erro: "Confira o nome e o valor." };
        valor = mudanca.valor;
      }
      await prisma.$transaction([
        ...posicoesAlteradas(lista, posicoes).map(({item, ordem}) => gravar(item, { ordem })),
        prisma.iniciativaEntrada.create({ data: { id: randomUUID(), campanhaId, nome, tipo, valor, ordem: lista.length } }),
      ]);
    }
    return { itens: await lerListaIniciativa(campanhaId, true) };
  } catch (erro) {
    console.warn("Falha ao salvar a iniciativa.", erro);
    return { erro: "Não foi possível salvar. Tente novamente." };
  }
}
