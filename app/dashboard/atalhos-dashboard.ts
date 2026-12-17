export const atalhosDashboard = [
  {
    href: "/dashboard/campanhas", titulo: "Minhas Campanhas", chamada: "Sua próxima sessão",
    descricao: "Abra suas campanhas, crie uma mesa ou entre com um convite.",
    banner: "banner-1", arte: "atalho-campanhas-personagem", tom: "ambar", simbolo: "✦",
  },
  {
    href: "/dashboard/personagens", titulo: "Meus Personagens", chamada: "Suas fichas à mão",
    descricao: "Encontre seus personagens e volte direto para a ficha.",
    banner: "banner-2", arte: "atalho-personagens-retrato", tom: "cobre", simbolo: "◆",
  },
  {
    href: "/dashboard/sistemas", titulo: "Sistemas", chamada: "Escolha como jogar",
    descricao: "Veja os sistemas disponíveis no VTTETAS.",
    banner: "banner-3", arte: null, tom: "verde", simbolo: "✧",
  },
] as const;

export function arteDashboard(nome: string) {
  return `url("/imgs/dashboard/${nome}.webp")`;
}
