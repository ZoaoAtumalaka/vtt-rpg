import { createHmac, timingSafeEqual } from "node:crypto";
import { conferirVida, dadosVida, type FichaStatus, type RolagemVida } from "./status";

// Vincula os dados sorteados ao jogador, campanha e regra de Vida. O navegador
// não pode alterar os resultados, e o salvamento nunca lança os dados de novo.
type Contexto = { campanhaId: string; usuarioId: string };
const assinar = (conteudo: string, segredo: string) =>
  createHmac("sha256", segredo).update("yacidia:vida:v1:").update(conteudo).digest("hex");

export function emitirComprovante(ficha: FichaStatus, vida: RolagemVida, contexto: Contexto, segredo: string) {
  const conteudo = Buffer.from(JSON.stringify({ ...contexto, regra: dadosVida(ficha), vida })).toString("base64url");
  return conteudo + "." + assinar(conteudo, segredo);
}

export function validarComprovante(ficha: FichaStatus, token: unknown, contexto: Contexto, segredo: string) {
  if (typeof token !== "string" || token.length > 4096) return null;
  const [conteudo, assinatura, sobra] = token.split(".");
  if (!conteudo || !assinatura || sobra !== undefined || !/^[a-f0-9]{64}$/.test(assinatura)) return null;
  if (!timingSafeEqual(Buffer.from(assinatura, "hex"), Buffer.from(assinar(conteudo, segredo), "hex"))) return null;
  try {
    const dado = JSON.parse(Buffer.from(conteudo, "base64url").toString("utf8"));
    if (dado.campanhaId !== contexto.campanhaId || dado.usuarioId !== contexto.usuarioId ||
      JSON.stringify(dado.regra) !== JSON.stringify(dadosVida(ficha))) return null;
    return conferirVida(ficha, dado.vida);
  } catch { return null; }
}
