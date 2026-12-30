import "server-only";

import { createClient } from "@supabase/supabase-js";
import { ladoMaximoRetrato, limiteRetrato } from "./retrato-personagem";

function bucketRetratos() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Credenciais do Storage de retratos ausentes.");

  return createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }).storage.from("retratos-personagens");
}

function caminhoRetrato(campanhaId: string, personagemId: string, retratoId: string) {
  return `${campanhaId}/${personagemId}/${retratoId}.webp`;
}

export async function salvarRetrato(
  campanhaId: string,
  personagemId: string,
  retratoId: string,
  arquivo: File,
) {
  const { error } = await bucketRetratos().upload(
    caminhoRetrato(campanhaId, personagemId, retratoId),
    arquivo,
    { upsert: false, contentType: "image/webp" },
  );
  if (error) throw error;
}

export async function apagarRetrato(campanhaId: string, personagemId: string, id: string) {
  try {
    const { error } = await bucketRetratos().remove([caminhoRetrato(campanhaId, personagemId, id)]);
    if (error) throw error;
  } catch (erro) {
    console.warn("Falha ao limpar o retrato do personagem.", erro);
  }
}

export async function baixarRetrato(campanhaId: string, personagemId: string, id: string) {
  const { data, error } = await bucketRetratos().download(caminhoRetrato(campanhaId, personagemId, id));
  return error ? null : data;
}

export async function validarRetrato(arquivo: File, arteCampanha: boolean | "mesa" = false) {
  if (arquivo.type !== "image/webp" || arquivo.size < 25 || arquivo.size > (arteCampanha === "mesa" ? 3670016 : arteCampanha ? 300 * 1024 : limiteRetrato)) {
    return false;
  }

  const imagem = Buffer.from(await arquivo.arrayBuffer());
  if (
    imagem.toString("ascii", 0, 4) !== "RIFF" ||
    imagem.readUInt32LE(4) + 8 !== imagem.length ||
    imagem.toString("ascii", 8, 12) !== "WEBP"
  ) return false;

  let quadro: { largura: number; altura: number } | undefined;
  let tela: { largura: number; altura: number } | undefined;
  let posicao = 12;
  while (posicao + 8 <= imagem.length) {
    const tipo = imagem.toString("ascii", posicao, posicao + 4);
    const tamanho = imagem.readUInt32LE(posicao + 4);
    const inicio = posicao + 8;
    posicao = inicio + tamanho + (tamanho % 2);
    if (posicao > imagem.length || tipo === "ANIM" || tipo === "ANMF") return false;

    if (tipo === "VP8X") {
      if (tamanho !== 10 || tela || (imagem[inicio] & 2) !== 0) return false;
      tela = {
        largura: 1 + imagem.readUIntLE(inicio + 4, 3),
        altura: 1 + imagem.readUIntLE(inicio + 7, 3),
      };
    } else if (tipo === "VP8 ") {
      if (quadro || tamanho < 10 || (imagem[inicio] & 1) !== 0 ||
          imagem.readUIntLE(inicio + 3, 3) !== 0x2a019d) return false;
      quadro = {
        largura: imagem.readUInt16LE(inicio + 6) & 0x3fff,
        altura: imagem.readUInt16LE(inicio + 8) & 0x3fff,
      };
    } else if (tipo === "VP8L") {
      if (quadro || tamanho < 5 || imagem[inicio] !== 0x2f) return false;
      const bits = imagem.readUInt32LE(inicio + 1);
      quadro = { largura: (bits & 0x3fff) + 1, altura: ((bits >>> 14) & 0x3fff) + 1 };
    }
  }

  return Boolean(
    posicao === imagem.length && quadro && quadro.largura > 0 &&
    (arteCampanha ? quadro.altura > 0 && Math.max(quadro.largura, quadro.altura) <= (arteCampanha === "mesa" ? 4096 : 1600) : quadro.largura === quadro.altura && quadro.largura <= ladoMaximoRetrato) &&
    (!tela || (tela.largura === quadro.largura && tela.altura === quadro.altura)),
  );
}
