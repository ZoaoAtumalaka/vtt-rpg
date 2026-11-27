"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { atributosJujutsu, bonusIniciais } from "./atributos-jujutsu";
import { especies } from "./especies-jujutsu";
import { estilosJujutsu, prepararPericiasDoEstilo } from "./estilos-jujutsu";
import {
  bonusDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
  periciasDaOrigem,
} from "./origens-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function criarPersonagem(
  campanhaId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) {
    redirect("/login");
  }

  if (!formatoUuid.test(campanhaId)) {
    return "Campanha inválida.";
  }

  const nomeRecebido = formData.get("nome");
  const nome = typeof nomeRecebido === "string" ? nomeRecebido.trim() : "";

  if (!nome) {
    return "Digite o nome do personagem.";
  }

  const especieId = formData.get("especieId");
  const especie = especies.find((opcao) => opcao.id === especieId);

  if (!especie) {
    return "Escolha uma espécie válida.";
  }

  const origemId = formData.get("origemId");
  const origem = origensJujutsu.find((opcao) => opcao.id === origemId);

  if (!origem) {
    return "Escolha uma origem válida.";
  }

  const escolhasOrigem = lerEscolhasOrigem(
    origem.id,
    (id) => formData.get(`origem-${id}`),
  );

  if (!escolhasOrigem) {
    return "Complete as escolhas da sua origem.";
  }

  const valoresPermitidos = bonusIniciais.map((bonus) => String(bonus));
  const valoresUsados = new Set<string>();
  const atributos: Record<string, number> = {};

  for (const { id } of atributosJujutsu) {
    const valor = formData.get(`atributo-${id}`);

    if (
      typeof valor !== "string" ||
      !valoresPermitidos.includes(valor) ||
      valoresUsados.has(valor)
    ) {
      return "Distribua os valores +3, +2, 0 e −1 uma vez cada.";
    }

    valoresUsados.add(valor);
    atributos[id] = Number(valor);
  }

  const estiloId = formData.get("estiloId");
  const estilo = estilosJujutsu.find((opcao) => opcao.id === estiloId);

  if (!estilo) {
    return "Escolha um estilo válido.";
  }

  const periciaPrincipal = formData.get("periciaPrincipal");

  if (
    typeof periciaPrincipal !== "string" ||
    (estilo.escolhaDePericia.length > 0
      ? !estilo.escolhaDePericia.some((pericia) => pericia === periciaPrincipal)
      : periciaPrincipal !== "")
  ) {
    return "Escolha uma perícia principal válida para o estilo.";
  }

  const intelecto =
    (atributos.intelecto ?? 0) +
    bonusDaOrigem(origem.id, "intelecto", escolhasOrigem);

  const treinoEstilo = prepararPericiasDoEstilo(
    estilo,
    periciasDaOrigem(origem, escolhasOrigem),
    intelecto,
    periciaPrincipal,
  );

  const extrasRecebidas = formData.getAll("periciasExtras");
  const periciasExtras = extrasRecebidas.filter(
    (valor): valor is string => typeof valor === "string",
  );

  if (
    periciasExtras.length !== extrasRecebidas.length ||
    periciasExtras.length !== treinoEstilo.quantidadeExtras ||
    new Set(periciasExtras).size !== periciasExtras.length ||
    !periciasExtras.every((pericia) => treinoEstilo.disponiveis.includes(pericia))
  ) {
    return "Complete as perícias extras com opções diferentes e válidas.";
  }

  const campanha = await prisma.campanha.findFirst({
    where: {
      id: campanhaId,
      sistema: "Jujutsu",
      mestreId: { not: usuarioId },
      participacoes: { some: { usuarioId } },
    },
    select: { id: true },
  });

  if (!campanha) {
    return "Você precisa ser jogador desta campanha para criar um personagem.";
  }

  await prisma.personagem.create({
    data: {
      id: randomUUID(),
      nome,
      campanhaId: campanha.id,
      usuarioId,
      dados: {
        especieId: especie.id,
        atributos,
        origemId: origem.id,
        escolhasOrigem,
        estiloId: estilo.id,
        periciaPrincipal,
        periciasExtras,
      },
    },
  });

  const caminhoCampanha = `/dashboard/campanhas/${campanha.id}`;
  revalidatePath(caminhoCampanha);
  redirect(caminhoCampanha);
}