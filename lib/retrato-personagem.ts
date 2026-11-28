export const limiteRetrato = 100 * 1024;
export const ladoMaximoRetrato = 512;

export const formatoIdRetrato = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function lerIdRetrato(dados: unknown) {
  if (!dados || typeof dados !== "object" || !("retratoId" in dados)) {
    return null;
  }

  const id = dados.retratoId;
  return typeof id === "string" && formatoIdRetrato.test(id) ? id : null;
}

export function urlRetrato(campanhaId: string, personagemId: string, retratoId: string) {
  return `/dashboard/campanhas/${campanhaId}/personagens/${personagemId}/retrato?v=${retratoId}`;
}
