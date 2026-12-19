"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";

import { prisma } from "../../../../../../../../lib/prisma";
import { lerTecnicaSalva } from "../criacao/atributos-tecnica-jujutsu";
import { filtroFichaJujutsu } from "./acesso-ficha-jujutsu";
import { calcularProgressaoFicha } from "./progressao-jujutsu";
import { camposShikigami, lerShikigamis, talentoDeShikigami, type CampoShikigami } from "./shikigamis-jujutsu";

export type EstadoShikigami = { erro?: string; salvo?: string };

export async function salvarShikigami(
  campanhaId: string,
  personagemId: string,
  alvo: { id: string; revisao: number } | null,
  _anterior: EstadoShikigami,
  formulario: FormData,
): Promise<EstadoShikigami> {
  const removendo = formulario.get("operacao") === "remover";
  if (removendo && !alvo) return { erro: "Escolha um shikigami para remover." };

  const lerCampo = (id: CampoShikigami) => {
    const valor = formulario.get(id);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const campos = {
    nome: lerCampo("nome"),
    pv: lerCampo("pv"),
    atributos: lerCampo("atributos"),
    combate: lerCampo("combate"),
    habilidades: lerCampo("habilidades"),
  };
  if (!removendo && (!campos.nome || camposShikigami.some(({ id, limite }) => campos[id].length > limite))) {
    return { erro: "Informe o nome e confira os limites dos campos." };
  }

  const filtro = await filtroFichaJujutsu(campanhaId, personagemId);
  if (!filtro) return { erro: "Ficha inválida." };

  for (let tentativa = 0; tentativa < 3; tentativa += 1) {
    try {
      const erro = await prisma.$transaction(async (tx) => {
        const personagem = await tx.personagem.findFirst({ where: filtro, select: { dados: true } });
        const ficha = personagem?.dados;
        if (!ficha || typeof ficha !== "object" || Array.isArray(ficha)) {
          return "Ficha indisponível.";
        }
        const desbloqueado = lerTecnicaSalva(ficha.tecnica) &&
          talentoDeShikigami(calcularProgressaoFicha(ficha).atributosTecnica);
        if (!desbloqueado) return "Desbloqueie o talento de shikigami na Ficha da Técnica.";

        const shikigamis = lerShikigamis(ficha.shikigamis);
        const atual = alvo ? shikigamis.find(({ id }) => id === alvo.id) : undefined;
        if (alvo && atual?.revisao !== alvo.revisao) {
          return "Este shikigami mudou desde que você abriu a ficha. Atualize a página para continuar.";
        }
        if (!alvo && shikigamis.length >= 30) return "A ficha comporta até 30 shikigamis.";

        const novos = removendo
          ? shikigamis.filter(({ id }) => id !== alvo?.id)
          : atual
            ? shikigamis.map((item) => item.id === atual.id
              ? { ...campos, id: atual.id, revisao: atual.revisao + 1 }
              : item)
            : [...shikigamis, { ...campos, id: randomUUID(), revisao: 0 }];

        const { count } = await tx.personagem.updateMany({
          where: filtro,
          data: { dados: { ...ficha, shikigamis: novos } },
        });
        return count === 1 ? null : "Ficha indisponível.";
      }, { isolationLevel: "Serializable" });

      if (erro) return { erro };
      revalidatePath(`/dashboard/campanhas/${campanhaId}/personagens/${personagemId}`);
      return { salvo: removendo ? "Shikigami removido." : "Shikigami salvo." };
    } catch (erro) {
      if (typeof erro === "object" && erro && "code" in erro && erro.code === "P2034") continue;
      throw erro;
    }
  }

  return { erro: "A ficha está sendo atualizada. Tente novamente." };
}
