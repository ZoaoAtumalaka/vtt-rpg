"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { Prisma } from "../../../../../../../../generated/prisma/client";
import { prisma } from "../../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";
import { lerIdRetrato } from "../../../../../../../../lib/retrato-personagem";
import { apagarRetrato, salvarRetrato, validarRetrato } from "../../../../../../../../lib/retratos-storage";
import { atributosJujutsu, bonusIniciais } from "./atributos-jujutsu";
import {
  atributosTecnicaJujutsu,
  atributosTecnicaZerados,
  calcularAtributosTecnica,
  motivoBloqueioComTecnica,
  validarAtributosTecnica,
} from "./atributos-tecnica-jujutsu";
import { lerProgressao } from "../ficha/progressao-jujutsu";
import { especieComNucleos, lerNucleos } from "../ficha/nucleos-jujutsu";
import { lerAjustesDoFormulario } from "../ficha/combate-jujutsu";
import { lerDetalhesDoFormulario } from "./detalhes-personagem";
import { pacotesEquipamentoJujutsu } from "./equipamentos-jujutsu";
import { especies } from "./especies-jujutsu";
import {
  estilosJujutsu,
  prepararPericiasDoEstilo,
  talentosGeraisIniciais,
  todosTalentosIniciais,
} from "./estilos-jujutsu";
import {
  bonusDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
  periciasDaOrigem,
} from "./origens-jujutsu";

import { lerAtributosDaRestricao, lerPeculiaridade } from "./peculiaridades-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function criarPersonagem(
  campanhaId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  return salvarPersonagem(campanhaId, null, formData);
}

export async function editarPersonagem(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  if (typeof personagemId !== "string" || !formatoUuid.test(personagemId)) {
    return "Personagem inválido.";
  }

  return salvarPersonagem(campanhaId, personagemId, formData);
}

async function salvarPersonagem(
  campanhaId: string,
  personagemId: string | null,
  formData: FormData,
): Promise<string> {
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) {
    redirect("/login");
  }

  if (typeof campanhaId !== "string" || !formatoUuid.test(campanhaId)) {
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

  const peculiaridadeRecebida = formData.get("peculiaridadeId");
  const peculiaridade = lerPeculiaridade(peculiaridadeRecebida);
  if ((peculiaridadeRecebida && !peculiaridade) || peculiaridade?.indisponivel) {
    return "Escolha uma Peculiaridade disponível para esta ficha.";
  }
  if (peculiaridade && especie.id !== "humano") {
    return "Esta Peculiaridade exige a espécie Humano.";
  }

  const restricaoCelestial = peculiaridade?.id === "restricao-celestial";
  const bonusRecebidos = formData.getAll("atributosRestricao");
  const atributosRestricao = lerAtributosDaRestricao(bonusRecebidos);
  if (restricaoCelestial
    ? atributosRestricao.length !== 3 || bonusRecebidos.length !== 3
    : bonusRecebidos.length !== 0) {
    return "Escolha três atributos diferentes para a Restrição Celestial.";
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
  const atributosFinais: Record<string, number> = {};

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
    const base = Number(valor);
    atributos[id] = base;
    atributosFinais[id] = base + bonusDaOrigem(origem.id, id, escolhasOrigem) + Number(atributosRestricao.includes(id));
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

  const treinoEstilo = prepararPericiasDoEstilo(
    estilo,
    periciasDaOrigem(origem, escolhasOrigem),
    atributosFinais.intelecto ?? 0,
    periciaPrincipal,
  );

  const extrasRecebidas = formData.getAll("periciasExtras");
  const periciasExtras = extrasRecebidas.filter(
    (valor): valor is string => typeof valor === "string",
  );

  if (
    periciasExtras.length !== extrasRecebidas.length ||
    periciasExtras.length !== treinoEstilo.quantidadeExtras + (restricaoCelestial ? 3 : 0) ||
    new Set(periciasExtras).size !== periciasExtras.length ||
    !periciasExtras.every((pericia) => treinoEstilo.disponiveis.includes(pericia))
  ) {
    return "Complete as perícias extras com opções diferentes e válidas.";
  }

  const nomeTecnica = lerTexto(formData, "tecnicaNome");
  const conceito = lerTexto(formData, "tecnicaConceito");
  const habilidades = lerTexto(formData, "tecnicaHabilidades");
  const votos = lerTexto(formData, "tecnicaVotos");

  if (!nomeTecnica || !conceito) {
    return "Preencha o nome e o conceito da técnica.";
  }

  if (!habilidades) {
    return "Descreva a habilidade inicial da técnica.";
  }

  const atributosBase = { ...atributosTecnicaZerados };
  for (const { id } of atributosTecnicaJujutsu) {
    const valor = formData.get(`tecnica-atributo-${id}`);
    if (typeof valor !== "string" || !/^[0-3]$/.test(valor)) {
      return "Preencha cada atributo base de técnica com um inteiro de 0 a 3.";
    }
    atributosBase[id] = Number(valor);
  }

  if (restricaoCelestial && Object.values(atributosBase).some((valor) => valor !== 0)) {
    return "Os atributos de técnica da Restrição Celestial ficam em zero.";
  }

  const erroTecnica = restricaoCelestial ? null : validarAtributosTecnica(atributosBase, origem.id, escolhasOrigem);
  if (erroTecnica) return erroTecnica;

  const atributosTecnica = restricaoCelestial ? atributosTecnicaZerados : calcularAtributosTecnica(atributosBase, origem.id, escolhasOrigem);
  const talentoInicialId = formData.get("talentoInicialId");
  const catalogoInicial = especie.id === especieComNucleos
    ? todosTalentosIniciais
    : [...estilo.talentosIniciais, ...talentosGeraisIniciais];
  const talentoInicial = catalogoInicial
    .find((talento) => talento.id === talentoInicialId);

  if (!talentoInicial) {
    return "Escolha um Talento Inicial válido para a ficha.";
  }

  const motivoBloqueio = motivoBloqueioComTecnica(
    talentoInicial,
    [...treinoEstilo.treinadas, ...periciasExtras],
    atributosFinais,
    atributosTecnica,
  );

  const erroTalentoInicial = motivoBloqueio ? `${talentoInicial.nome} · ${motivoBloqueio}` : null;
  if (erroTalentoInicial && (personagemId === null || especie.id !== especieComNucleos)) {
    return erroTalentoInicial;
  }

  const dadosFicha = {
    especieId: especie.id,
    peculiaridadeId: peculiaridade?.id ?? null,
    atributosRestricao,
    atributos,
    origemId: origem.id,
    escolhasOrigem,
    estiloId: estilo.id,
    periciaPrincipal,
    periciasExtras,
    talentoInicialId: talentoInicial.id,
    tecnica: { nome: nomeTecnica, conceito, atributosBase, habilidades, votos },
  };
  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;

  const imagemRecebida = formData.get("retrato");
  const retrato = imagemRecebida instanceof File && imagemRecebida.size > 0 ? imagemRecebida : null;
  if ((imagemRecebida !== null && !retrato) || (retrato && !(await validarRetrato(retrato)))) {
    return "O retrato precisa ser um WebP quadrado de até 512 × 512 e 100 KB.";
  }

  if (personagemId !== null) {
    if (retrato) {
      const permitido = await prisma.personagem.findFirst({
        where: {
          id: personagemId,
          campanhaId,
          participacao: { is: { campanha: { is: { sistema: "Jujutsu" } } } },
          OR: [
            { usuarioId },
            { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
          ],
        },
        select: { id: true },
      });
      if (!permitido) return "Você não tem permissão para editar esta ficha.";
    }

    const novoRetratoId = retrato ? randomUUID() : null;
    if (retrato && novoRetratoId) {
      try {
        await salvarRetrato(campanhaId, personagemId, novoRetratoId, retrato);
      } catch (erro) {
        console.warn("Falha ao enviar o retrato.", erro);
        return "Não foi possível salvar o retrato. Confira a configuração do Storage ou tente novamente.";
      }
    }

    const alteracoes = novoRetratoId ? { ...dadosFicha, retratoId: novoRetratoId } : dadosFicha;
    const erroEdicao = await persistirEdicao(
      campanhaId, personagemId, usuarioId, formData, alteracoes, nome, erroTalentoInicial,
    );

    if (erroEdicao) {
      if (novoRetratoId) await apagarRetrato(campanhaId, personagemId, novoRetratoId);
      return erroEdicao;
    }

    const caminhoFicha = `${caminhoCampanha}/personagens/${personagemId}`;
    revalidatePath(caminhoCampanha);
    revalidatePath(caminhoFicha);
    redirect(formData.get("abaRetorno") === "tecnica" ? `${caminhoFicha}?aba=tecnica` : caminhoFicha);
  }

  const pacoteId = formData.get("pacoteEquipamentoId");
  const pacote = pacotesEquipamentoJujutsu.find((opcao) => opcao.id === pacoteId);

  if (!pacote) return "Escolha um pacote de equipamentos inicial.";

  const filtroCampanha = {
    id: campanhaId,
    sistema: "Jujutsu",
    mestreId: { not: usuarioId },
    participacoes: { some: { usuarioId } },
  };

  const campanha = await prisma.campanha.findFirst({
    where: filtroCampanha,
    select: { encerradaEm: true },
  });

  if (!campanha) {
    return "Você precisa ser jogador desta campanha para criar um personagem.";
  }

  const mensagemEncerrada = "Esta campanha foi encerrada e não aceita novos personagens.";
  if (campanha.encerradaEm) return mensagemEncerrada;

  const novoPersonagemId = randomUUID();
  const novoRetratoId = retrato ? randomUUID() : null;
  if (retrato && novoRetratoId) {
    try {
      await salvarRetrato(campanhaId, novoPersonagemId, novoRetratoId, retrato);
    } catch (erro) {
      console.warn("Falha ao enviar o retrato.", erro);
      return "Não foi possível salvar o retrato. Confira a configuração do Storage ou tente novamente.";
    }
  }

  try {
    const criado = await prisma.$transaction(
      async (tx) => {
        const ativa = await tx.campanha.findFirst({
          where: { ...filtroCampanha, encerradaEm: null },
          select: { id: true },
        });

        if (!ativa) return false;

        await tx.personagem.create({
          data: {
            id: novoPersonagemId,
            nome,
            campanhaId: ativa.id,
            usuarioId,
            dados: {
              ...dadosFicha,
              ...(novoRetratoId ? { retratoId: novoRetratoId } : {}),
              detalhes: lerDetalhesDoFormulario(formData),
              pacoteEquipamentoId: pacote.id,
              itensInventario: pacote.itens.map(({ nome, quantidade, espacos, notas }) => ({
                id: randomUUID(), nome, quantidade, espacos, notas,
              })),
            },
          },
        });

        return true;
      },
      { isolationLevel: "Serializable" },
    );

    if (!criado) {
      if (novoRetratoId) await apagarRetrato(campanhaId, novoPersonagemId, novoRetratoId);
      return "A campanha foi encerrada ou sua participação mudou.";
    }
  } catch (erro) {
    if (novoRetratoId) {
      try {
        const criado = await prisma.personagem.findFirst({
          where: { id: novoPersonagemId, campanhaId, usuarioId },
          select: { id: true },
        });
        if (!criado) await apagarRetrato(campanhaId, novoPersonagemId, novoRetratoId);
      } catch (erroLimpeza) {
        console.warn("Falha ao confirmar a criação do personagem após o envio do retrato.", erroLimpeza);
      }
    }
    if (
      typeof erro === "object" && erro !== null &&
      "code" in erro && erro.code === "P2034"
    ) {
      return "A campanha está sendo atualizada. Atualize a página antes de tentar novamente.";
    }
    throw erro;
  }

  revalidatePath(caminhoCampanha);
  redirect(caminhoCampanha);
}

function lerTexto(formData: FormData, campo: string) {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

export async function editarDetalhesPersonagem(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string,
  formData: FormData,
): Promise<string> {
  if (
    typeof campanhaId !== "string" ||
    typeof personagemId !== "string" ||
    !formatoUuid.test(campanhaId) ||
    !formatoUuid.test(personagemId)
  ) {
    return "Ficha inválida.";
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  const erroEdicao = await persistirEdicao(
    campanhaId,
    personagemId,
    usuarioId,
    formData,
    { detalhes: lerDetalhesDoFormulario(formData) },
  );

  if (erroEdicao) return erroEdicao;

  const caminhoFicha = `/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`;
  revalidatePath(caminhoFicha);
  redirect(`${caminhoFicha}?aba=detalhes`);
}

export async function editarCombatePersonagem(
  campanhaId: string,
  personagemId: string,
  _estadoAnterior: string | null,
  formData: FormData,
): Promise<string> {
  if (
    typeof campanhaId !== "string" || !formatoUuid.test(campanhaId) ||
    typeof personagemId !== "string" || !formatoUuid.test(personagemId)
  ) return "Ficha inválida.";

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) redirect("/login");

  const ajustesCombate = lerAjustesDoFormulario(formData);
  if (!ajustesCombate) return "Preencha os quatro ajustes com números inteiros.";

  const erro = await persistirEdicao(
    campanhaId, personagemId, usuarioId, formData, { ajustesCombate },
  );

  if (erro) return erro;
  revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
  return "";
}

async function persistirEdicao(
  campanhaId: string,
  personagemId: string,
  usuarioId: string,
  formData: FormData,
  alteracoes: Prisma.InputJsonObject,
  nome?: string,
  erroTalentoInicial?: string | null,
): Promise<string | null> {
  const versaoEnviada = formData.get("versaoFichaFeiticeiro");
  const versao =
    typeof versaoEnviada === "string" && /^(0|[1-9]\d*)$/.test(versaoEnviada)
      ? Number(versaoEnviada)
      : NaN;

  if (!Number.isSafeInteger(versao)) {
    return "Abra a ficha novamente antes de editar.";
  }

  const filtroEdicao = {
    id: personagemId,
    campanhaId,
    participacao: { is: { campanha: { is: { sistema: "Jujutsu" } } } },
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };

  const mensagemConflito =
    "A ficha mudou desde que você abriu a edição. Reabra a ficha antes de salvar.";

  try {
    const resultado = await prisma.$transaction(
      async (tx) => {
        const atual = await tx.personagem.findFirst({
          where: filtroEdicao,
          select: { dados: true },
        });

        if (!atual) return "sem-acesso";

        const dadosAnteriores =
          atual.dados &&
          typeof atual.dados === "object" &&
          !Array.isArray(atual.dados)
            ? atual.dados
            : {};

        const valorVersao = dadosAnteriores.versaoFichaFeiticeiro;
        const versaoAtual =
          typeof valorVersao === "number" && Number.isSafeInteger(valorVersao)
            ? valorVersao
            : 0;

        if (versao !== versaoAtual) return "conflito";
        if (nome !== undefined && (dadosAnteriores.peculiaridadeId ?? null) !== alteracoes.peculiaridadeId) {
          return "peculiaridade-inalterada";
        }

        if (erroTalentoInicial && (dadosAnteriores.especieId !== especieComNucleos ||
          dadosAnteriores.talentoInicialId !== alteracoes.talentoInicialId)) {
          return "talento-invalido";
        }

        if (alteracoes.especieId === especieComNucleos && alteracoes.talentoInicialId !== dadosAnteriores.talentoInicialId) {
          const id = alteracoes.talentoInicialId;
          const nucleos = lerNucleos(dadosAnteriores.nucleos);
          if (nucleos[2].talentoCoringaId === id || nucleos[3].talentoCoringaId === id ||
            lerProgressao(dadosAnteriores.progressao).evolucoes.some(({ talentoId }) => talentoId === id)) {
            return "coringa-repetido";
          }
        }

        const alterado = await tx.personagem.updateMany({
          where: filtroEdicao,
          data: {
            ...(nome !== undefined ? { nome } : {}),
            dados: {
              ...dadosAnteriores,
              ...alteracoes,
              versaoFichaFeiticeiro: versaoAtual + 1,
            },
          },
        });

        return alterado.count === 1
          ? { retratoAnterior: alteracoes.retratoId ? lerIdRetrato(dadosAnteriores) : null }
          : "sem-acesso";
      },
      { isolationLevel: "Serializable" },
    );

    if (resultado === "talento-invalido") return erroTalentoInicial ?? "Talento inválido.";
    if (resultado === "coringa-repetido") return "Escolha um talento diferente dos outros núcleos e dos talentos de progressão.";
    if (resultado === "peculiaridade-inalterada") return "A Peculiaridade é definida na criação da ficha.";
    if (resultado === "conflito") return mensagemConflito;
    if (resultado === "sem-acesso") return "Você não tem permissão para editar esta ficha.";

    if (resultado.retratoAnterior) {
      await apagarRetrato(campanhaId, personagemId, resultado.retratoAnterior);
    }
    return null;
  } catch (erro) {
    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "P2034"
    ) {
      return mensagemConflito;
    }
    throw erro;
  }
}