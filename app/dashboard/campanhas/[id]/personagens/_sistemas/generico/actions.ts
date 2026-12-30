"use server";

import { autorRolagem, salvarRolagem } from "../../_compartilhado/autor-rolagem";

import { randomInt, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { lerIdRetrato } from "@/lib/retrato-personagem";
import { apagarRetrato, salvarRetrato, validarRetrato } from "@/lib/retratos-storage";
import { formatoUuid } from "../../../edicao-campanha";
import { calcularCampos, calcularRolagem, lerFichaGenerica, objeto, recurso, separarValores, todosCampos, validarModelo, validarValores, valoresFicha, type Modelo } from "./modelo";
import type { Prisma } from "@/generated/prisma/client";

async function usuario() {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  return error ? null : data?.claims.sub ?? null;
}
function json(valor: unknown): Prisma.InputJsonValue { return JSON.parse(JSON.stringify(valor)); }
function atualizarPaginas(campanhaId: string, personagemId?: string) {
  revalidatePath(`/dashboard/campanhas/${campanhaId}`);
  revalidatePath("/dashboard/personagens");
  if (personagemId) revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
}
export async function salvarModelo(campanhaId: string, revisao: number, entrada: unknown, publicar: boolean) {
  const mestreId = await usuario();
  if (!mestreId || !formatoUuid.test(campanhaId) || !Number.isInteger(revisao) || revisao < 0 ||
    typeof publicar !== "boolean") return { erro: "Acesso inválido." };
  const modelo = validarModelo(entrada, publicar);
  if (!modelo || JSON.stringify(modelo).length > 200000) return { erro: "Confira os títulos, campos, opções e referências de rolagem do modelo." };
  const campanha = await prisma.campanha.findFirst({
    where: { id: campanhaId, mestreId, sistema: "Generico", encerradaEm: null },
    select: { modeloGenerico: true, revisaoModeloGenerico: true, historicoModelos: true },
  });
  if (!campanha || campanha.revisaoModeloGenerico !== revisao) return { erro: "O modelo mudou. Reabra o editor antes de salvar." };
  const anterior = validarModelo(campanha.modeloGenerico);
  // O tipo de um campo publicado é imutável; a edição de nome e a movimentação preservam o ID.
  if (anterior && todosCampos(modelo).some(c => todosCampos(anterior).some(a => a.id === c.id && a.tipo !== c.tipo))) {
    return { erro: "Crie um novo campo para trocar o tipo de um campo publicado." };
  }
  // Preserve os valores cadastrados: mudanças de tipo/estrutura precisam de um novo campo.
  if (anterior) {
    const existentes = new Map(todosCampos(anterior).map(c => [c.id, c]));
    for (const c of todosCampos(modelo)) {
      const a = existentes.get(c.id);
      if (a?.tipo === "tabela" && a.opcoes.length !== c.opcoes.length)
        return { erro: "Para mudar o número de colunas de uma tabela publicada, crie uma nova tabela." };
      if (a?.tipo === "selecao" && a.opcoes.some(o => !c.opcoes.includes(o)))
        return { erro: "Opções de uma seleção publicada não podem ser retiradas ou renomeadas. Acrescente novas opções ou crie outro campo." };
    }
  }
  const proximo: Modelo = { ...modelo, versao: (anterior?.versao ?? 0) + (publicar ? 1 : 0) };
  const historico = Array.isArray(campanha.historicoModelos) ? campanha.historicoModelos.map(v=>validarModelo(v)).filter(Boolean) : [];
  if (publicar && anterior) historico.unshift(anterior);
  const resultado = await prisma.campanha.updateMany({
    where: { id: campanhaId, mestreId, sistema: "Generico", encerradaEm: null, revisaoModeloGenerico: revisao },
    data: { rascunhoGenerico: json(proximo), ...(publicar ? { modeloGenerico: json(proximo), historicoModelos: json(historico.slice(0,8)) } : {}),
      revisaoModeloGenerico: { increment: 1 } },
  });
  if (!resultado.count) return { erro: "O modelo mudou. Reabra o editor antes de salvar." };
  if (publicar) atualizarPaginas(campanhaId);
  revalidatePath(`/dashboard/campanhas/${campanhaId}/modelo`);
  return { revisao: revisao + 1, modelo: proximo, historico: historico.slice(0,8).filter((v): v is Modelo=>!!v) };
}

type RespostaFicha = { erro: string } | { id: string; versao: number; retratoId: string | null };
export async function salvarFichaGenerica(campanhaId: string, personagemId: string | null, formulario: FormData): Promise<RespostaFicha> {
  const usuarioId = await usuario();
  if (!usuarioId || !formatoUuid.test(campanhaId) || (personagemId !== null && !formatoUuid.test(personagemId))) return { erro: "Acesso inválido." };
  const nome = String(formulario.get("nome") ?? "").trim();
  const texto = formulario.get("valores");
  const versaoModelo = Number(formulario.get("modelo"));
  const versaoFicha = Number(formulario.get("versao"));
  if (!nome || nome.length > 100 || typeof texto !== "string" || texto.length > 300000) return { erro: "Informe o nome e confira os dados da ficha." };
  let entrada: unknown;
  try { entrada = JSON.parse(texto); } catch { return { erro: "Dados inválidos." }; }
  const acesso = { id: campanhaId, sistema: "Generico", encerradaEm: null,
    OR: [{ mestreId: usuarioId }, { participacoes: { some: { usuarioId } } }] };
  const campanha = await prisma.campanha.findFirst({ where: acesso, select: { modeloGenerico: true, mestreId: true } });
  const modelo = validarModelo(campanha?.modeloGenerico);
  if (!campanha || !modelo || modelo.versao !== versaoModelo) return { erro: "O modelo mudou ou ainda não foi publicado. Reabra a ficha." };
  const valores = validarValores(modelo, entrada);
  if (!valores) return { erro: "Confira os valores dos campos, incluindo os limites dos recursos." };
  const filtro = { id: personagemId ?? randomUUID(), campanhaId, ...(campanha.mestreId === usuarioId ? {} : { usuarioId }) };
  const existente = personagemId ? await prisma.personagem.findFirst({ where: filtro, select: { dados: true } }) : null;
  if (personagemId && (!existente || lerFichaGenerica(existente.dados).versao !== versaoFicha)) return { erro: "A ficha mudou. Reabra antes de editar." };
  const id = filtro.id;
  const imagem = formulario.get("retrato");
  const retrato = imagem instanceof File && imagem.size > 0 ? imagem : null;
  const remover = formulario.get("removerRetrato") === "1";
  const anterior = lerIdRetrato(existente?.dados);
  if (retrato && (!todosCampos(modelo).some(c => c.tipo === "retrato") || !(await validarRetrato(retrato)))) {
    return { erro: "O retrato deve ser um WebP quadrado de até 512 × 512 e 100 KB." };
  }
  const novoRetrato = retrato ? randomUUID() : null;
  try {
    if (retrato && novoRetrato) await salvarRetrato(campanhaId, id, novoRetrato, retrato);
    const versao = await prisma.$transaction(async tx => {
      const atual = await tx.campanha.findFirst({ where: acesso, select: { modeloGenerico: true, mestreId: true } });
      if (!atual || validarModelo(atual.modeloGenerico)?.versao !== versaoModelo) throw new Error("modelo");
      const ficha = personagemId ? await tx.personagem.findFirst({ where: filtro, select: { dados: true } }) : null;
      if (personagemId && (!ficha || lerFichaGenerica(ficha.dados).versao !== versaoFicha)) throw new Error("ficha");
      const protegidos = {...valores};
      if (atual.mestreId !== usuarioId) {
        const anteriores=valoresFicha(modelo,ficha?.dados);
        for(const c of todosCampos(modelo)) if(c.somenteMestre) protegidos[c.id]=anteriores[c.id];
      }
      const efetivos=calcularCampos(modelo,protegidos);
      const proximaVersao = ficha ? versaoFicha + 1 : 1;
      const dados: Record<string, unknown> = { ...objeto(ficha?.dados), generico: { ...separarValores(modelo, efetivos, ficha?.dados), versao: proximaVersao } };
      const retratoId = novoRetrato ?? (remover ? null : lerIdRetrato(ficha?.dados));
      if (retratoId) dados.retratoId = retratoId;
      else delete dados.retratoId;
      if (ficha) await tx.personagem.update({ where: { id }, data: { nome, dados: json(dados) } });
      else {
        if (atual.mestreId === usuarioId) await tx.participacao.upsert({
          where: { campanhaId_usuarioId: { campanhaId, usuarioId } },
          create: { campanhaId, usuarioId }, update: {},
        });
        await tx.personagem.create({ data: { id, campanhaId, usuarioId, nome, dados: json(dados) } });
      }
      return proximaVersao;
    }, { isolationLevel: "Serializable" });
    if (anterior && (novoRetrato || remover)) await apagarRetrato(campanhaId, id, anterior);
    atualizarPaginas(campanhaId, id);
    return { id, versao, retratoId: novoRetrato ?? (remover ? null : anterior) };
  } catch (erro) {
    if (novoRetrato) {
      // Em caso de resposta incerta do banco, confira se o arquivo ficou referenciado.
      try {
        const salvo = await prisma.personagem.findUnique({ where: { id }, select: { dados: true } });
        if (lerIdRetrato(salvo?.dados) !== novoRetrato) await apagarRetrato(campanhaId, id, novoRetrato);
      } catch { /* manter arquivo em caso de falha de confirmação */ }
    }
    console.warn("Falha ao salvar ficha genérica.", erro);
    return { erro: "Não foi possível salvar. Confira se o modelo ou a ficha mudou e tente novamente." };
  }
}

export async function ajustarRecursoGenerico(campanhaId: string, personagemId: string, campoId: string, delta: number) {
  const usuarioId = await usuario();
  if (!usuarioId || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId) || !Number.isSafeInteger(delta) || delta === 0) return null;
  try {
    return await prisma.$transaction(async tx => {
      const ficha = await tx.personagem.findFirst({
        where: { id: personagemId, campanhaId, OR: [{ usuarioId }, { participacao: { campanha: { mestreId: usuarioId } } }],
          participacao: { campanha: { sistema: "Generico", encerradaEm: null } } },
        select: { dados: true, participacao: { select: { campanha: { select: { modeloGenerico: true, mestreId: true } } } } },
      });
      const modelo = validarModelo(ficha?.participacao.campanha.modeloGenerico);
      if (!ficha || !modelo || !todosCampos(modelo).some(c => c.id === campoId && c.tipo === "recurso" && (!c.somenteMestre || ficha.participacao.campanha.mestreId===usuarioId))) return null;
      const valores = valoresFicha(modelo, ficha.dados);
      const r = recurso(valores[campoId])!;
      const atual = Math.max(0, Math.min(r.maximo, r.atual + delta));
      const versao = lerFichaGenerica(ficha.dados).versao;
      if (atual === r.atual) return { recurso: r, versao };
      const proximo = { ...r, atual };
      valores[campoId] = proximo;
      await tx.personagem.update({ where: { id: personagemId }, data: {
        dados: json({ ...objeto(ficha.dados), generico: { ...separarValores(modelo, valores, ficha.dados), versao: versao + 1 } }),
      } });
      return { recurso: proximo, versao: versao + 1 };
    }, { isolationLevel: "Serializable" });
  } catch { return null; }
}

export async function rolarGenerico(campanhaId: string, personagemId: string, campoId: string) {
  const usuarioId = await usuario();
  if (!usuarioId || !formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) return null;
  return prisma.$transaction(async tx => {
    const ficha = await tx.personagem.findFirst({
      where: { id: personagemId, campanhaId, OR: [{ usuarioId }, { participacao: { campanha: { mestreId: usuarioId } } }],
        participacao: { campanha: { sistema: "Generico", encerradaEm: null } } },
      select: { nome: true, dados: true, participacao: { select: { campanha: { select: { modeloGenerico: true, mestreId: true } } } } },
    });
    const modelo = validarModelo(ficha?.participacao.campanha.modeloGenerico);
    if (!ficha || !modelo) return null;
    const campo = todosCampos(modelo).find(c => c.id === campoId);
    const f = campo?.formula;
    if (!campo || !f) return null;
    const dados = f.dados.map(faces => ({ faces, valor: randomInt(1, faces + 1) }));
    const { bonus, total } = calcularRolagem(f, dados, valoresFicha(modelo, ficha.dados));
    const registro = await salvarRolagem(tx, { data: {
      autor: autorRolagem(campanhaId, usuarioId), campanhaId, personagem: ficha.nome, atributo: campo.titulo, bonus, treino: 0, livre: false,
      faces: dados[0].faces, dado: dados[0].valor,
      dados: { sistema: "Generico", modo: f.modo, alvo: f.alvo, total, dados },
    } });
    return { ...registro, criadaEm: registro.criadaEm.toISOString() };
  });
}


export async function copiarModeloDaCampanha(destino: string, origem: string) {
  const mestreId=await usuario();
  if(!mestreId||!formatoUuid.test(destino)||!formatoUuid.test(origem)||destino===origem)return null;
  const campanhas=await prisma.campanha.findMany({where:{id:{in:[origem,destino]},mestreId,sistema:"Generico"},select:{id:true,modeloGenerico:true,encerradaEm:true}});
  if(!campanhas.some(c=>c.id===destino&&!c.encerradaEm))return null;
  return validarModelo(campanhas.find(c=>c.id===origem)?.modeloGenerico);
}


export async function compartilharModelo(campanhaId: string, nome: string) {
  const autorId=await usuario();
  if(!autorId||!formatoUuid.test(campanhaId)||typeof nome!=="string"||!nome.trim()||nome.length>100)return {erro:"Nome ou acesso inválido."};
  try{
    const campanha=await prisma.campanha.findFirst({where:{id:campanhaId,mestreId:autorId,sistema:"Generico"},select:{modeloGenerico:true}});
    const modelo=validarModelo(campanha?.modeloGenerico);
    if(!modelo)return {erro:"Publique o modelo antes de compartilhar."};
    const criado=await prisma.$transaction(async tx=>{
      if(await tx.modeloCompartilhado.count({where:{autorId}})>=15)return null;
      return tx.modeloCompartilhado.create({data:{autorId,nome:nome.trim(),modelo:json(modelo)},select:{id:true,nome:true}});
    },{isolationLevel:"Serializable"});
    return criado?{id:criado.id,nome:criado.nome}:{erro:"Limite de 15 modelos compartilhados por conta."};
  }catch{return {erro:"Não foi possível compartilhar."};}
}
export async function listarBibliotecaModelos(){
  const autorId=await usuario();if(!autorId)return [];
  const lista=await prisma.modeloCompartilhado.findMany({orderBy:{publicadoEm:"desc"},take:50,select:{id:true,nome:true,autorId:true}});
  return lista.map(m=>({id:m.id,nome:m.nome,meu:m.autorId===autorId}));
}
export async function importarModeloCompartilhado(campanhaId:string,modeloId:string){
  const autorId=await usuario();
  if(!autorId||!formatoUuid.test(campanhaId)||!formatoUuid.test(modeloId))return null;
  const campanha=await prisma.campanha.findFirst({where:{id:campanhaId,mestreId:autorId,sistema:"Generico",encerradaEm:null},select:{id:true}});
  if(!campanha)return null;
  const m=await prisma.modeloCompartilhado.findUnique({where:{id:modeloId},select:{modelo:true}});
  return validarModelo(m?.modelo);
}
export async function retirarModeloCompartilhado(id:string){
  const autorId=await usuario();if(!autorId||!formatoUuid.test(id))return false;
  return (await prisma.modeloCompartilhado.deleteMany({where:{id,autorId}})).count===1;
}
