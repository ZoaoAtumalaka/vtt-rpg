import type { ContextoTeste, ModoTeste } from "./personagens/_sistemas/jujutsu/ficha/testes-jujutsu";

export const condicoesJujutsu = [
  { id: "atordoado", nome: "Atordoado", efeito: "Desvantagem em Agilidade." },
  { id: "debilitado", nome: "Debilitado", efeito: "Desvantagem em Vigor." },
  { id: "confuso", nome: "Confuso", efeito: "Desvantagem em Intelecto." },
  { id: "abalado", nome: "Abalado", efeito: "Desvantagem em Emoção." },
  { id: "fraco", nome: "Fraco", efeito: "Desvantagem em Luta e Pontaria." },
  { id: "pesado", nome: "Pesado", efeito: "Desvantagem em Vigor e Agilidade." },
  { id: "lento", nome: "Lento", efeito: "Movimento pela metade." },
  { id: "terreno-dificil", nome: "Terreno difícil", efeito: "Cada metro percorrido custa 2 m de Movimento." },
  { id: "flanqueado", nome: "Flanqueado", efeito: "Ataques contra você têm vantagem com 2 ou mais inimigos adjacentes em lados opostos." },
  { id: "caido", nome: "Derrubado / Caído", efeito: "Desvantagem em Luta, Pontaria e ao desviar. Levantar custa 1 ação." },
  { id: "agarrado", nome: "Agarrado", efeito: "Movimento 0. Para escapar, gaste 1 ação e vença um teste oposto de Vigor." },
  { id: "envenenado", nome: "Envenenado", efeito: "Perde X PV no início de cada turno pela duração indicada na fonte.", usaPV: true },
  { id: "sangrando", nome: "Sangrando", efeito: "Perde X PV atuais e máximos uma vez. Qualquer cura encerra a condição e devolve o máximo perdido.", usaPV: true },
] as const;

export type IdCondicao = typeof condicoesJujutsu[number]["id"];
export type CondicaoAtiva = {
  id: IdCondicao;
  duracao: "turno" | "rodadas" | "manual";
  rodadas: number | null;
  pv: number | null;
  expiraNoTurno?: number;
};
export type EstadoCondicoes = { versao: number; ativas: CondicaoAtiva[]; emTurno?: boolean };
export type AtualizacaoCondicoes = EstadoCondicoes & { personagemId: string };
export const condicoesVazias: EstadoCondicoes = { versao: 0, ativas: [] };

export function regraCondicao(id: unknown) {
  return condicoesJujutsu.find(condicao => condicao.id === id);
}

export function lerCondicao(valor: unknown): CondicaoAtiva | null {
  if (!valor || typeof valor !== "object") return null;
  const { id, duracao, rodadas, pv } = valor as Partial<CondicaoAtiva>;
  const regra = regraCondicao(id);
  if (!regra || (duracao !== "turno" && duracao !== "rodadas" && duracao !== "manual")) return null;
  if (duracao === "rodadas" && (typeof rodadas !== "number" || !Number.isInteger(rodadas) || rodadas < 1 || rodadas > 99)) return null;
  if ("usaPV" in regra && (typeof pv !== "number" || !Number.isInteger(pv) || pv < 1 || pv > 9999)) return null;
  return { id: regra.id, duracao, rodadas: duracao === "rodadas" ? rodadas! : null, pv: "usaPV" in regra ? pv! : null };
}

export function textoDuracao(condicao: CondicaoAtiva) {
  if (condicao.duracao === "manual") return "Até remover";
  if (condicao.duracao === "turno") return "Até o fim do próximo turno";
  return `${condicao.rodadas} ${condicao.rodadas === 1 ? "rodada" : "rodadas"}`;
}

function duracaoComparavel(condicao: CondicaoAtiva) {
  if (condicao.duracao === "manual") return Infinity;
  if (condicao.duracao === "turno") return .5;
  return condicao.rodadas ?? 0;
}

export function aplicarCondicao(ativas: CondicaoAtiva[], nova: CondicaoAtiva) {
  const anterior = ativas.find(condicao => condicao.id === nova.id);
  if (!anterior) return [...ativas, nova];
  const forca = (nova.pv ?? 0) - (anterior.pv ?? 0);
  const duraMais = nova.duracao === "turno" && anterior.duracao === "turno"
    ? (nova.expiraNoTurno ?? 0) > (anterior.expiraNoTurno ?? 0)
    : duracaoComparavel(nova) > duracaoComparavel(anterior);
  return forca > 0 || (forca === 0 && duraMais)
    ? ativas.map(condicao => condicao.id === nova.id ? nova : condicao)
    : ativas;
}

export function modoDaCondicao(
  ativas: CondicaoAtiva[],
  teste: { atributo: string; pericia?: string; contexto?: ContextoTeste; alvoFlanqueado?: boolean },
  cargaExcedida = false,
): ModoTeste {
  const lutaOuPontaria = teste.pericia === "Luta" || teste.pericia === "Pontaria";
  const desvantagem = (cargaExcedida && ["vigor", "agilidade"].includes(teste.atributo)) || ativas.some(({ id }) => {
    switch (id) {
      case "atordoado": return teste.atributo === "agilidade";
      case "debilitado": return teste.atributo === "vigor";
      case "confuso": return teste.atributo === "intelecto";
      case "abalado": return teste.atributo === "emocao";
      case "fraco": return lutaOuPontaria;
      case "pesado": return ["vigor", "agilidade"].includes(teste.atributo);
      case "caido": return lutaOuPontaria || teste.contexto === "desviar";
      default: return false;
    }
  });
  const vantagem = teste.contexto === "ataque" && teste.alvoFlanqueado === true;
  return vantagem === desvantagem ? "normal" : vantagem ? "vantagem" : "desvantagem";
}

export function movimentoComCondicoes(ativas: CondicaoAtiva[], base = 9) {
  if (ativas.some(({ id }) => id === "agarrado")) return 0;
  const lento = ativas.some(({ id }) => id === "lento") ? 2 : 1;
  const terreno = ativas.some(({ id }) => id === "terreno-dificil") ? 2 : 1;
  return base / lento / terreno;
}
