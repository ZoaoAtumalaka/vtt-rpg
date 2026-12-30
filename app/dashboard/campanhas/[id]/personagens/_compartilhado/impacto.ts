import type { Rolagem } from "../_sistemas/jujutsu/ficha/testes-jujutsu";

export type Impacto = "Crítico" | "Desastre";

export function impacto(r: Rolagem): Impacto | null {
  const meta = r.dados;
  if (meta && typeof meta === "object" && "sistema" in meta) {
    if (meta.sistema !== "Yacidia") return null;
    if ("especial" in meta && meta.especial) {
      if (!("resultado" in meta)) return null;
      return meta.resultado === "Crítico" || meta.resultado === "Desastre" ? meta.resultado : null;
    }
  }
  if (r.livre && (!Array.isArray(meta) || meta.length !== 1)) return null;
  if ((r.faces ?? 20) !== 20) return null;
  return r.dado === 20 ? "Crítico" : r.dado === 1 ? "Desastre" : null;
}
