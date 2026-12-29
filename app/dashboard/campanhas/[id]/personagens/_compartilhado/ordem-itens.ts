export function moverVisivel<T>(itens: T[], visiveis: T[], de: number, para: number) {
  if (de === para || !visiveis[de] || !visiveis[para]) return itens;
  const ordem = [...visiveis];
  ordem.splice(para, 0, ...ordem.splice(de, 1));
  const conjunto = new Set(visiveis);
  let i = 0;
  return itens.map(item => conjunto.has(item) ? ordem[i++] : item);
}
