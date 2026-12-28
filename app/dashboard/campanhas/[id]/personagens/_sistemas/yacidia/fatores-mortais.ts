import { usaFatores, type FichaStatus } from "./status";

export const fatoresMortais = [
  { nome: "Determinação", efeito: "Impede que o teste tenha um resultado de desastre, não importa quantos dados sejam rolados." },
  { nome: "Adaptação", efeito: "+1d6 em testes de reação contra ataques cujo dano ou efeito você já sofreu." },
  { nome: "Motivação", efeito: "+1d8 no próximo teste que você escolher." },
  { nome: "Disciplina", efeito: "+2 para cada vez que falhou em testes no combate ou cena. Os acúmulos são gastos no uso." },
  { nome: "Sorte", efeito: "Até o fim da cena, as margens de crítico e de desastre aumentam em 2." },
  { nome: "Talento", efeito: "Vantagem em testes sem perícia até o fim do combate ou cena." },
  { nome: "Obsessão", efeito: "Force até 3 vezes um mesmo teste; a cada vez, os dados de bônus caem um passo." },
] as const;

export const ultimoFatorUsado = "Último fator mortal usado";

// A motivação já tem barra própria: os dois lugares usam o mesmo valor.
export function chaveDoFator(nome: string) {
  return nome === "Motivação" ? "Fator de motivação" : `Fator mortal · ${nome}`;
}

export function alterarFatorMortal(ficha: FichaStatus, nome: unknown, operacao: unknown) {
  if (!usaFatores(ficha)) throw new Error("Os fatores mortais são exclusivos de personagens sem técnica de assinatura.");
  const fator = fatoresMortais.find(item => item.nome === nome);
  if (!fator || (operacao !== "ganhar" && operacao !== "remover" && operacao !== "usar")) throw new Error("Ajuste de fator inválido.");
  const chave = chaveDoFator(fator.nome);
  const atual = Number(ficha[chave] || 0);
  if (operacao !== "ganhar" && atual < 1) throw new Error("Você não tem pontos deste fator.");
  if (operacao === "usar") {
    if (ficha[ultimoFatorUsado] === fator.nome) throw new Error("Não é possível usar o mesmo fator duas vezes seguidas.");
    ficha[ultimoFatorUsado] = fator.nome;
  }
  ficha[chave] = String(atual + (operacao === "ganhar" ? 1 : -1));
}
