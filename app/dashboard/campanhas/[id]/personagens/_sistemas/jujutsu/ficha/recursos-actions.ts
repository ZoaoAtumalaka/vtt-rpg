"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import { lerTurnoCondicoes, salvarEstadoCondicoes } from "../../../../efeitos-condicoes";
import { especies } from "../criacao/especies-jujutsu";
import { bonusRecursosDaProgressao, lerProgressao } from "./progressao-jujutsu";
import {
  calcularRecursosJujutsu,
  lerAjustesMaximos,
  lerRecursosGastos,
  lerReducaoSangramento,
  aplicarAjusteDeRecurso,
  maximoDeAjustesPorEnvio,
  type AjusteDeRecurso,
  type EstadoDosRecursos,
  maiorMaximoDeRecurso,
  recursosJujutsu,
} from "./recursos-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function ajustarRecursoPersonagem(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  const acao = formData.get("ajuste");
  const recurso = recursosJujutsu.find(
    ({ id }) => acao === `${id}-gastar` || acao === `${id}-recuperar`,
  );

  const ajustandoMaximos = acao === "maximos" || acao === "restaurar-maximos";
  if (!recurso && !ajustandoMaximos) return "Escolha um ajuste válido.";
  const delta = acao === `${recurso?.id}-gastar` ? -1 : 1;
  const novosMaximos = new Map<string, number | null>();

  if (ajustandoMaximos) {
    for (const { id } of recursosJujutsu) {
      const valor = formData.get(`maximo-${id}`);
      if (acao === "restaurar-maximos") {
        novosMaximos.set(id, null);
      } else if (valor !== "" && valor !== null) {
        if (typeof valor !== "string" || !/^\d+$/.test(valor) || Number(valor) > maiorMaximoDeRecurso) {
          return "Informe máximos inteiros entre 0 e 9999.";
        }
        novosMaximos.set(id, Number(valor));
      }
    }
    if (!novosMaximos.size) return "Preencha pelo menos um máximo.";
  }

  const movimentos: AjusteDeRecurso[] = recurso ? [{ id: recurso.id, delta }] : [];
  const resultado = await salvarRecursos(campanhaId, personagemId, movimentos, novosMaximos);
  return "erro" in resultado ? resultado.erro : "";
}

type ResultadoRecursos = { erro: string } | { recursos: EstadoDosRecursos };

export async function ajustarRecursosEmLote(
  campanhaId: string,
  personagemId: string,
  movimentos: AjusteDeRecurso[],
): Promise<ResultadoRecursos> {
  if (!Array.isArray(movimentos) || !movimentos.length || movimentos.length > maximoDeAjustesPorEnvio ||
      !movimentos.every((ajuste) => ajuste && recursosJujutsu.some(({ id }) => id === ajuste.id) &&
        Number.isSafeInteger(ajuste.delta) && ajuste.delta !== 0)) {
    return { erro: "Escolha ajustes válidos." };
  }

  return salvarRecursos(campanhaId, personagemId, movimentos, new Map());
}

async function salvarRecursos(
  campanhaId: string,
  personagemId: string,
  movimentos: AjusteDeRecurso[],
  novosMaximos: Map<string, number | null>,
): Promise<ResultadoRecursos> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  if (
    typeof campanhaId !== "string" ||
    typeof personagemId !== "string" ||
    !formatoUuid.test(campanhaId) ||
    !formatoUuid.test(personagemId)
  ) {
    return { erro: "Ficha inválida." };
  }

  const filtro = {
    id: personagemId,
    campanhaId,
    participacao: { is: { campanha: { is: { sistema: "Jujutsu", encerradaEm: null } } } },
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const resultado = await prisma.$transaction(
        async (tx) => {
          const personagem = await tx.personagem.findFirst({
            where: filtro,
            select: { dados: true },
          });

          if (!personagem) return "sem-acesso";

          const dados = personagem.dados;
          const dadosFicha =
            dados && typeof dados === "object" && !Array.isArray(dados) ? dados : null;
          const especie = especies.find((opcao) => opcao.id === dadosFicha?.especieId);

          if (!dadosFicha || !especie) return "sem-especie";

          const gastos = lerRecursosGastos(dadosFicha.recursosGastos);
          const bonus = bonusRecursosDaProgressao(lerProgressao(dadosFicha.progressao));
          const ajustes = lerAjustesMaximos(dadosFicha.recursosAjustesMaximos);
          let reducao = lerReducaoSangramento(dadosFicha.reducaoPvSangramento);
          const recursos = calcularRecursosJujutsu(especie, gastos, bonus, ajustes, reducao);
          let curouSangramento = false;

          if (movimentos.length > 0) {
            const ajustados = movimentos.reduce(aplicarAjusteDeRecurso, recursos);
            if (ajustados === recursos) return recursos;
            if (movimentos.some(movimento => movimento.id === "pv" && movimento.delta > 0)) {
              const estado = await lerTurnoCondicoes(tx, personagemId);
              if (estado.ativas.some(item => item.id === "sangrando")) {
                await salvarEstadoCondicoes(tx, personagemId, estado, estado.ativas.filter(item => item.id !== "sangrando"));
                curouSangramento = true;
              }
            }
            for (const { id } of recursosJujutsu) {
              if (ajustados[id] !== recursos[id]) gastos[id] = ajustados[id].maximo - ajustados[id].atual;
            }
            if (curouSangramento) {
              reducao = 0;
              const restaurados = calcularRecursosJujutsu(especie, gastos, bonus, ajustes);
              gastos.pv = restaurados.pv.maximo - ajustados.pv.atual;
            }
          } else {
            const recursosBase = calcularRecursosJujutsu(especie, null, bonus);
            for (const { id } of recursosJujutsu) {
              const informado = novosMaximos.get(id);
              if (informado === undefined) continue;
              const base = recursosBase[id].maximo;
              const novoMaximo = informado ?? Math.max(0, base - (id === "pv" ? reducao : 0));
              const { atual, maximo } = recursos[id];
              const novoAtual = novoMaximo < maximo ? Math.min(atual, novoMaximo) : atual;
              ajustes[id] = informado === null ? 0 : novoMaximo - base + (id === "pv" ? reducao : 0);
              if (novoMaximo !== maximo) gastos[id] = novoMaximo - novoAtual;
            }
          }

          const alterado = await tx.personagem.updateMany({
            where: filtro,
            data: {
              dados: {
                ...dadosFicha,
                recursosGastos: gastos,
              ...(curouSangramento && { reducaoPvSangramento: 0, alteracaoPvCondicao: crypto.randomUUID() }),
                ...(movimentos.length === 0 && { recursosAjustesMaximos: ajustes }),
              },
            },
          });

          if (alterado.count !== 1) return "sem-acesso";

          return calcularRecursosJujutsu(especie, gastos, bonus, ajustes, reducao);
        },
        { isolationLevel: "Serializable" },
      );

      if (resultado === "sem-acesso") {
        return { erro: "Você não tem permissão para ajustar os recursos desta ficha." };
      }
      if (resultado === "sem-especie") {
        return { erro: "Escolha a espécie na ficha antes de ajustar os recursos." };
      }

      const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
      revalidatePath(caminhoCampanha);
      revalidatePath(`${caminhoCampanha}/personagens/${personagemId}`);
      return { recursos: resultado };
    } catch (erro) {
      if (
        typeof erro === "object" &&
        erro !== null &&
        "code" in erro &&
        erro.code === "P2034"
      ) {
        continue;
      }

      throw erro;
    }
  }

  return { erro: "A ficha está sendo atualizada. Tente o ajuste novamente." };
}
