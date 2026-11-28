export function personagemEstaMorto(dados: unknown) {
  return Boolean(
    dados &&
    typeof dados === "object" &&
    "mortoEm" in dados &&
    typeof dados.mortoEm === "string" &&
    dados.mortoEm.length > 0,
  );
}
