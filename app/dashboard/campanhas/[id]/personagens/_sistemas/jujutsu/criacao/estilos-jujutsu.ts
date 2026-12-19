import { atributosJujutsu, type AtributoJujutsu } from "./atributos-jujutsu";
type NivelMinimo = 1 | 5 | 9;

type AtributoTecnica =
  | "liberacao"
  | "shikigamis"
  | "barreiras"
  | "anti-dominio"
  | "energia-positiva";

export type RequisitoTalento =
  | { tipo: "pericia"; nome: string; treino: "treinado" | "especialista" }
  | { tipo: "atributo"; id: AtributoJujutsu; minimo: number }
  | { tipo: "atributoTecnica"; id: AtributoTecnica; minimo: number };

export type TalentoJujutsu = {
  id: string;
  nome: string;
  nivelMinimo: NivelMinimo;
  descricao: string;
  requisito?: RequisitoTalento;
};

function talento(
  id: string,
  nome: string,
  nivelMinimo: NivelMinimo,
  descricao: string,
  requisito?: RequisitoTalento,
): TalentoJujutsu {
  return {
    id,
    nome,
    nivelMinimo,
    descricao,
    ...(requisito ? { requisito } : {}),
  };
}

const talentosExecutor = [
  // Níveis 1 a 4
  talento(
    "ataque-especial", "Ataque Especial", 1,
    "Gaste 2 ações e 1 PV para fazer um ataque. Se acertar, dobre os dados de dano.",
    { tipo: "pericia", nome: "Luta", treino: "treinado" },
  ),
  talento(
    "tiro-treinado", "Tiro Treinado", 1,
    "Em um ataque de Pontaria, um 19 ou 20 natural é um crítico.",
    { tipo: "pericia", nome: "Pontaria", treino: "treinado" },
  ),
  talento(
    "punhos-de-ferro", "Punhos de Ferro", 1,
    "Seus ataques desarmados causam um número de d8 igual ao seu nível. A penalidade por ataques múltiplos diminui em 2 ao atacar desarmado.",
  ),
  talento(
    "assassino-ardiloso", "Assassino Ardiloso", 1,
    "Se atacar enquanto estiver escondido, acrescente 1 dado de dano.",
    { tipo: "pericia", nome: "Furtividade", treino: "treinado" },
  ),
  talento(
    "contra-ataque", "Contra-Ataque", 1,
    "Ao ser atacado, gaste sua reação para testar Luta. Se passar, esquive e cause ao adversário metade do dano do seu ataque.",
    { tipo: "atributo", id: "vigor", minimo: 3 },
  ),
  talento(
    "furia-sangrenta", "Fúria Sangrenta", 1,
    "Gaste 3 PEA para entrar em fúria por 4 turnos. Escolha receber +5 de dano físico ou amaldiçoado. Você perde 6 PV por turno.",
  ),

  // Níveis 5 a 8
  talento(
    "ordem-de-prioridade", "Ordem de Prioridade", 5,
    "Escolha um adversário que esteja abaixo de você na iniciativa. Você tem Vantagem nos ataques contra ele até o fim do combate.",
  ),
  talento(
    "defletir", "Defletir", 5,
    "Ao ser atacado, gaste sua reação para testar Reflexos. Se passar, esquive e devolva ao atacante metade do dano do ataque.",
    { tipo: "pericia", nome: "Reflexos", treino: "especialista" },
  ),
  talento(
    "ataque-de-oportunidade", "Ataque de Oportunidade", 5,
    "Quando um adversário passar perto do seu alcance, aproximadamente 3 metros, gaste sua reação para fazer um ataque surpresa com Vantagem.",
  ),

  // Níveis 9 a 10
  talento(
    "combo-brutal", "Combo Brutal", 9,
    "Se acertar dois ataques contra o mesmo alvo no mesmo turno, seu terceiro ataque tem penalidade de −5 em vez de −10.",
  ),
  talento(
    "foco-absoluto", "Foco Absoluto", 9,
    "Uma vez por cena, gaste 2 Pontos de Determinação para ignorar as penalidades de ataques múltiplos por 4 rodadas.",
  ),
  talento(
    "lamina-derradeira", "Lâmina Derradeira", 9,
    "Uma vez por cena, ao tirar um 20 natural em um ataque, você pode rolar o dano normalmente e dobrar o resultado em vez de usar o dano máximo do Flash Negro.",
  ),
  talento(
    "predador-sem-descanso", "Predador sem Descanso", 9,
    "Uma vez por cena, gaste 12 PV para ganhar imediatamente 1 ação extra no seu turno.",
  ),
];

const talentosGuardiao = [
  // Níveis 1 a 4
  talento(
    "recuperar-folego", "Recuperar Fôlego", 1,
    "Uma vez por combate, gaste 3 PEA para recuperar um número de d6 de PV igual ao seu nível.",
  ),
  talento(
    "avanco-imparavel", "Avanço Imparável", 1,
    "Sua ação de movimento não provoca ataques de oportunidade nem outras reações contra você. Ao passar muito perto de um alvo, cause um número de d8 de dano físico igual ao seu nível.",
    { tipo: "atributo", id: "vigor", minimo: 3 },
  ),
  talento(
    "interceptar", "Interceptar", 1,
    "Quando um aliado a até 5 metros for atacado, gaste sua reação e teste Reflexos. Se passar, você chega a tempo e recebe o dano no lugar dele.",
  ),
  talento(
    "marca-da-muralha", "Marca da Muralha", 1,
    "Gaste 2 PEA e 1 ação para marcar um alvo. Até o fim do combate, ele recebe −4 nos testes para atacar outras pessoas e +2 nos testes para atacar você.",
  ),
  talento(
    "inspiracao-de-guarda", "Inspiração de Guarda", 1,
    "Gaste 2 PEA e 1 ação. Um aliado que você consiga ver recebe +3 nos testes de Reflexos ou Fortitude feitos para se defender durante 3 turnos.",
  ),

  // Níveis 5 a 8
  talento(
    "centro-de-gravidade", "Centro de Gravidade", 5,
    "Gaste 2 PEA para aumentar sua massa até o fim da rodada. Você tem Vantagem para resistir a empurrões e quedas. Um inimigo que começar o turno perto de você fica com metade do movimento.",
  ),
  talento(
    "lutador-de-sumo", "Lutador de Sumô", 5,
    "Seus Bloqueios bem-sucedidos reduzem 3 pontos adicionais de dano. Seu Bloqueio base passa de 3 para 6.",
  ),
  talento(
    "presenca-esmagadora", "Presença Esmagadora", 5,
    "Inimigos a até 5 metros de você recebem −3 em testes de Emoção.",
  ),
  talento(
    "retaliacao-de-sangue", "Retaliação de Sangue", 5,
    "Se sofrer 15 ou mais de dano de um único ataque, seu próximo ataque contra quem o acertou ganha 3 dados de dano.",
  ),
  talento(
    "imunidade-fisiologica", "Imunidade Fisiológica", 5,
    "Escolha duas condições às quais você é imune. Se ficar sob uma delas, receba +2 nos testes de Vigor que fizer enquanto estiver nessa condição.",
  ),

  // Níveis 9 a 10
  talento(
    "colosso", "Colosso", 9,
    "Uma vez por cena, gaste 4 PEA para dobrar de tamanho por 4 rodadas. Seu movimento aumenta em 3 metros, sua Defesa Física aumenta em 5 e inimigos a até 3 metros têm Desvantagem em Reflexos.",
  ),
  talento(
    "ancora-do-campo-de-batalha", "Âncora do Campo de Batalha", 9,
    "Inimigos têm Desvantagem para empurrar, derrubar ou forçar seu movimento. Enquanto você estiver consciente, aliados a até 3 metros ganham +2 em Fortitude contra efeitos de área.",
  ),
  talento(
    "corpo-de-aco", "Corpo de Aço", 9,
    "Uma vez por sessão, se um único ataque for reduzir você a 0 PV, gaste 6 PEA para ficar com 1 PV. Você tem Vantagem em Fortitude até o fim da cena.",
  ),
];

const talentosPilar = [
  // Níveis 1 a 4
  talento(
    "dupla-dinamica", "Dupla Dinâmica", 1,
    "Escolha um aliado. Se sua iniciativa for maior que a dele, você pode baixar a sua para agir junto com ele. Vocês podem intercalar suas ações na ordem que quiserem.",
  ),
  talento(
    "distribuicao-de-fluxo", "Distribuição de Fluxo", 1,
    "Gaste 1 ação para transferir a um aliado que você possa tocar uma quantidade do seu PEA igual ao seu nível + 5.",
  ),
  talento(
    "motivacao-de-combate", "Motivação de Combate", 1,
    "Gaste 2 PEA e 1 ação para incentivar um aliado. Ele recupera 2d6 PV e ganha 1 Ponto de Determinação. Use uma vez por aliado por cena.",
  ),
  talento(
    "barreira-de-protecao", "Barreira de Proteção", 1,
    "Gaste 2 PEA e 1 ação. Um aliado a até 6 metros recebe uma barreira que absorve dano igual a um terço dos seus PV antes de afetar os PV dele. A barreira dura até ser consumida.",
    { tipo: "atributoTecnica", id: "barreiras", minimo: 1 },
  ),

  // Níveis 5 a 8
  talento(
    "ressonancia-de-votos", "Ressonância de Votos", 5,
    "Gaste 1 ação para permitir que um aliado a até 4 metros use um dos seus Votos Vinculativos ativos por 1 rodada, sem pagar o custo em PEA máximo.",
  ),
  talento(
    "campo-de-purificacao", "Campo de Purificação", 5,
    "Gaste 5 PEA e 2 ações para remover todas as condições negativas dos aliados em uma área de 6 metros.",
  ),
  talento(
    "analista-de-campo", "Analista de Campo", 5,
    "Gaste 2 ações para observar o combate. Na próxima rodada, todos os aliados ganham +2 na iniciativa e +2 nos testes de perícia baseados em Intelecto ou Emoção.",
  ),
  talento(
    "mestre-em-perifericos", "Mestre em Periféricos", 5,
    "Quando usar um consumível, você pode usá-lo uma vez a mais sem gastar ações extras.",
  ),
  talento(
    "sincronia-perfeita", "Sincronia Perfeita", 5,
    "Uma vez por combate, gaste 2 ações. Todos os aliados recebem o benefício de Ajudar, rolando 1d6 extra no próximo teste que fizerem antes do início do seu próximo turno.",
  ),

  // Níveis 9 a 10
  talento(
    "regente-de-batalha", "Regente de Batalha", 9,
    "Uma vez por cena, gaste 3 PEA e 2 ações. Escolha até 3 aliados em um raio de 9 metros. Cada um ganha imediatamente 1 ação extra neste turno.",
  ),
  talento(
    "ultimo-fio-de-vida", "Último Fio de Vida", 9,
    "Se um aliado a até 9 metros for cair a 0 PV, gaste sua reação e 5 PEA para deixá-lo com 1 PV sem rasgar um atributo. Use uma vez por cena para cada aliado.",
  ),
  talento(
    "salvador-sem-descanso", "Salvador sem Descanso", 9,
    "Uma vez por cena, gaste 5 PEA para ganhar imediatamente 1 ação extra no seu turno.",
  ),
  talento(
    "orquestracao-final", "Orquestração Final", 9,
    "Uma vez por sessão, gaste 6 PEA e 2 ações. Aliados a até 9 metros têm Vantagem no próximo teste de ataque que fizerem antes do início do seu próximo turno.",
  ),
];

export const talentosGeraisJujutsu = [
  // Níveis 1 a 4
  talento(
    "alto-peso", "Alto Peso", 1,
    "Você pode usar armaduras leves, médias e pesadas.",
  ),
  talento(
    "musculo-hipertrofiado", "Músculo Hipertrofiado", 1,
    "Você pode usar armas leves, médias e pesadas.",
  ),
  talento(
    "arma-favorita", "Arma Favorita", 1,
    "Escolha uma arma sua. Sacá-la não custa ação e ela ganha 1 dado de dano.",
  ),
  talento(
    "pensamento-protagonista", "Pensamento Protagonista", 1,
    "Você recebe 2 Pontos de Determinação por sessão. Esses pontos expiram no fim da sessão e não se acumulam.",
  ),
  talento(
    "esforco-acumulativo-da-agressao", "Esforço Acumulativo da Agressão", 1,
    "Escolha ataque físico ou amaldiçoado. Você recebe um bônus nessa categoria igual ao seu nível, atualizado conforme sobe de nível.",
  ),
  talento(
    "esforco-acumulativo-da-protecao", "Esforço Acumulativo da Proteção", 1,
    "Escolha Defesa Física ou Amaldiçoada. Você recebe um bônus nessa defesa igual ao seu nível, atualizado conforme sobe de nível.",
  ),
  talento(
    "bem-equipado", "Bem Equipado", 1,
    "Sua capacidade de carregar itens aumenta em 3 e suas Ferramentas Amaldiçoadas ganham 1 uso adicional.",
  ),
  talento(
    "pe-ligeiro", "Pé Ligeiro", 1,
    "Seu movimento aumenta em 6 metros. Terreno difícil não custa deslocamento extra.",
  ),
  talento(
    "trabalho-em-equipe", "Trabalho em Equipe", 1,
    "Ao usar Ajudar, o aliado recebe 1d12 extra no teste, além do benefício normal da ação.",
  ),

  // Níveis 5 a 8
  talento(
    "flexivel", "Flexível", 5,
    "Escolha um talento de outro Estilo. Você só pode adquirir Flexível uma vez.",
  ),
  talento(
    "novas-perspectivas", "Novas Perspectivas", 5,
    "Aprenda o talento de uma Origem diferente da sua. Você só pode adquirir Novas Perspectivas uma vez.",
  ),
  talento(
    "saque-rapido", "Saque Rápido", 5,
    "Uma vez por turno, você pode sacar ou guardar um item como ação livre.",
  ),
  talento(
    "calculista-de-votos", "Calculista de Votos", 5,
    "O custo para realizar um Voto Vinculativo simples cai para 2 PEA.",
  ),
  talento(
    "explosao-de-adrenalina", "Explosão de Adrenalina", 5,
    "Ao realizar um Flash Negro, ganhe uma ação extra além dos benefícios normais.",
  ),
  talento(
    "especialista-em-barreiras", "Especialista em Barreiras", 5,
    "Manter uma Barreira Simples custa 0 PEA por turno. O custo de ativação continua o mesmo.",
  ),
  talento(
    "reacoes-explosivas", "Reações Explosivas", 5,
    "Você ganha 1 reação adicional por rodada.",
  ),
  talento(
    "reflexos-de-combate", "Reflexos de Combate", 5,
    "Você age antes dos inimigos com quem empatar na iniciativa, sem teste oposto. No primeiro turno de cada combate, seu primeiro teste tem Vantagem.",
  ),

  // Níveis 9 a 10
  talento(
    "sexto-sentido-amaldicoado", "Sexto Sentido Amaldiçoado", 9,
    "Você não fica Vulnerável a ataques de inimigos invisíveis para você que possuam Energia Amaldiçoada. Tem Vantagem em testes que envolvam Derrubar ou Agarrar.",
  ),
  talento(
    "lenda-viva", "Lenda Viva", 9,
    "Uma vez por sessão, transforme uma falha em sucesso automático. O resultado conta como igual à DT, sem crítico nem benefícios de Sucesso Ótimo.",
  ),
  talento(
    "limite-ultrapassado", "Limite Ultrapassado", 9,
    "Aumente seu PEA máximo permanentemente em duas vezes o nível que você tinha ao adquirir este talento. O bônus fica fixo a partir daí.",
  ),
  talento(
    "invicto-e-vivo", "Invicto e Vivo", 9,
    "Suas defesas Física e Amaldiçoada aumentam permanentemente em 2. Uma vez por sessão, você pode ignorar todo o dano de um ataque, antes de qualquer rolagem.",
  ),
  talento(
    "maestria-em-flash-negro", "Maestria em Flash Negro", 9,
    "Reduza em 2 o resultado natural mínimo necessário para realizar um Flash Negro. Se o mínimo for 20, ele passa a ser 18.",
  ),
];

const catalogoEstilos = [
  {
    id: "executor",
    nome: "Executor",
    descricao: "Um estilo ofensivo focado em encerrar o combate rapidamente.",
    periciasFixas: ["Reflexos"],
    escolhaDePericia: ["Luta", "Pontaria"],
    periciasExtrasPorIntelecto: true,
    bonusPericiasExtras: 0,
    armas: "Todos os tipos de arma",
    armaduras: "Armaduras médias",
    talentos: talentosExecutor,
  },
  {
    id: "guardiao",
    nome: "Guardião",
    descricao: "Protege os aliados e controla a movimentação dos adversários.",
    periciasFixas: ["Fortitude", "Atletismo"],
    escolhaDePericia: [],
    periciasExtrasPorIntelecto: true,
    bonusPericiasExtras: 1,
    armas: "Armas médias",
    armaduras: "Todos os tipos de armadura",
    talentos: talentosGuardiao,
  },
  {
    id: "pilar",
    nome: "Pilar",
    descricao: "Coordena o grupo, recupera recursos e fortalece os aliados.",
    periciasFixas: ["Vontade", "Medicina"],
    escolhaDePericia: [],
    periciasExtrasPorIntelecto: true,
    bonusPericiasExtras: 2,
    armas: "Armas leves",
    armaduras: "Armaduras médias",
    talentos: talentosPilar,
  },
] as const;

export const estilosJujutsu = catalogoEstilos.map((estilo) => ({
  ...estilo,
  talentosIniciais: estilo.talentos.filter(
    (talento) => talento.nivelMinimo === 1,
  ),
}));

export const talentosGeraisIniciais = talentosGeraisJujutsu.filter(
  (talento) => talento.nivelMinimo === 1,
);

export const gruposDeTalentosIniciais = [
  ...estilosJujutsu.map(({ nome, talentosIniciais }) => ({ nome, talentos: talentosIniciais })),
  { nome: "Talentos Gerais", talentos: talentosGeraisIniciais },
];

export const todosTalentosIniciais = gruposDeTalentosIniciais.flatMap(({ talentos }) => talentos);

export function quantidadePericiasExtras(
  estilo: (typeof estilosJujutsu)[number],
  intelecto: number,
) {
  return Math.max(1, intelecto) + estilo.bonusPericiasExtras;
}

const periciasJujutsu = [
  "Acrobacia",
  "Atletismo",
  "Diplomacia",
  "Enganação",
  "Fortitude",
  "Furtividade",
  "Intimidação",
  "Intuição",
  "Luta",
  "Máquinas",
  "Medicina",
  "Ocultismo",
  "Percepção",
  "Performance",
  "Pontaria",
  "Reflexos",
  "Roubo",
  "Saber (Artes)",
  "Saber (Atualidades)",
  "Saber (Exatas)",
  "Saber (Humanas)",
  "Saber (Táticas)",
  "Sobrevivência",
  "Vontade",
];

export function prepararPericiasDoEstilo(
  estilo: (typeof estilosJujutsu)[number],
  periciasOrigem: readonly string[],
  intelecto: number,
  periciaPrincipal: string,
) {
  const treinadas = new Set(periciasOrigem);
  let quantidadeExtras = quantidadePericiasExtras(estilo, intelecto);

const periciasEstilo: string[] = [...estilo.periciasFixas];

if (estilo.escolhaDePericia.some((pericia) => pericia === periciaPrincipal)) {
  periciasEstilo.push(periciaPrincipal);
}

  for (const pericia of periciasEstilo) {
    if (treinadas.has(pericia)) {
      quantidadeExtras += 1;
    } else {
      treinadas.add(pericia);
    }
  }

  return {
    treinadas: [...treinadas],
    disponiveis: periciasJujutsu.filter((pericia) => !treinadas.has(pericia)),
    quantidadeExtras,
  };
}

export function descreverRequisitoTalento(requisito: RequisitoTalento): string {
  if (requisito.tipo === "pericia") {
    return requisito.treino === "especialista"
      ? `nível Especialista em ${requisito.nome}`
      : `treino em ${requisito.nome}`;
  }

  if (requisito.tipo === "atributo") {
    const atributo = atributosJujutsu.find(({ id }) => id === requisito.id);
    return `${atributo?.nome ?? requisito.id} +${requisito.minimo} ou mais`;
  }

  return `+${requisito.minimo} em ${requisito.id} na Ficha de Técnica`;
}

export function motivoBloqueioTalentoInicial(
  talento: TalentoJujutsu,
  periciasTreinadas: readonly string[],
  atributosFinais: Readonly<Partial<Record<AtributoJujutsu, number>>>,
): string | null {
  if (talento.nivelMinimo !== 1) {
    return `Disponível a partir do nível ${talento.nivelMinimo}.`;
  }

  const requisito = talento.requisito;

  if (!requisito) {
    return null;
  }

  if (
    requisito.tipo === "pericia" &&
    requisito.treino === "treinado" &&
    periciasTreinadas.includes(requisito.nome)
  ) {
    return null;
  }

  if (requisito.tipo === "atributo") {
    const valor = atributosFinais[requisito.id];

    if (typeof valor === "number" && valor >= requisito.minimo) {
      return null;
    }
  }

  return `Requer ${descreverRequisitoTalento(requisito)}.`;
}