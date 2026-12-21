"use server";

import { randomUUID, randomInt } from "node:crypto";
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
import { alterarMagia } from "./magia";
import { alterarInventario, iniciarInventario } from "./inventario";
import { inicializarStatus, limiteAtributo, rolarVida, descansar } from "./status";
import { atributos, classes, pericias } from "./dados";
import { lerProgresso, podeRegistrarFeito, subirNivel } from "./progressao";
import { prefixoRacial } from "./tracos-raciais";

type Resultado = { id: string; retratoAnterior?: string | null } | { conflito: true } | { erro: string } | null;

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

  const alterarProgressao = !criacao && edicao === "progressao";
  const alterarItens = !criacao && edicao === "inventario";
  const alterarMagias = !criacao && edicao === "magia";
  const alterarFatores = !criacao && edicao === "fatores";
  const alterarDescanso = !criacao && edicao === "descanso";
  const dadosFicha = alterarDetalhes || alterarRecurso || alterarProgressao || alterarItens || alterarMagias || alterarFatores || alterarDescanso ? null : dadosDoFormulario(formulario, criacao);
  if (dadosFicha?.erro !== undefined) return dadosFicha.erro;
  const leituraDetalhes = alterarDetalhes ? lerDetalhesDoFormulario(formulario) : null;
  if (leituraDetalhes?.erro !== undefined) return leituraDetalhes.erro;
  const recurso = alterarRecurso ? recursosComLimite.find(item => item.nome === formulario.get("recurso")) : undefined;
  const delta = formulario.get("delta");
  const ajuste = typeof delta === "string" && /^-?\d+$/.test(delta) ? Number(delta) : 0;
  if (alterarRecurso && (!recurso || (!Number.isSafeInteger(ajuste) || ajuste === 0 || Math.abs(ajuste) > 999999))) return "Ajuste de recurso inválido.";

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

        try {
          inicializarStatus(dadosFicha.ficha, faces => randomInt(1,faces+1));
          iniciarInventario(dadosFicha.ficha, String(formulario.get("Equipamento inicial") || ""), randomUUID);
        } catch(e) { return { erro: e instanceof Error ? e.message : "Confira os status iniciais." }; }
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
        const valor = Math.max(0, Math.min(maximo, atual + ajuste));
        ficha[recurso.atual] = String(valor);
      } else if (alterarDescanso) {
        if(campanha.mestreId!==usuarioId) return null;
        try { descansar(ficha, formulario.get("tipo"), faces=>randomInt(1,faces+1)); }
        catch(e) { return { erro:e instanceof Error?e.message:"Descanso inválido." }; }
      } else if (alterarFatores) {
        const op = formulario.get("operacao");
        const motivacao = Number(ficha["Fator de motivação"]||0), desespero = Number(ficha["Fator de desespero"]||0);
        if (op==="redimir" && motivacao>=2 && desespero>=1) {
          ficha["Fator de motivação"]=String(motivacao-2);
          ficha["Fator de desespero"]=String(desespero-1);
        } else if(op==="desespero" && campanha.mestreId===usuarioId && !ficha["Desespero próximo teste"]) {
          const custo=Number(formulario.get("desespero"));
          if(![1,2,3].includes(custo)||desespero<custo) return {erro:"Fatores de desespero insuficientes."};
          ficha["Fator de desespero"]=String(desespero-custo);
          ficha["Desespero próximo teste"]=String(custo);
        } else if(op==="cena" && campanha.mestreId===usuarioId) delete ficha["Teste forçado usado"];
        else return {erro:"Operação indisponível."};
      } else if (alterarItens || alterarMagias) {
        try {
          if (alterarItens) alterarInventario(ficha, formulario,randomUUID,faces=>randomInt(1,faces+1));
          else alterarMagia(ficha, formulario,randomUUID);
        } catch(e) { return { erro: e instanceof Error ? e.message : "Operação inválida." }; }
      } else if (alterarProgressao) {
        if (campanha.mestreId !== usuarioId) return null;
        const progresso = lerProgresso(ficha);
        const operacao = formulario.get("operacao");
        if (operacao === "vidaInicial") {
          if(ficha.Nível!=="1" || Number(ficha["Vida máxima"])>0) return {erro:"Disponível apenas para fichas de nível 1 sem Vida máxima."};
          try { const vida=rolarVida(ficha,faces=>randomInt(1,faces+1)); ficha["Vida máxima"]=ficha["Vida atual"]=String(vida.ganho); ficha["Rolagem de Vida"]=JSON.stringify(vida); } catch(e) { return {erro:e instanceof Error?e.message:"Vida inválida."}; }
        } else if (operacao === "sessao") {
          progresso.sessao++;
          ficha["Progresso de legado"] = JSON.stringify(progresso);
        } else if (operacao === "meta") {
          progresso.meta = !progresso.meta;
          ficha["Progresso de legado"] = JSON.stringify(progresso);
        } else if (operacao === "feito") {
          const indice = Number(formulario.get("feito"));
          if (!Number.isInteger(indice) || !podeRegistrarFeito(ficha, indice, progresso)) return { erro: "Feito indisponível nesta sessão ou neste nível." };
          progresso.feitos.push({ indice, sessao: progresso.sessao });
          ficha["Progresso de legado"] = JSON.stringify(progresso);
        } else if (operacao === "desfazer") {
          const indice = Number(formulario.get("feito"));
          const posicao = progresso.feitos.map(f => f.indice === indice && f.sessao === progresso.sessao).lastIndexOf(true);
          if(posicao < 0) return { erro: "Só é possível desfazer feitos da sessão atual." };
          progresso.feitos.splice(posicao,1);
          ficha["Progresso de legado"] = JSON.stringify(progresso);
        } else if (operacao === "multiclasse") {
          const segunda = classes.find(c => c === formulario.get("segunda"));
          if (ficha.Nível !== "3" || !ficha.Classe || ficha["Segunda classe"] || !segunda || segunda === ficha.Classe || (segunda === "Mestre de feitiços" && ficha["Tipo de técnica"] !== "Técnica de assinatura")) return { erro: "Multiclasse somente no nível 3, com outra classe compatível." };
          ficha["Segunda classe"] = segunda;
        } else if (operacao === "subir") {
          try {
            Object.assign(ficha, subirNivel(ficha, formulario.getAll("maestria").map(String), pericias.map(([n])=>n), String(formulario.get("atributo") || ""), faces=>randomInt(1,faces+1)));
          } catch(e) { return { erro: e instanceof Error ? e.message : "Progressão inválida." }; }
        } else return { erro: "Operação de progressão inválida." };
      } else if (leituraDetalhes?.detalhes) {
        Object.assign(ficha, leituraDetalhes.detalhes);
      } else if (dadosFicha?.ficha) {
        if (dadosFicha.ficha["Nível"] !== (ficha["Nível"] || "1")) return { erro: "Use a progressão para mudar o nível." };
        if (!ficha["Brasa inicial"] && ficha["Brasa máxima"]) ficha["Brasa inicial"]=ficha["Brasa máxima"];
        const proposta = { ...ficha, ...dadosFicha.ficha };
        if (atributos.some(campo => Number(proposta[campo]) > limiteAtributo(proposta, campo))) return { erro: "Limite de atributo excedido." };
        for (const campo of Object.keys(ficha)) {
          if (campo.startsWith(prefixoRacial)) delete ficha[campo];
        }
        if (ficha.Legado !== dadosFicha.ficha.Legado) delete ficha["Progresso de legado"];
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

  if (resultado && "erro" in resultado) { if(retratoId) await apagarRetrato(campanhaId,id,retratoId); return resultado.erro; }
  if (!resultado || "conflito" in resultado) {
    if (retratoId) await apagarRetrato(campanhaId, id, retratoId);
    return resultado ? "A ficha mudou enquanto você editava. Reabra para carregar os valores mais recentes." : mensagemAcesso;
  }
  if (resultado.retratoAnterior) await apagarRetrato(campanhaId, id, resultado.retratoAnterior);

  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${resultado.id}`;
  revalidatePath(caminhoFicha);
  if (alterarRecurso || alterarProgressao || alterarItens || alterarMagias || alterarFatores || alterarDescanso) { revalidatePath(caminhoCampanha); return null; }
  revalidatePath(caminhoCampanha);
  revalidatePath("/dashboard/personagens");
  if (alterarDetalhes) redirect(`${caminhoFicha}?aba=detalhes`);
  redirect(formulario.get("abaRetorno") === "tecnica" ? `${caminhoFicha}?aba=tecnica` : caminhoFicha);
}
