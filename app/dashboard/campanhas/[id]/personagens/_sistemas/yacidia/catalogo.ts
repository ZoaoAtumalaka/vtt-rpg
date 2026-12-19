type Maestrias = Readonly<Record<string, number>>;

type Antecedente = {
  nome: string;
  pericias: Maestrias;
  classes: readonly string[];
  legado?: string;
  itens?: string;
  nota?: string;
};

export const antecedentes: readonly Antecedente[] = [
  { nome: "Indígena / Nativo / Caçador", pericias: { Conhecimento: 2, Sobrevivência: 1 }, classes: ["Atirador", "Tropeiro", "Larápio"], legado: "O predador indomável", itens: "Bestiário e uma escolha entre lança, arco e flecha ou machado tribal curto." },
  { nome: "Policial / Militar", pericias: { Sagacidade: 2, Atletismo: 1 }, classes: ["Atirador", "Guerreiro"], legado: "Sangue por justiça", itens: "Escolha entre escopeta, dois revólveres ou rifle de caça." },
  { nome: "Médico", pericias: { Sobrevivência: 2, Conhecimento: 1 }, classes: ["Santo", "Alquimista"], legado: "O santíssimo dever", itens: "Kit médico e cinco chás de louro." },
  { nome: "Ladrão / Assassino / Mercenário", pericias: { Furtividade: 1, Carisma: 1 }, classes: ["Atirador", "Larápio"], legado: "A maior riqueza de todas", itens: "Kit de arrombamento e duas adagas serrilhadas." },
  { nome: "Mendigo / Vagabundo", pericias: { Furtividade: 1, Sagacidade: 2 }, classes: ["Bardo", "Larápio"], legado: "A gratificação da jornada" },
  { nome: "Crente", pericias: { Espiritualidade: 1, Conhecimento: 1, Sagacidade: 1 }, classes: ["Santo", "Exorcista"], legado: "A prova de fé", itens: "Artefato sagrado e água benta." },
  { nome: "Viajante", pericias: { Sagacidade: 2, Sobrevivência: 1 }, classes: ["Tropeiro", "Eremita"], legado: "A gratificação da jornada", itens: "Kit de aventureiro e mapas locais." },
  { nome: "Mago", pericias: { Arcanismo: 1, Sagacidade: 1 }, classes: ["Exorcista", "Mestre de feitiços"], legado: "O segredo por trás da trama", itens: "Grimório de rituais, componentes místicos e óculos escuros." },
  { nome: "Nobre / Rico", pericias: { Carisma: 2 }, classes: ["Bardo", "Inventor"], legado: "Glória e talento" },
  { nome: "Pescador / Marinheiro", pericias: { Conhecimento: 1, Sagacidade: 2 }, classes: ["Guerreiro", "Eremita"], legado: "A paz das águas" },
  { nome: "Bruxo", pericias: { Arcanismo: 1, Espiritualidade: 1, Carisma: 1 }, classes: ["Santo", "Alquimista", "Mestre de feitiços"], legado: "As correntes do arcano" },
  { nome: "Amaldiçoado / Mutante", pericias: {}, classes: ["Tropeiro", "Exorcista"], legado: "O sacrilégio do atormentado", nota: "As perícias, habilidades e fraquezas dependem da maldição ou mutação. Combine com o mestre." },
  { nome: "Herói do povo / Vigilante", pericias: { Performance: 1, Acrobacia: 1 }, classes: ["Tropeiro", "Larápio"], legado: "A suprema responsabilidade" },
  { nome: "Cientista / Pesquisador", pericias: { Conhecimento: 2 }, classes: ["Inventor", "Alquimista"], legado: "Glória e talento" },
  { nome: "Artista / Celebridade", pericias: { Performance: 1, Carisma: 1 }, classes: ["Bardo", "Mestre de feitiços"], legado: "Glória e talento" },
  { nome: "Apostador", pericias: {}, classes: [], nota: "Gambito do apostador. Recebe uma moeda do gambito por dia." },
  { nome: "Agente do destino", pericias: { Sagacidade: 2, Arcanismo: 1 }, classes: ["Tropeiro", "Mestre de feitiços"], legado: "O segredo da trama" },
];

export const legados = [
  ...new Set(antecedentes.flatMap(opcao => opcao.legado ? [opcao.legado] : [])),
  "Ambicioso",
];

export const dadosClasses = {
  Atirador: { vida: 1, pericias: { Mira: 1, Acrobacia: 1 }, descricao: "Treinado para eliminar alvos à distância. Especializa-se em combate com armas de fogo e na precisão de seus disparos." },
  Inventor: { vida: 3, pericias: { Performance: 1, Sagacidade: 1 }, descricao: "Cria e aprimora artefatos, da forja tradicional à tecnologia a vapor e à eletricidade. Traz versatilidade e apoio ao grupo e recebe +2 de Mente base." },
  Larápio: { vida: 2, pericias: { Furtividade: 1, Carisma: 1 }, descricao: "Usa agilidade e furtividade para surpreender e eliminar alvos com rapidez. Sua especialidade são as emboscadas." },
  Guerreiro: { vida: 3, pericias: { Atletismo: 1, Intimidação: 1 }, descricao: "Mestre do combate, especialmente corpo a corpo. Sua capacidade física e suas técnicas de defesa ajudam a sustentar a linha de frente da equipe." },
  Tropeiro: { vida: 2, pericias: { Acrobacia: 1, Sobrevivência: 1, Sagacidade: 1, Conhecimento: 2 }, descricao: "Tem experiência em explorar a natureza e lidar com criaturas. Seu treinamento variado permite ajudar o grupo em diferentes situações." },
  Eremita: { vida: 3, pericias: { Sagacidade: 1, Atletismo: 1 }, descricao: "Treina corpo, mente e espírito em busca de iluminação. É especialmente preparado para duelos e combate desarmado." },
  Santo: { vida: 1, pericias: { Sobrevivência: 1, Espiritualidade: 1 }, descricao: "Manifesta poderes divinos pela força de sua fé. Ampara os aliados e usa essa mesma conexão para punir inimigos." },
  Exorcista: { vida: 3, pericias: { Sagacidade: 2, Espiritualidade: 1 }, descricao: "Caça demônios, fantasmas e outras entidades, seja por convicção ou vingança. Usa o conhecimento sobre os inimigos para lutar de forma estratégica." },
  Bardo: { vida: 2, pericias: { Sagacidade: 1, Performance: 1, Sobrevivência: 1 }, descricao: "Canaliza o arcano pela música e transforma a arte em magia. Suas apresentações ajudam o grupo em descanso e em combate." },
  Alquimista: { vida: 1, pericias: { Alquimia: 1, Sobrevivência: 1 }, descricao: "Estuda o arcano de forma racional e usa artefatos e fórmulas para produzir poções e elixires." },
  "Mestre de feitiços": { vida: 1, pericias: { Arcanismo: 1, Conhecimento: 1, Sagacidade: 1 }, descricao: "Especialista em conjuração, combina estudo e improviso para desenvolver a própria magia. Exige uma técnica de assinatura." },
} satisfies Record<string, { vida: number; pericias: Maestrias; descricao: string }>;

export const dadosFuncoes = {
  Combatente: {
    descricao: "Mantém a pressão ofensiva e concentra dano em poucas ações.",
    habilidades: [
      { nivel: 2, nome: "Ímpeto sanguinário", efeito: "Uma vez a cada duas rodadas, um ataque pode aplicar Confusão, Amedrontar ou Vulnerabilidade por uma rodada." },
      { nivel: 6, nome: "Especialização do assassino", efeito: "Escolha uma arma favorita. Seus ataques com ela melhoram os dados de dano em um passo e não têm limite de ativação da passiva de dano." },
    ],
  },
  Tanque: {
    descricao: "Protege a linha de frente. Recebe +1d12 de Vida máxima por nível.",
    habilidades: [
      { nivel: 2, nome: "Reflexos aguçados", efeito: "Duas reações extras de bloqueio por rodada. Pode usá-las para proteger aliados dentro de 3 m." },
      { nivel: 6, nome: "Inabalável", efeito: "Ao passar num teste de Resiliência enquanto estiver morrendo, volta com 1 PV. Se cair três vezes usando isso no mesmo combate, morre ao fim dele." },
    ],
  },
  Suporte: {
    descricao: "Cura e protege aliados e ajuda o grupo a causar dano.",
    habilidades: [
      { nivel: 2, nome: "Adrenalina do salvador", efeito: "Curar ou conceder um efeito positivo dá ao aliado +1d4 no próximo teste. O bônus da mesma pessoa não acumula." },
      { nivel: 6, nome: "Heroísmo lendário", efeito: "Recebe vantagem em testes de suporte para aliados em combate." },
    ],
  },
} as const;

export const dadosRacas = {
  Humano: { id: "humano", descricao: "+2 em um atributo à escolha. Vida por nível de 2d6 + Resiliência." },
  Goblin: { id: "goblin", descricao: "Avalia itens e seu valor mágico por instinto. Vida por nível de 2d4 + Resiliência." },
  Fada: { id: "fada", descricao: "Voo, magia feérica e +6 de Movimento. Vida por nível de 2d4 + Resiliência." },
  Construto: { id: "construto", descricao: "+2 de Resiliência base e um traço ligado ao tipo de construto. Vida por nível de 2d10 + Resiliência." },
  Karáwara: { id: "karawara", descricao: "Escolha um animal para definir traços, atributos, perícia e dados de Vida." },
  "Elfo negro": { id: "elfo-negro", descricao: "+4 em um atributo à escolha e Brasa zero. Vida por nível de 2d8 + Resiliência." },
  "Elfo branco": { id: "elfo-branco", descricao: "+2 de Agilidade base e custo de Brasa reduzido. Vida por nível de 2d6 + Resiliência." },
  Demônio: { id: "demonio", descricao: "Semi-imortalidade, imunidade a fogo e pactos. Vida por nível de 2d8 + Resiliência." },
  "Prole demoníaca": { id: "prole-demoniaca", descricao: "Herda uma técnica ligada ao patrono. Vida por nível de 2d6 + Resiliência." },
  Unicórnio: { id: "unicornio", descricao: "Ilusões, magia feérica e 12 m de Movimento. Vida por nível de 2d8 + Resiliência." },
} as const;

export function resumoMaestrias(maestrias: Maestrias) {
  return Object.entries(maestrias).map(([nome, niveis]) => niveis === 1 ? nome : `${nome} (${niveis} níveis)`).join(", ");
}

export const habilidadesIniciais = {
  Atirador: ["Tiro treinado", "Um disparo que acerte com resultado 20 ou maior pode causar aleijamento ou cegueira parcial."],
  Inventor: ["Mestre da gambiarra", "Durante um descanso, pode consertar itens pequenos ou médios e melhorar um item. Pode subir um passo de dano até d12 ou aumentar em +2 um valor de dano ou resistência concedido pelo item, até +8."],
  Larápio: ["Assassino ardiloso", "Ataques furtivos têm margem de crítico 18. A maestria em Furtividade melhora dois passos."],
  Guerreiro: ["Bloqueio perfeito", "Um bloqueio bem-sucedido recupera Vida em d6s iguais ao seu nível."],
  Tropeiro: ["Eu conheço um cara", "Uma vez por região, pode declarar que conhece alguém útil. Um d20 define quanto lembra dessa pessoa."],
  Eremita: ["Punhos de ferro", "Recebe um ataque extra quando desarmado e dobra os dados de dano dos ataques desarmados. Socos ingleses e manoplas mantêm o benefício."],
  Santo: ["Conexão divina", "Pode rezar à divindade em busca de orientação ou ajuda. O mestre define a dificuldade da oração."],
  Exorcista: ["Babayaga", "Conhece entidades místicas e recebe um dado de medo por dois níveis, recuperado em descanso. Em reação, pode cancelar um dado inimigo de resultado igual ou menor."],
  Bardo: ["Coro de guerra", "A música retira um fator de desespero dos aliados durante o descanso. Em combate, concede motivação e 1d8 de dano mágico bônus a cada dois níveis."],
  Alquimista: ["Ciência arcana", "Tem facilidade para estudar e identificar fenômenos arcanos. Possui um livro de receitas e uma tese própria de alquimia."],
  "Mestre de feitiços": ["Irregularidade do destino", "Pode forçar a conjuração. Se falhar, usa seu dado de maestria para determinar um evento de magia selvagem."],
} satisfies Record<keyof typeof dadosClasses, readonly [string, string]>;
