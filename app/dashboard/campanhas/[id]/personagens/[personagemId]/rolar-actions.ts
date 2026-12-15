"use server";

import { randomInt } from "node:crypto";
import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { nomeDaConta } from "../../../../../../lib/supabase/conta";
import { eSelecaoDeDados } from "./tipos-de-dados";
import { filtroFichaJujutsu } from "./acesso-ficha-jujutsu";
import { modificadores, type Pedido } from "./testes-jujutsu";

export async function rolar(campanhaId: string, personagemId: string, pedido: Pedido) {
  if (typeof campanhaId !== "string" || typeof personagemId !== "string" || !pedido) return null;
  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro) return null;
  return prisma.$transaction(async (tx) => {
    const ficha = await tx.personagem.findFirst({
      where: { AND: [filtro, { participacao: { is: { campanha: { is: { encerradaEm: null } } } } }] },
      select: { nome: true, dados: true },
    });
    if (!ficha) return null;
    const valores = modificadores(ficha.dados, pedido);
    if (!valores) return null;
    const registro = await tx.rolagem.create({
      data: { campanhaId, personagem: ficha.nome, ...valores, dado: randomInt(1, 21) },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function rolarDadosLivres(campanhaId: string, selecao: number[], personagemId?: string) {
  if (typeof campanhaId !== "string" || !uuid.test(campanhaId) || !eSelecaoDeDados(selecao)) return null;
  if (personagemId !== undefined && (typeof personagemId !== "string" || !uuid.test(personagemId))) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return null;

  return prisma.$transaction(async tx => {
    const campanha = await tx.campanha.findFirst({
      where: {
        id: campanhaId,
        encerradaEm: null,
        OR: [{ mestreId: usuarioId }, { participacoes: { some: { usuarioId } } }],
      },
      select: { mestreId: true },
    });
    if (!campanha) return null;

    const mestre = campanha.mestreId === usuarioId;
    let personagem = mestre ? "Mestre" : nomeDaConta(data.claims.user_metadata?.nome) || "Jogador";
    if (personagemId) {
      const ficha = await tx.personagem.findFirst({
        where: { id: personagemId, campanhaId, ...(mestre ? {} : { usuarioId }) },
        select: { nome: true },
      });
      if (!ficha) return null;
      personagem = ficha.nome;
    }
    const dados = selecao.map(faces => ({ faces, valor: randomInt(1, faces + 1) }));
    const primeiro = dados[0];
    const registro = await tx.rolagem.create({
      data: {
        campanhaId, personagem, faces: primeiro.faces, livre: true, dado: primeiro.valor, dados,
        atributo: "Rolagem livre", bonus: 0, treino: 0,
      },
    });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}
