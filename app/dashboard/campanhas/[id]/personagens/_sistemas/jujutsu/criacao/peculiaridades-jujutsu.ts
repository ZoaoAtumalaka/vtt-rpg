import { atributosJujutsu } from "./atributos-jujutsu";

export const peculiaridadesJujutsu = [
  {
    id: "restricao-celestial",
    nome: "Restrição Celestial",
    requisitos: "Humano",
    descricao: "Recebe +1 em três atributos diferentes e treina três perícias extras. Usa Pontos de Energia (PE) e uma arte marcial no lugar da técnica amaldiçoada. Seus atributos de técnica ficam em zero. Barreiras e acertos garantidos de domínio não a afetam.",
    indisponivel: null,
  },
  {
    id: "hospedeiro",
    nome: "Hospedeiro",
    requisitos: "Humano",
    descricao: "Divide o corpo com outra alma. A influência sobe ao ficar Abalado, sofrer um Rasgo ou perder PD. Com influência 5, pode gastar 1 ação para passar o controle por 4 rodadas. O hóspede usa as próprias habilidades e recebe +1 dado em testes de ataque. Depois, zere a influência e perca 1 PD. Fora de combate, pode negociar um favor com Emoção (DT 12 ou maior).",
    indisponivel: null,
  },
  {
    id: "feiticeiro-reencarnado",
    nome: "Feiticeiro Reencarnado",
    requisitos: "Humano, Mestiço ou Corpo Amaldiçoado · nível 6",
    descricao: "Usa uma habilidade de outra era escolhida com o mestre, ao custo de sofrer um Rasgo após o combate. Ao sofrer um Rasgo, a alma original pode retomar o controle por uma rodada.",
    indisponivel: "A criação atual começa no nível 1.",
  },
  {
    id: "mundano",
    nome: "Mundano",
    requisitos: "Humano · nível 0",
    descricao: "Começa com +2, +1, −1 e −2 nos atributos, sem energia amaldiçoada, com origem e pré-estilo. A Descoberta libera a Ficha da Técnica ao chegar ao nível 1.",
    indisponivel: "Os pré-estilos estão em desenvolvimento no manual.",
  },
] as const;

export function lerPeculiaridade(id: unknown) {
  return peculiaridadesJujutsu.find((opcao) => opcao.id === id);
}

export function lerAtributosDaRestricao(valores: unknown) {
  if (!Array.isArray(valores)) return [];
  return atributosJujutsu.map(({ id }) => id).filter((id) => valores.includes(id));
}
