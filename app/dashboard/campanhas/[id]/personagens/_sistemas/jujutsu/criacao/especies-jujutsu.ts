const catalogo = [
  {
    id: "humano",
    nome: "Humano",
    descricao: "Feiticeiros que aprendem com os próprios erros e se adaptam sob pressão.",
    pvBase: 20,
    peaBase: 15,
    habilidades: [
      {
        nome: "Resiliente",
        regras: [
          "Você tem uma barra de Resiliência com 3 espaços. Preencha 1 espaço sempre que falhar em um teste.",
          "Gaste 1 espaço preenchido para receber +4 em um teste.",
          "Gaste 3 espaços preenchidos para receber +8 em uma perícia até o fim da cena.",
        ],
      },
    ],
  },
  {
    id: "mestico",
    nome: "Mestiço",
    descricao: "Híbridos de humanos e maldições, criados por experimentos e técnicas amaldiçoadas.",
    pvBase: 15,
    peaBase: 20,
    habilidades: [
      {
        nome: "Regeneração Própria",
        regras: [
          "Mestiços não podem aprender Energia Amaldiçoada Reversa.",
          "Gaste 2 PEA e 1 Ação para recuperar 6 PV.",
          "O total de PEA gasto com regeneração no mesmo turno é limitado ao seu bônus de Vigor.",
          "Mestiços sofrem dano de energia reversa. Ataques de reversão de feitiço causam 1,5× o dano normal contra eles.",
        ],
      },
      {
        nome: "Sangue Predador",
        regras: [
          "Gaste 1d6 PV para banhar sua arma ou técnica com seu sangue venenoso e ganhar +8 de dano amaldiçoado.",
          "O sangue também pode ter outros usos criativos.",
        ],
      },
    ],
  },
  {
    id: "corpo-amaldicoado",
    nome: "Corpo Amaldiçoado Autoconsciente",
    descricao: "Anomalias conscientes que manifestam formas diferentes por meio dos seus núcleos.",
    pvBase: 25,
    peaBase: 10,
    habilidades: [
      {
        nome: "Núcleos Mutáveis",
        regras: [
          "Você abriga até 3 núcleos. Cada núcleo tem sua própria distribuição de atributos.",
          "Os núcleos compartilham a mesma técnica e os mesmos recursos, incluindo PV, PEA e PD. Ao trocar de forma, o dano sofrido é mantido proporcionalmente.",
          "O Talento Inicial de Estilo ou Geral é seu Talento Coringa. Cada núcleo escolhe um Talento Inicial diferente, inclusive de outro Estilo, se cumprir os pré-requisitos. Os talentos de Origem, Espécie e progressão são compartilhados.",
          "No seu turno, gaste 1 Ação e 2 PEA para manifestar outro núcleo disponível.",
          "Ao cair a 0 PV, o núcleo ativo é destruído. Se outro núcleo estiver intacto, você assume essa forma imediatamente com 1 PV. Você morre se o último núcleo for destruído.",
        ],
      },
    ],
  },
  {
    id: "maldicao",
    nome: "Maldição",
    descricao: "Espíritos formados pelo acúmulo de energia amaldiçoada gerada por emoções negativas.",
    pvBase: 10,
    peaBase: 25,
    habilidades: [
      {
        nome: "Fome Primordial",
        regras: [
          "Depois de matar definitivamente uma criatura com as próprias mãos, você pode gastar 1 Ação para devorar parte dela.",
          "Escolha um benefício: +10 PV máximos temporários, recuperar PEA igual à metade do PEA máximo da criatura ou +2 no próximo teste de um Atributo de Técnica à sua escolha. O benefício fica ativo até o fim da próxima cena.",
          "Marque 1 ponto a cada uso. Ao acumular 5 pontos, escolha um benefício permanente: +10 PV base, +10 PEA base ou +1 em um Atributo de Técnica.",
        ],
      },
      {
        nome: "Corpo Amaldiçoado",
        regras: [
          "Maldições não podem aprender Energia Amaldiçoada Reversa.",
          "Gaste 2 PEA e 1 Ação para recuperar 6 PV. O total de PEA gasto com regeneração no mesmo turno é limitado ao seu bônus de Vigor.",
          "Quando seus PEA chegam a 0, rasgue 1 Atributo de Técnica. Rasgar todos os Atributos de Técnica causa sua morte.",
        ],
      },
    ],
  },
];

export const especies = catalogo.map((especie) => ({
  ...especie,
  talento: especie.habilidades.map((habilidade) => habilidade.nome).join(", "),
}));