"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { Prisma } from "../../../../../../../generated/prisma/client";
import { prisma } from "../../../../../../../lib/prisma";
import { lerIdRetrato } from "../../../../../../../lib/retrato-personagem";
import { apagarRetrato, salvarRetrato, validarRetrato } from "../../../../../../../lib/retratos-storage";
import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { formatoUuid } from "../../../edicao-campanha";
import {
  dadosDoFormulario, lerDetalhesDoFormulario, lerFichaYacidia, objetoSalvo, recursosComLimite,
} from "./dados";
import { prefixoRacial } from "./tracos-raciais";

type Resultado = { id: string; retratoAnterior?: string | null } | { conflito: true } | null;

const mensagemAcesso = "Esta campanha foi encerrada ou você não tem acesso para salvar esta ficha.";

export async function salvarFichaYacidia(
  campanhaId: string,
  personagemId: string | null,
  _estado: string | null,
  formulario: FormData,
): Promise<string | null> {
  if (!formatoUuid.test(campanhaId) || (personagemId !== null && !formatoUuid.test(personagemId))) {
    return "Ficha ou campanha inválida.";
  }
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return "Entre na sua conta para salvar a ficha.";

  const criacao = personagemId === null;
  const edicao = formulario.get("edicao");
  const alterarDetalhes = !criacao && edicao === "detalhes";
  const alterarRecurso = !criacao && edicao === "recurso";

  const dadosFicha = alterarDetalhes || alterarRecurso ? null : dadosDoFormulario(formulario, criacao);
  if (dadosFicha?.erro !== undefined) return dadosFicha.erro;
  const leituraDetalhes = alterarDetalhes ? lerDetalhesDoFormulario(formulario) : null;
  if (leituraDetalhes?.erro !== undefined) return leituraDetalhes.erro;
  const recurso = alterarRecurso ? recursosComLimite.find(item => item.nome === formulario.get("recurso")) : undefined;
  const delta = formulario.get("delta");
  if (alterarRecurso && (!recurso || (delta !== "1" && delta !== "-1"))) return "Ajuste de recurso inválido.";

  const id = personagemId ?? randomUUID();
  const versao = randomUUID();
  const imagem = criacao || alterarDetalhes ? formulario.get("retrato") : null;
  const retrato = imagem instanceof File && imagem.size > 0 ? imagem : null;
  const retratoId = retrato ? randomUUID() : null;
  if (retrato && !(await validarRetrato(retrato))) return "O retrato deve ser um WebP quadrado de até 512 × 512 e 100 KB.";

  if (retrato && retratoId) {
    try {
      const filtroCampanha = { id: campanhaId, sistema: "Yacidia", encerradaEm: null };
      const permitido = criacao
        ? await prisma.campanha.findFirst({
            where: { ...filtroCampanha, mestreId: { not: usuarioId }, participacoes: { some: { usuarioId } } },
            select: { id: true },
          })
        : await prisma.personagem.findFirst({
            where: {
              id, campanhaId,
              participacao: { is: { campanha: { is: filtroCampanha } } },
              OR: [{ usuarioId }, { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } }],
            },
            select: { id: true },
          });
      if (!permitido) return mensagemAcesso;
      await salvarRetrato(campanhaId, id, retratoId, retrato);
    } catch (falha) {
      await apagarRetrato(campanhaId, id, retratoId);
      console.warn("Falha ao enviar retrato de Yacidia.", falha);
      return "Não foi possível salvar o retrato. Confira o Storage e tente novamente.";
    }
  }

  let resultado: Resultado;
  try {
    resultado = await prisma.$transaction<Resultado>(async tx => {
      const [campanha] = await tx.$queryRaw<{ mestreId: string }[]>`
        SELECT "mestreId" FROM public."Campanha"
        WHERE id = ${campanhaId}::uuid AND sistema = 'Yacidia' AND "encerradaEm" IS NULL
        FOR UPDATE
      `;
      if (!campanha) return null;

      if (criacao && dadosFicha) {
        if (campanha.mestreId === usuarioId) return null;
        const participacao = await tx.participacao.findUnique({
          where: { campanhaId_usuarioId: { campanhaId, usuarioId } },
          select: { usuarioId: true },
        });
        if (!participacao) return null;

        return tx.personagem.create({
          data: {
            id, campanhaId, usuarioId, nome: dadosFicha.nome,
            dados: { yacidia: dadosFicha.ficha, yacidiaVersao: versao, ...(retratoId ? { retratoId } : {}) },
          },
          select: { id: true },
        });
      }

      const personagem = await tx.personagem.findFirst({
        where: { id, campanhaId },
        select: { usuarioId: true, dados: true },
      });
      if (!personagem || (personagem.usuarioId !== usuarioId && campanha.mestreId !== usuarioId)) return null;

      const existentes = objetoSalvo(personagem.dados) as Prisma.JsonObject;
      if (!alterarRecurso && (existentes.yacidiaVersao ?? "") !== formulario.get("versao")) return { conflito: true };
      const ficha = lerFichaYacidia(personagem.dados);
      if (recurso) {
        const maximo = Number(ficha[recurso.maximo]);
        if (!Number.isInteger(maximo) || maximo <= 0) return { id };
        const atual = Number(ficha[recurso.atual] || maximo);
        const valor = Math.max(0, Math.min(maximo, atual + Number(delta)));
        ficha[recurso.atual] = String(valor);
      } else if (leituraDetalhes?.detalhes) {
        Object.assign(ficha, leituraDetalhes.detalhes);
      } else if (dadosFicha?.ficha) {
        for (const campo of Object.keys(ficha)) {
          if (campo.startsWith(prefixoRacial)) delete ficha[campo];
        }
        Object.assign(ficha, dadosFicha.ficha);
      }

      await tx.personagem.update({
        where: { id },
        data: {
          ...(dadosFicha ? { nome: dadosFicha.nome } : {}),
          dados: { ...existentes, yacidia: ficha, yacidiaVersao: versao, ...(retratoId ? { retratoId } : {}) },
        },
      });
      return { id, retratoAnterior: retratoId ? lerIdRetrato(personagem.dados) : null };
    });
  } catch (erroBanco) {
    if (retratoId) {
      try {
        const salvo = await prisma.personagem.findFirst({ where: { id, campanhaId }, select: { dados: true } });
        if (lerIdRetrato(salvo?.dados) !== retratoId) await apagarRetrato(campanhaId, id, retratoId);
      } catch (falhaLimpeza) {
        console.warn("Falha ao confirmar o salvamento do retrato.", falhaLimpeza);
      }
    }
    console.error("Falha ao salvar personagem de Yacidia.", erroBanco);
    return "Não foi possível confirmar o salvamento da ficha.";
  }

  if (!resultado || "conflito" in resultado) {
    if (retratoId) await apagarRetrato(campanhaId, id, retratoId);
    return resultado ? "A ficha mudou enquanto você editava. Reabra para carregar os valores mais recentes." : mensagemAcesso;
  }
  if (resultado.retratoAnterior) await apagarRetrato(campanhaId, id, resultado.retratoAnterior);

  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${resultado.id}`;
  revalidatePath(caminhoFicha);
  if (alterarRecurso) return null;
  revalidatePath(caminhoCampanha);
  revalidatePath("/dashboard/personagens");
  if (alterarDetalhes) redirect(`${caminhoFicha}?aba=detalhes`);
  redirect(formulario.get("abaRetorno") === "tecnica" ? `${caminhoFicha}?aba=tecnica` : caminhoFicha);
}
