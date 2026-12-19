import type { sistemasCampanha } from "../campanhas/nova/sistemas-campanha";

type Sistema = (typeof sistemasCampanha)[number]["id"];

export const materiaisSistemas: Partial<Record<Sistema, string>> = {
  Jujutsu: "https://drive.google.com/file/d/1v9b65KONI3nHEGdnXZa8YYTLmJlha5I9/view?usp=sharing",
};
