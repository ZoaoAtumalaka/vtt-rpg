import { atributosJujutsu, type AtributoJujutsu } from "./atributos-jujutsu";

export const origensJujutsu = [
  {
    id: "academico",
    nome: "Acadêmico",
    pericias: ["Diplomacia", "Ocultismo"],
    talento: "Aprendizado Nato",
    descricao:
      "Em um Descanso Ocupado, você pode usar a tarefa Ensinar para que um aliado aprenda temporariamente um dos seus talentos, por até um dia ou um combate/cena.",
  },
  {
    id: "artista-influenciador",
    nome: "Artista | Influenciador",
    pericias: ["Performance", "Máquinas", "Saber (Atualidades)", "Saber (Artes)"],
    talento: "Arte em Forma",
    descricao:
      "Em um Descanso Ocupado, você pode usar a tarefa Forjar. Faça um teste de Máquinas para melhorar até dois itens distintos por descanso.",
  },
  {
    id: "atleta",
    nome: "Atleta",
    pericias: ["Atletismo", "Acrobacia"],
    talento: "Corrida Espacial",
    descricao:
      "Uma ação de movimento conta como duas. Você também recebe +1 em Vigor.",
  },
  {
    id: "ex-terrorista",
    nome: "Ex-Terrorista",
    pericias: ["Ocultismo", "Sobrevivência", "Enganação"],
    talento: "Passado Obscuro",
    descricao:
      "Comece com +3 de dano amaldiçoado ou defesa amaldiçoada. Aumente em +1 um atributo de técnica à sua escolha e reduza em 1 um atributo de personagem.",
  },
  {
    id: "investigador",
    nome: "Investigador",
    pericias: ["Diplomacia", "Vontade", "Intuição"],
    talento: "Estudo e Prática",
    descricao:
      "Em uma cena de Investigação, faça um teste de perícia como se tivesse um nível de treino a mais. Você pode fazer um teste adicional com o nível de treino normal.",
  },
  {
    id: "medico",
    nome: "Médico",
    pericias: ["Medicina", "Percepção", "Sobrevivência"],
    talento: "Anos de Medicina",
    descricao:
      "Some +12 à cura em testes que envolvam cura. Você tem Vantagem em testes de recuperação de aliados com rasgos.",
  },
  {
    id: "mendigo",
    nome: "Mendigo",
    pericias: ["Roubo", "Furtividade", "Sobrevivência"],
    talento: "Ponto Cego da Sociedade",
    descricao:
      "Em ambientes urbanos, você tem Vantagem constante em testes de Furtividade e Roubo. Você também recebe +1 em Agilidade.",
  },
  {
    id: "mercador-colecionista",
    nome: "Mercador | Colecionista",
    pericias: ["Diplomacia", "Percepção", "Enganação", "Roubo"],
    talento: "Contrabando Amaldiçoado",
    descricao:
      "Comece com um item amaldiçoado ligado à sua alma, que não pode ser danificado nem perdido. Escolha um item do sistema ou crie um com um poder próprio dentro do balanceamento.",
  },
  {
    id: "policial-mercenario",
    nome: "Policial | Mercenário",
    pericias: ["Intimidação", "Atletismo", "Sobrevivência", "Saber (Táticas)"],
    talento: "Profissional do Dia a Dia",
    descricao:
      "Receba +3 de dano físico ou defesa física. Aumente em +1 um atributo de personagem e reduza em 1 um atributo de técnica.",
  },
  {
    id: "figura-religiosa",
    nome: "Figura Religiosa",
    pericias: ["Ocultismo", "Percepção", "Saber (Humanas)"],
    talento: "Guia Espiritual",
    descricao:
      "Você pode usar Saber (Humanas) no lugar de Diplomacia, Enganação e Intimidação. Seu limite de Votos Vinculativos passa a ser 5.",
  },
  {
    id: "trabalhador",
    nome: "Trabalhador",
    pericias: ["Máquinas", "Furtividade"],
    talento: "Queima de Neurônios",
    descricao:
      "Escolha uma perícia treinada. Você perde o treino nela até o próximo descanso e pode usar o bônus de treinamento dela em até três testes à sua escolha.",
  },
  {
    id: "experimento",
    nome: "Experimento",
    pericias: ["Fortitude", "Vontade", "Ocultismo"],
    talento: "Corpo Calibrado",
    descricao:
      "Em um Descanso Ocupado, aumente em um nível o treino de uma perícia treinada, até Mestre, e reduza em um nível o treino de outra. Os efeitos duram até o próximo descanso.",
  },
  {
    id: "herdeiro",
    nome: "Herdeiro",
    pericias: ["Ocultismo", "Diplomacia"],
    talento: "Herança Amaldiçoada",
    descricao:
      "Escolha uma habilidade da sua técnica como Assinatura Principal para reduzir seu custo em 1 PEA, até o mínimo de 1 PEA. Você também pode optar por criar uma habilidade de técnica extra no lugar da assinatura.",
  },
  {
    id: "aberracao",
    nome: "Aberração",
    pericias: ["Intimidação", "Percepção", "Sobrevivência"],
    talento: "Anatomia Errada",
    descricao:
      "Você tem uma arma natural leve, de d6, que ocupa 0 Espaço e aumenta o dano desarmado. Tem Vantagem em Derrubar e Escapar. Diante de pessoas comuns, tem Desvantagem em Diplomacia e Vantagem em Intimidação.",
  },
];

type OpcaoOrigem = { valor: string; nome: string };

type CampoOrigem = {
  id: string;
  rotulo: string;
  opcoes?: readonly OpcaoOrigem[];
};

type OrigemJujutsu = (typeof origensJujutsu)[number];
type EscolhasOrigem = Record<string, string>;

const opcoes = (...nomes: string[]): OpcaoOrigem[] =>
  nomes.map((nome) => ({ valor: nome, nome }));

const campoSaber: CampoOrigem = {
  id: "saber",
  rotulo: "Área de Saber",
  opcoes: opcoes("Artes", "Atualidades", "Exatas", "Humanas", "Táticas"),
};

const atributosPersonagem = atributosJujutsu.map(({ id, nome }) => ({
  valor: id,
  nome,
}));

const atributosTecnica = opcoes(
  "Liberação",
  "Shikigamis",
  "Barreiras",
  "Anti-Domínio",
  "Energia Positiva",
);

const camposPorOrigem: Readonly<Partial<Record<string, readonly CampoOrigem[]>>> = {
  academico: [campoSaber],
  trabalhador: [campoSaber],
  herdeiro: [
    campoSaber,
    {
      id: "heranca",
      rotulo: "Benefício da Herança Amaldiçoada",
      opcoes: opcoes("Assinatura Principal", "Habilidade extra"),
    },
  ],
  atleta: [
    {
      id: "pericia",
      rotulo: "Perícia treinada adicional",
      opcoes: opcoes("Reflexos", "Fortitude"),
    },
  ],
  "ex-terrorista": [
    {
      id: "combate",
      rotulo: "Bônus de +3",
      opcoes: opcoes("Dano amaldiçoado", "Defesa amaldiçoada"),
    },
    {
      id: "atributoTecnica",
      rotulo: "Atributo de técnica que recebe +1",
      opcoes: atributosTecnica,
    },
    {
      id: "atributoPersonagem",
      rotulo: "Atributo de personagem que recebe −1",
      opcoes: atributosPersonagem,
    },
  ],
  "policial-mercenario": [
    {
      id: "combate",
      rotulo: "Bônus de +3",
      opcoes: opcoes("Dano físico", "Defesa física"),
    },
    {
      id: "atributoPersonagem",
      rotulo: "Atributo de personagem que recebe +1",
      opcoes: atributosPersonagem,
    },
    {
      id: "atributoTecnica",
      rotulo: "Atributo de técnica que recebe −1",
      opcoes: atributosTecnica,
    },
  ],
  "mercador-colecionista": [
    {
      id: "tipoItem",
      rotulo: "Como você obteve o item?",
      opcoes: opcoes("Escolhi um item do sistema", "Criei um item"),
    },
    {
      id: "item",
      rotulo: "Nome do item amaldiçoado",
    },
  ],
};

export function camposDaOrigem(origemId: string): readonly CampoOrigem[] {
  return camposPorOrigem[origemId] ?? [];
}

export function lerEscolhasOrigem(
  origemId: string,
  ler: (id: string) => unknown,
): EscolhasOrigem | null {
  const escolhas: EscolhasOrigem = {};

  for (const campo of camposDaOrigem(origemId)) {
    const recebido = ler(campo.id);
    const valor = typeof recebido === "string" ? recebido.trim() : "";

    if (
      !valor ||
      (campo.opcoes
        ? !campo.opcoes.some((opcao) => opcao.valor === valor)
        : valor.length > 120)
    ) {
      return null;
    }

    escolhas[campo.id] = valor;
  }

  return escolhas;
}

export function periciasDaOrigem(
  origem: OrigemJujutsu,
  escolhas: EscolhasOrigem | null,
) {
  const pericias = [...origem.pericias];

  if (escolhas?.saber) pericias.push(`Saber (${escolhas.saber})`);
  if (escolhas?.pericia) pericias.push(escolhas.pericia);

  return pericias;
}

export function bonusDaOrigem(
  origemId: string,
  atributoId: AtributoJujutsu,
  escolhas: EscolhasOrigem | null,
) {
  if (origemId === "atleta" && atributoId === "vigor") return 1;
  if (origemId === "mendigo" && atributoId === "agilidade") return 1;

  if (escolhas?.atributoPersonagem === atributoId) {
    if (origemId === "ex-terrorista") return -1;
    if (origemId === "policial-mercenario") return 1;
  }

  return 0;
}

export function resumoEscolhasOrigem(
  origemId: string,
  escolhas: EscolhasOrigem | null,
) {
  if (!escolhas) return [];

  return camposDaOrigem(origemId).map(({ id, rotulo, opcoes }) => {
    const valor = escolhas[id];
    const nome = opcoes?.find((opcao) => opcao.valor === valor)?.nome ?? valor;

    return { id, rotulo, nome };
  });
}