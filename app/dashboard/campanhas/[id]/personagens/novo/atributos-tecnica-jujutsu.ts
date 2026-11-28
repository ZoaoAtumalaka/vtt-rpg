import {
  motivoBloqueioTalentoInicial,
  type TalentoJujutsu,
} from "./estilos-jujutsu";

export const atributosTecnicaJujutsu = [
  { id: "liberacao", nome: "Liberação" },
  { id: "shikigamis", nome: "Shikigamis" },
  { id: "barreiras", nome: "Barreiras" },
  { id: "anti-dominio", nome: "Anti-Domínio" },
  { id: "energia-positiva", nome: "Energia Positiva" },
] as const;

export type AtributoTecnicaJujutsu = (typeof atributosTecnicaJujutsu)[number]["id"];
export type ValoresTecnica = Record<AtributoTecnicaJujutsu, number>;

export type TecnicaJujutsu = {
  nome: string;
  conceito: string;
  atributosBase: ValoresTecnica;
  habilidades: string;
  votos: string;
};

export const pontosTecnicaIniciais = 5;
export const limiteAtributoTecnicaInicial = 3;

export const atributosTecnicaZerados: ValoresTecnica = {
  liberacao: 0,
  shikigamis: 0,
  barreiras: 0,
  "anti-dominio": 0,
  "energia-positiva": 0,
};

export function bonusDaOrigemNaTecnica(
  origemId: string,
  atributoId: AtributoTecnicaJujutsu,
  escolhas: Record<string, string> | null,
) {
  const atributo = atributosTecnicaJujutsu.find(({ id }) => id === atributoId);
  if (escolhas?.atributoTecnica !== atributo?.nome) return 0;
  if (origemId === "ex-terrorista") return 1;
  if (origemId === "policial-mercenario") return -1;
  return 0;
}

export function calcularAtributosTecnica(
  base: ValoresTecnica,
  origemId: string,
  escolhas: Record<string, string> | null,
) {
  const valores = { ...base };
  for (const { id } of atributosTecnicaJujutsu) {
    valores[id] += bonusDaOrigemNaTecnica(origemId, id, escolhas);
  }
  return valores;
}

export function pontosUsadosNaTecnica(base: ValoresTecnica) {
  return atributosTecnicaJujutsu.reduce((total, { id }) => total + base[id], 0);
}

export function validarAtributosTecnica(
  base: ValoresTecnica,
  origemId: string,
  escolhas: Record<string, string> | null,
) {
  if (pontosUsadosNaTecnica(base) !== pontosTecnicaIniciais) {
    return "Distribua exatamente 5 pontos base de técnica.";
  }

  const finais = calcularAtributosTecnica(base, origemId, escolhas);

  for (const { id, nome } of atributosTecnicaJujutsu) {
    if (!Number.isInteger(base[id]) || base[id] < 0 || base[id] > 3) {
      return `O valor base de ${nome} precisa estar entre 0 e 3.`;
    }
    if (finais[id] < 0 || finais[id] > limiteAtributoTecnicaInicial) {
      return `${nome} precisa ficar entre 0 e +3 contando o ajuste de origem.`;
    }
  }

  return null;
}

function comoObjeto(valor: unknown): Record<string, unknown> | null {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

export function lerTecnicaSalva(valor: unknown): TecnicaJujutsu | null {
  const dados = comoObjeto(valor);
  if (!dados) return null;
  const baseSalva = comoObjeto(dados.atributosBase);

  if (
    !baseSalva ||
    typeof dados.nome !== "string" ||
    typeof dados.conceito !== "string" ||
    typeof dados.habilidades !== "string" ||
    typeof dados.votos !== "string"
  ) {
    return null;
  }

  const atributosBase = { ...atributosTecnicaZerados };
  for (const { id } of atributosTecnicaJujutsu) {
    const valorBase = baseSalva[id];
    if (typeof valorBase !== "number" || !Number.isInteger(valorBase)) return null;
    atributosBase[id] = valorBase;
  }

  return {
    nome: dados.nome,
    conceito: dados.conceito,
    atributosBase,
    habilidades: dados.habilidades,
    votos: dados.votos,
  };
}

export function motivoBloqueioComTecnica(
  talento: TalentoJujutsu,
  pericias: Parameters<typeof motivoBloqueioTalentoInicial>[1],
  atributosFeiticeiro: Parameters<typeof motivoBloqueioTalentoInicial>[2],
  atributosTecnica: ValoresTecnica,
) {
  const requisito = talento.requisito;
  if (
    talento.nivelMinimo === 1 &&
    requisito?.tipo === "atributoTecnica" &&
    atributosTecnica[requisito.id] >= requisito.minimo
  ) {
    return null;
  }

  return motivoBloqueioTalentoInicial(talento, pericias, atributosFeiticeiro);
}

type TalentoTecnica = { minimo: number; nome: string; descricao: string };

const talentosPorAtributo: Record<AtributoTecnicaJujutsu, TalentoTecnica[]> = {
  liberacao: [
    { minimo: 1, nome: "Canalização Amaldiçoada", descricao: "Gaste 2 PEA e 1 ação para imbuir seu próximo ataque. Ele se torna amaldiçoado e ganha 1 dado de dano. Você também pode imbuir objetos e locais." },
    { minimo: 3, nome: "Fortificação", descricao: "Gaste 4 PEA ao defender com Bloqueio para aumentar em 15% a negação de dano." },
    { minimo: 5, nome: "Liberação Negra", descricao: "Ao realizar um Flash Negro, entre na Zona por 4 turnos. A cada turno, recupere 8 PV e 8 PEA e ganhe +2 nos testes." },
  ],
  shikigamis: [
    { minimo: 1, nome: "Controle de Shikigami Menor", descricao: "Você pode controlar um Shikigami Menor." },
    { minimo: 4, nome: "Controle de Shikigami Maior", descricao: "Você pode controlar um Shikigami Maior." },
    { minimo: 6, nome: "Controle de Shikigami Divino", descricao: "Escolha um de seus shikigamis. Ele ganha +4 em um atributo à sua escolha, vida dobrada, +10 em ataques e defesas e 1 talento extra." },
  ],
  barreiras: [
    { minimo: 1, nome: "Barreira Simples", descricao: "Domo protetor de 8 metros, DT 15 para romper. Custa 4 PEA para ativar e 2 PEA por turno para manter." },
    { minimo: 2, nome: "Cortina", descricao: "Cúpula de 30 metros que oculta a operação de não feiticeiros e revela maldições no interior. DT 18 para romper, 6 PEA para ativar e 3 por turno para manter." },
    { minimo: 4, nome: "Expansão de Domínio Não-Letal", descricao: "Domínio de 15 metros com uma regra definida com o mestre. Custa 10 PEA para ativar e 4 por turno para manter." },
    { minimo: 6, nome: "Expansão de Domínio Letal", descricao: "Domínio de 20 metros com acerto garantido e regra própria. Custa 20 PEA para ativar e 7 por turno para manter." },
  ],
  "anti-dominio": [
    { minimo: 1, nome: "Domínio Simples", descricao: "Cancela o acerto garantido e a regra de um domínio, forçando testes de Vontade do atacante. Você não usa técnica enquanto ativo. 5 metros, DT 15, 4 PEA para ativar e 1 por turno." },
    { minimo: 3, nome: "Domínio Simples: Saque Rápido", descricao: "Você pode usar sua técnica e acerta automaticamente adversários ao entrarem no domínio. 10 metros, DT 17, 6 PEA para ativar e 1 por turno." },
  ],
  "energia-positiva": [
    { minimo: 1, nome: "Reversão da Cura Externa", descricao: "Gaste 1 ação e 2 PEA a cada 1d8 de cura em um alvo, com gasto de PEA limitado pelo seu nível." },
    { minimo: 3, nome: "Reversão da Cura Própria", descricao: "Gaste 1 ação e 3 PEA a cada 1d8 de cura em si mesmo, sem teto de gasto próprio desse talento." },
    { minimo: 5, nome: "Reversão de Técnica", descricao: "Crie uma habilidade inversa à sua técnica. Ela não conta no limite de habilidades." },
  ],
};

export function talentosDaTecnica(valores: ValoresTecnica) {
  return atributosTecnicaJujutsu.flatMap(({ id, nome }) => {
    const talento = [...talentosPorAtributo[id]].reverse().find(
      (opcao) => valores[id] >= opcao.minimo,
    );
    return talento ? [{ atributo: nome, ...talento }] : [];
  });
}

export function limiteInicialDeHabilidades(
  origemId: string,
  escolhas: Record<string, string> | null,
) {
  return origemId === "herdeiro" && escolhas?.heranca === "Habilidade extra" ? 2 : 1;
}