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
  dadosDoFormulario, lerDetalhesDoFormulario, lerFichaYacidia, objetoSalvo, recursosComLimite, fatoresSemLimite,
} from "./dados";
import { ajustarFatorSemLimite } from "./recursos-dados";
import { alterarMagia } from "./magia";
import { alterarInventario, iniciarInventario } from "./inventario";
import { inicializarStatus, limiteAtributo, rolarVida, descansar, type RolagemVida } from "./status";
import { atributos, pericias } from "./dados";
import { alterarFatorMortal } from "./fatores-mortais";
import { antecedentesDaFicha } from "./multiclasse";
import { alterarMissao, fichaDaTrilha, lerProgresso, subirNivel, type RolagemVidaNivel } from "./progressao";
import { assinarAtributo, validarAtributos } from "./atributo-comprovante";
import { emitirComprovante, validarComprovante } from "./vida-comprovante";
import { prefixoRacial } from "./tracos-raciais";

type SubidaSalva = { vida: RolagemVidaNivel; ficha: Record<string,string> };
type Resultado = { id: string; retratoAnterior?: string | null; subida?: SubidaSalva } | { conflito: true } | { erro: string } | null;

const mensagemAcesso = "Esta campanha foi encerrada ou você não tem acesso para salvar esta ficha.";

export async function rolarAtributoInicialYacidia(campanhaId: string, indice: number) {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId) || !Number.isInteger(indice) || indice < 0 || indice >= atributos.length) return { erro: "Rolagem inválida." };
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return { erro: "Entre na sua conta para rolar." };
  try {
    const campanha = await prisma.campanha.findFirst({
      where: { id: campanhaId, sistema: "Yacidia", encerradaEm: null, mestreId: { not: usuarioId }, participacoes: { some: { usuarioId } } },
      select: { id: true },
    });
    if (!campanha) return { erro: mensagemAcesso };
    const segredo = process.env.DATABASE_URL;
    if (!segredo) return { erro: "Servidor sem configuração para confirmar a rolagem." };
    const dados = [randomInt(1, 5), randomInt(1, 5)];
    return { dados, comprovante: assinarAtributo({ campanhaId, usuarioId }, indice, dados, segredo) };
  } catch { return { erro: "Não foi possível rolar o atributo. Tente novamente." }; }
}

export async function rolarVidaInicialYacidia(campanhaId: string, formulario: FormData): Promise<{ erro: string } | { vida: RolagemVida; comprovante: string }> {
  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) return { erro: "Campanha inválida." };
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return { erro: "Entre na sua conta para rolar a Vida." };
  const dados = dadosDoFormulario(formulario, true);
  if (dados.erro !== undefined) return { erro: dados.erro };
  try {
    const campanha = await prisma.campanha.findFirst({
      where: { id: campanhaId, sistema: "Yacidia", encerradaEm: null, mestreId: { not: usuarioId }, participacoes: { some: { usuarioId } } },
      select: { id: true },
    });
    if (!campanha) return { erro: mensagemAcesso };
    const segredo = process.env.DATABASE_URL;
    if (!segredo) return { erro: "Servidor sem configuração para confirmar a rolagem." };
    if (!validarAtributos(formulario, { campanhaId, usuarioId }, segredo)) return { erro: "Role os cinco atributos novamente." };
    const vida = rolarVida(dados.ficha, faces => randomInt(1, faces + 1));
    return { vida, comprovante: emitirComprovante(dados.ficha, vida, { campanhaId, usuarioId }, segredo) };
  } catch (falha) {
    console.warn("Falha na rolagem inicial de Vida.", falha);
    return { erro: "Não foi possível rolar a Vida. Tente novamente." };
  }
}

export async function salvarFichaYacidia(campanhaId: string, personagemId: string | null, _estado: string | null, formulario: FormData): Promise<string | null> {
  const resultado = await salvarFichaInterno(campanhaId, personagemId, formulario);
  return typeof resultado === "string" ? resultado : null;
}

export async function subirNivelYacidia(campanhaId: string, personagemId: string, formulario: FormData): Promise<SubidaSalva | { erro: string }> {
  const dados = new FormData();
  dados.set("edicao", "progressao");
  dados.set("operacao", "subir");
  dados.set("versao", String(formulario.get("versao") || ""));
  dados.set("atributo", String(formulario.get("atributo") || ""));
  for (const campo of ["trilha", "segunda", "legado2"]) dados.set(campo, String(formulario.get(campo) || ""));
  for (const nome of formulario.getAll("maestria")) dados.append("maestria", String(nome));
  const resultado = await salvarFichaInterno(campanhaId, personagemId, dados);
  return resultado && typeof resultado !== "string" ? resultado : { erro: resultado || "Não foi possível confirmar a subida." };
}

async function salvarFichaInterno(
  campanhaId: string,
  personagemId: string | null,
  formulario: FormData,
): Promise<string | null | SubidaSalva> {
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
  const alterarRetrato = !criacao && edicao === "retrato";
  const alterarRecurso = !criacao && edicao === "recurso";

  const alterarProgressao = !criacao && edicao === "progressao";
  const alterarItens = !criacao && edicao === "inventario";
  const alterarMagias = !criacao && edicao === "magia";
  const alterarFatores = !criacao && edicao === "fatores";
  const alterarDescanso = !criacao && edicao === "descanso";
  const alterarMortais = !criacao && edicao === "mortais";
  const dadosFicha = alterarRetrato || alterarDetalhes || alterarRecurso || alterarProgressao || alterarItens || alterarMagias || alterarFatores || alterarDescanso || alterarMortais ? null : dadosDoFormulario(formulario, criacao);
  if (dadosFicha?.erro !== undefined) return dadosFicha.erro;
  let vidaConfirmada: RolagemVida | null = null;
  if (criacao && dadosFicha) {
    const segredo = process.env.DATABASE_URL;
    if (!segredo || !validarAtributos(formulario, { campanhaId, usuarioId }, segredo)) return "As rolagens de atributos não foram confirmadas pelo servidor.";
    vidaConfirmada = segredo ? validarComprovante(dadosFicha.ficha, formulario.get("vidaComprovante"), { campanhaId, usuarioId }, segredo) : null;
    if (!vidaConfirmada) return "Role a Vida na última etapa antes de criar a ficha.";
  }
  const leituraDetalhes = alterarDetalhes ? lerDetalhesDoFormulario(formulario) : null;
  if (leituraDetalhes?.erro !== undefined) return leituraDetalhes.erro;
  const recurso = alterarRecurso ? recursosComLimite.find(item => item.nome === formulario.get("recurso")) : undefined;
  const fator = alterarRecurso ? fatoresSemLimite.find(nome => nome === formulario.get("recurso")) : undefined;
  const delta = formulario.get("delta");
  const ajuste = typeof delta === "string" && /^-?\d+$/.test(delta) ? Number(delta) : 0;
  if (alterarRecurso && ((!recurso && !fator) || (!Number.isSafeInteger(ajuste) || ajuste === 0 || (!fator && Math.abs(ajuste) > 999999)))) return "Ajuste de recurso inválido.";

  const id = personagemId ?? randomUUID();
  const versao = randomUUID();
  const imagem = criacao || alterarDetalhes || alterarRetrato ? formulario.get("retrato") : null;
  const retrato = imagem instanceof File && imagem.size > 0 ? imagem : null;
  if (alterarRetrato && !retrato) return "Escolha uma imagem para o retrato.";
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
          if (!vidaConfirmada) return { erro: "Role a Vida antes de criar." };
          inicializarStatus(dadosFicha.ficha, faces => randomInt(1,faces+1), vidaConfirmada);
          iniciarInventario(dadosFicha.ficha, Object.fromEntries(antecedentesDaFicha(dadosFicha.ficha)
            .map(nome => [nome, String(formulario.get("Equipamento inicial · " + nome) || "")])), randomUUID);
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
      // Movimentos consecutivos usam a sequência de IDs como versão, mantendo os demais campos do banco.
      const ordenarItens = alterarItens && formulario.get("operacao") === "ordenar";
      if (!ordenarItens && !alterarRecurso && !alterarMortais && (existentes.yacidiaVersao ?? "") !== formulario.get("versao")) return { conflito: true };
      const ficha = lerFichaYacidia(personagem.dados);
      let subida: SubidaSalva | undefined;
      if (recurso) {
        const maximo = Number(ficha[recurso.maximo]);
        if (!Number.isInteger(maximo) || maximo <= 0) return { id };
        const atual = Number(ficha[recurso.atual] || maximo);
        const valor = Math.max(0, Math.min(maximo, atual + ajuste));
        ficha[recurso.atual] = String(valor);
      } else if (fator) {
        try { ajustarFatorSemLimite(ficha, fator, ajuste); }
        catch (e) { return { erro: e instanceof Error ? e.message : "Ajuste inválido." }; }
      } else if (alterarMortais) {
        try { alterarFatorMortal(ficha, formulario.get("fator"), formulario.get("operacao")); }
        catch (e) { return { erro: e instanceof Error ? e.message : "Ajuste inválido." }; }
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
        const progresso = lerProgresso(ficha);
        const operacao = formulario.get("operacao");
        if (["vidaInicial", "sessao", "meta"].some(op => op === operacao) && campanha.mestreId !== usuarioId) return null;
        if (operacao === "vidaInicial") {
          if(ficha.Nível!=="1" || Number(ficha["Vida máxima"])>0) return {erro:"Disponível apenas para fichas de nível 1 sem Vida máxima."};
          try { const vida=rolarVida(ficha,faces=>randomInt(1,faces+1)); ficha["Vida máxima"]=ficha["Vida atual"]=String(vida.ganho); ficha["Rolagem de Vida"]=JSON.stringify(vida); } catch(e) { return {erro:e instanceof Error?e.message:"Vida inválida."}; }
        } else if (operacao === "sessao") {
          progresso.sessao++;
          progresso.bloqueadosSessao = [];
          ficha["Progresso de legado"] = JSON.stringify(progresso);
          if (ficha["Progresso do segundo legado"]) {
            const segundo = lerProgresso(fichaDaTrilha(ficha, 2));
            ficha["Progresso do segundo legado"] = JSON.stringify({ ...segundo, bloqueadosSessao: [] });
          }
        } else if (operacao === "meta") {
          progresso.meta = !progresso.meta;
          ficha["Progresso de legado"] = JSON.stringify(progresso);
        } else if (operacao === "feito" || operacao === "desfazer" || operacao === "fixar" || operacao === "desfixar") {
          const bruto = formulario.get("feito");
          if (typeof bruto !== "string" || !/^\d+$/.test(bruto)) return { erro: "Missão inválida." };
          try { alterarMissao(ficha, operacao, Number(bruto), formulario.get("trilha") === "2" ? 2 : 1); }
          catch(e) { return { erro: e instanceof Error ? e.message : "Missão inválida." }; }
        } else if (operacao === "subir") {
          try {
            Object.assign(ficha, subirNivel(ficha, formulario.getAll("maestria").map(String), pericias.map(([n])=>n), String(formulario.get("atributo") || ""), faces=>randomInt(1,faces+1), {
              trilha: formulario.get("trilha") === "2" ? 2 : 1,
              novaClasse: String(formulario.get("segunda") || ""),
              novoLegado: String(formulario.get("legado2") || ""),
            }));
            subida = { ficha: {...ficha}, vida: JSON.parse(ficha["Rolagem de Vida"]) };
          } catch(e) { return { erro: e instanceof Error ? e.message : "Progressão inválida." }; }
        } else return { erro: "Operação de progressão inválida." };
      } else if (leituraDetalhes?.detalhes) {
        Object.assign(ficha, leituraDetalhes.detalhes);
      } else if (dadosFicha?.ficha) {
        if (dadosFicha.ficha["Nível"] !== (ficha["Nível"] || "1")) return { erro: "Use a progressão para mudar o nível." };
        if (!ficha["Brasa inicial"] && ficha["Brasa máxima"]) ficha["Brasa inicial"]=ficha["Brasa máxima"];
        const proposta = { ...ficha, ...dadosFicha.ficha };
        if (ficha["Segunda classe"] && (!proposta.Classe || proposta.Classe === ficha["Segunda classe"])) return { erro: "A classe principal precisa ser diferente da segunda classe." };
        if (proposta["Tipo de antecedente"] === "personalizado") proposta["Legado do antecedente próprio"] = proposta.Legado;
        if (atributos.some(campo => Number(proposta[campo]) > limiteAtributo(proposta, campo))) return { erro: "Limite de atributo excedido." };
        for (const campo of Object.keys(ficha)) {
          if (campo.startsWith(prefixoRacial)) delete ficha[campo];
        }
        if (ficha.Legado !== dadosFicha.ficha.Legado) {
          if (campanha.mestreId !== usuarioId && ficha.Legado) return { erro: "Peça ao mestre para alterar seu legado." };
          const progresso = lerProgresso(ficha);
          ficha["Progresso de legado"] = JSON.stringify({...progresso, feitos: [], fixados: [], bloqueadosSessao: []});
        }
        if (ficha.Função !== proposta.Função) {
          const progresso = lerProgresso(ficha);
          ficha["Progresso de legado"] = JSON.stringify({...progresso, meta: false});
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
      return { id, retratoAnterior: retratoId ? lerIdRetrato(personagem.dados) : null, subida };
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
  if (alterarRecurso || alterarProgressao || alterarItens || alterarMagias || alterarFatores || alterarDescanso || alterarMortais) { revalidatePath(caminhoCampanha); return resultado.subida ?? null; }
  revalidatePath(caminhoCampanha);
  revalidatePath("/dashboard/personagens");
  if (alterarRetrato) return null;
  if (alterarDetalhes) redirect(`${caminhoFicha}?aba=detalhes`);
  const abaRetorno = formulario.get("abaRetorno");
  redirect(abaRetorno === "tecnica" || abaRetorno === "habilidades" || abaRetorno === "progressao" ? `${caminhoFicha}?aba=${abaRetorno}` : caminhoFicha);
}
