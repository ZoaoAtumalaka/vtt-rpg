import { createHmac, timingSafeEqual } from "node:crypto";
import { atributos, lerDistribuicao } from "./rolar-atributos";

type Contexto = { campanhaId: string; usuarioId: string };
export function assinarAtributo(contexto: Contexto, indice: number, dados: number[], segredo: string) {
  return createHmac("sha256", segredo).update(JSON.stringify(["yacidia:atributos:v2", contexto.campanhaId, contexto.usuarioId, indice, dados])).digest("hex");
}

export function validarAtributos(formulario: FormData, contexto: Contexto, segredo: string) {
  try {
    const ler = (campo: string, limite: number) => {
      const valor = formulario.get(campo);
      if (typeof valor !== "string" || valor.length > limite) return null;
      return JSON.parse(valor);
    };
    const dados = ler("rolagens", 180), distribuicao = ler("distribuicao", 180), tokens = ler("atributosComprovantes", 500);
    if (!lerDistribuicao(dados, distribuicao) || !Array.isArray(tokens) || tokens.length !== atributos.length) return false;
    return tokens.every((token, indice) => typeof token === "string" && /^[a-f0-9]{64}$/.test(token) &&
      timingSafeEqual(Buffer.from(token, "hex"), Buffer.from(assinarAtributo(contexto, indice, dados[indice], segredo), "hex")));
  } catch { return false; }
}
