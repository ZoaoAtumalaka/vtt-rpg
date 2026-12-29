export type ItemInventario = {
  categoria?: string;
  dano?: string;
  id: string;
  nome: string;
  quantidade: number;
  espacos: number;
  notas: string;
};

type CategoriaEquipamento = "arma" | "armadura";
type PesoEquipamento = "leve" | "medio" | "pesado";
type ItemDoPacote = Omit<ItemInventario, "id"> & {
  treino?: { categoria: CategoriaEquipamento; peso: PesoEquipamento };
};
type PacoteEquipamento = {
  id: string;
  nome: string;
  itens: readonly ItemDoPacote[];
  observacao?: string;
};

function item(nome: string, espacos: number, notas: string, quantidade = 1): ItemDoPacote {
  return { nome, espacos, notas, quantidade };
}

function equipamento(
  categoria: CategoriaEquipamento,
  peso: PesoEquipamento,
  nome: string,
  espacos: number,
  notas: string,
): ItemDoPacote {
  return { ...item(nome, espacos, notas), treino: { categoria, peso } };
}

const pesos = { leve: 1, medio: 2, pesado: 3 } as const;
const treinoPorEstilo = {
  executor: { arma: "pesado", armadura: "medio" },
  guardiao: { arma: "medio", armadura: "pesado" },
  pilar: { arma: "leve", armadura: "medio" },
} as const;

export function itensSemTreino(
  pacote: PacoteEquipamento,
  estilo: keyof typeof treinoPorEstilo,
  talentoInicialId?: string,
) {
  return pacote.itens.filter(({ treino }) => {
    if (!treino) return false;
    const { categoria, peso } = treino;
    const talento = categoria === "arma" ? "musculo-hipertrofiado" : "alto-peso";
    return talentoInicialId !== talento && pesos[peso] > pesos[treinoPorEstilo[estilo][categoria]];
  });
}

const armaLeve = equipamento("arma", "leve", "Arma leve", 1, "1d6. Escolha corpo a corpo ou à distância.");
const armaMedia = equipamento("arma", "medio", "Arma média", 2, "1d8. Escolha corpo a corpo ou à distância.");
const armaPesada = equipamento("arma", "pesado", "Arma pesada", 3, "1d10. Escolha corpo a corpo ou à distância.");
const armaduraLeve = equipamento("armadura", "leve", "Armadura leve", 1, "+2. Escolha Defesa Física ou Amaldiçoada.");
const armaduraMedia = equipamento("armadura", "medio", "Armadura média", 2, "+4. Escolha Defesa Física ou Amaldiçoada.");
const armaduraPesada = equipamento("armadura", "pesado", "Armadura pesada", 3, "+6. Escolha Defesa Física ou Amaldiçoada.");
const comprimidos = item("Comprimido", 0.5, "Concede 10 PV temporários.", 2);
const pilulas = item("Pílula de Foco", 0.5, "Recupera 5 PEA.", 2);
const fumaca = item("Fumaça de Névoa Amaldiçoada", 0.5,
  "1 ação. Nuvem de 3 m com Vantagem em Furtividade para quem estiver dentro até o fim da cena.");
const drogas = item("Droga", 0.5,
  "+1 em um atributo à escolha até o fim da cena e recupera 8 PEA. Em troca, perca 10 PV.", 2);

export const pacotesEquipamentoJujutsu: readonly PacoteEquipamento[] = [
  {
    id: "executor",
    nome: "Executor",
    itens: [
      armaPesada, armaduraMedia,
      item("Cinzas", 0.5,
        "Gaste 2 ações para aplicar numa arma física. Até o fim da cena ela causa dano amaldiçoado e ganha 1 dado de dano.", 2),
    ],
  },
  {
    id: "guardiao",
    nome: "Guardião",
    itens: [
      armaMedia, armaduraPesada,
      equipamento("armadura", "leve", "Armadura leve", 1, "+2 na defesa do tipo oposto ao da armadura pesada."),
      comprimidos,
    ],
  },
  {
    id: "pilar",
    nome: "Pilar",
    itens: [
      armaLeve,
      equipamento("armadura", "leve", "Armadura leve física", 1, "+2 na Defesa Física."),
      equipamento("armadura", "leve", "Armadura leve amaldiçoada", 1, "+2 na Defesa Amaldiçoada."),
      pilulas,
      item("Seringa de Adrenalina", 0.5, "Cura 2d8 + Vigor de PV."),
      item("Planta Desidratada", 0.5, "1 ação para mastigar e remover Envenenado e Paralisado."),
    ],
  },
  {
    id: "amaldicoado",
    nome: "Amaldiçoado",
    observacao: "Combine sua ferramenta personalizada com o mestre. Você pode ajustar o peso na ficha.",
    itens: [
      item("Ferramenta amaldiçoada", 2, "Personalize com o mestre."),
      equipamento("armadura", "leve", "Armadura leve amaldiçoada", 1, "+2 na Defesa Amaldiçoada."),
      pilulas,
    ],
  },
  {
    id: "bomba",
    nome: "Bomba",
    itens: [
      armaLeve,
      item("Carga Explosiva", 0.5,
        "1 ação. Arremesse a até 9 m. Causa 2d8 de dano físico em área de 3 m. Reflexos reduz à metade.", 6),
      item("Estopim Amaldiçoado", 0.5, "Aciona uma Carga Explosiva remotamente como reação."),
    ],
  },
  {
    id: "metaleiro",
    nome: "Metaleiro",
    itens: [
      equipamento("arma", "medio", "Instrumento", 2, "Arma média de 1d8. Escolha corpo a corpo ou à distância."),
      item("Camiseta do Rock", 3,
        "Ocupa 3 espaços e dá +4 na Defesa Amaldiçoada. Com metade da vida, seus ataques ganham +2d8 de dano."),
      drogas,
    ],
  },
  {
    id: "mochileiro",
    nome: "Mochileiro",
    itens: [
      armaMedia, armaduraLeve,
      item("Kit de Sobrevivência", 0.5, "Vantagem no primeiro teste de Sobrevivência de cada cena."),
      comprimidos,
      item("Óleo Purificador", 0.5, "1 ação para aplicar. O próximo acerto ignora 3 da Defesa Amaldiçoada do alvo."),
      fumaca,
    ],
  },
  {
    id: "submundo",
    nome: "Submundo",
    itens: [
      { ...armaMedia, notas: `${armaMedia.notas} Inclui uma modificação à escolha.` },
      armaduraLeve,
      item("Disfarce", 0.5, "Vantagem no primeiro teste de Enganação de cada cena."),
      drogas,
    ],
  },
  {
    id: "corporativo",
    nome: "Corporativo",
    itens: [
      equipamento("arma", "medio", "Arma média modificada", 2, "1d8. Inclui uma modificação à escolha."),
      equipamento("armadura", "pesado", "Armadura pesada física", 3, "+6 na Defesa Física."),
      item("Comunicador Corporativo", 0.5,
        "Chama uma extração de emergência. O mestre define o custo e a demora."),
      comprimidos,
    ],
  },
  {
    id: "atirador",
    nome: "Atirador",
    itens: [
      equipamento("arma", "pesado", "Arma pesada à distância", 3, "1d10. A munição tem sua própria linha no inventário."),
      item("Munição", 0, "Cada uso cobre uma cena de combate. Ajuste o espaço se for necessário.", 3),
      armaduraLeve,
      item("Cristal de Ancoragem", 0.5,
        "1 ação para plantar. Uma vez por cena, gaste 2 PEA e sua reação para voltar ao cristal de até 15 m."),
      fumaca,
    ],
  },
  {
    id: "amnesia",
    nome: "Amnésia",
    observacao: "O manual deixa o peso em aberto. Ajuste o item e o espaço com o mestre.",
    itens: [item("Item misterioso", 0, "Uma pista sobre o passado do personagem.")],
  },
];

export function totalEspacos(itens: readonly Pick<ItemInventario, "quantidade" | "espacos">[]) {
  return itens.reduce((total, item) => total + item.quantidade * item.espacos, 0);
}

export function capacidadeInventario(vigor: number, talentoInicialId: unknown) {
  return Math.max(6, 6 + vigor) + (talentoInicialId === "bem-equipado" ? 3 : 0);
}

function categoriaInicial(nome: string) {
  const chave = nome.trim().toLowerCase().replace(/[()]/g, "");
  if (/^armadura (leve|média|pesada)( física| amaldiçoada)?$/.test(chave)) return "Armadura";
  if (/^arma (leve|média|pesada)( modificada| à distância)?$/.test(chave) || chave === "instrumento") return "Arma";
  if (chave === "munição") return "Munição";
  if (["comprimido", "pílula de foco", "droga", "seringa de adrenalina", "planta desidratada", "óleo purificador", "fumaça de névoa amaldiçoada", "cinzas"].includes(chave)) return "Consumível";
  if (["cristal de ancoragem", "ferramenta amaldiçoada"].includes(chave)) return "Artefato";
}

export function validarItensInventario(valor: unknown): ItemInventario[] | null {
  if (!Array.isArray(valor)) return null;
  const ids = new Set<string>();
  const itens: ItemInventario[] = [];

  for (const item of valor) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const { id, nome, quantidade, espacos, notas, categoria, dano } = item as Record<string, unknown>;

    if (
      typeof id !== "string" || !id || ids.has(id) ||
      typeof nome !== "string" || !nome.trim() ||
      typeof quantidade !== "number" || !Number.isSafeInteger(quantidade) || quantidade < 1 ||
      typeof espacos !== "number" || !Number.isSafeInteger(espacos * 2) || espacos < 0 ||
      !Number.isSafeInteger(quantidade * espacos * 2) ||
      (categoria !== undefined && (typeof categoria !== "string" || categoria.length > 30)) ||
      (dano !== undefined && (typeof dano !== "string" || dano.length > 100)) ||
      typeof notas !== "string"
    ) return null;

    ids.add(id);
    const tipo = categoria || categoriaInicial(nome);
    const armaInicial = !categoria && tipo === "Arma" && notas.match(/^(?:Arma média de )?(1d(?:6|8|10))\./);
    itens.push({ id, nome: nome.trim(), quantidade, espacos, notas: notas.trim(),
      ...(armaInicial ? { categoria: "Arma", dano: armaInicial[1] } : {}),
      ...(tipo ? { categoria: tipo } : {}), ...(dano !== undefined ? { dano } : {}),
    });
  }

  return Number.isSafeInteger(totalEspacos(itens) * 2) ? itens : null;
}