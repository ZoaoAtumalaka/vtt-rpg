import { eSelecaoDeDados, lerDadosRolagem, type FacesDado, type ResultadoDado } from "../../_compartilhado/tipos-de-dados";

export const tiposCampo = ["nome", "retrato", "texto", "longo", "numero", "recurso", "selecao", "lista", "tabela", "rolagem"] as const;
export type TipoCampo = typeof tiposCampo[number];
export const cores = ["dourado", "vermelho", "azul", "verde", "roxo", "cinza"] as const;
export type Cor = typeof cores[number];
export const modos = ["soma", "maior", "menor", "sucessos"] as const;
export type Modo = typeof modos[number];
export type Formula = { dados: FacesDado[]; modo: Modo; bonus: number; campos: string[]; alvo: number };
export type Campo = {
  id: string; titulo: string; tipo: TipoCampo; inicial: string; numero: number;
  maximo: number; opcoes: string[]; formula: Formula | null; cor?: Cor;
  somenteMestre?: boolean; calculo?: { campos: string[]; bonus: number };
};
export type Bloco = {
  id: string; titulo: string; local: "esquerda" | "direita" | string; recolhivel: boolean;
  cor: Cor; colunas: number; campos: Campo[];
};
export type Aba = { id: string; titulo: string };
export type Modelo = { versao: number; link: string; abas: Aba[]; blocos: Bloco[] };
export type Recurso = { atual: number; maximo: number };
export type Valor = string | number | Recurso | string[][];
export type Valores = Record<string, Valor>;

export const nomesCampo: Record<TipoCampo, string> = {
  nome: "Nome do personagem", retrato: "Retrato", texto: "Texto curto", longo: "Texto longo",
  numero: "Número", recurso: "Recurso atual / máximo", selecao: "Seleção", lista: "Lista de cards",
  tabela: "Tabela", rolagem: "Botão de rolagem",
};
export const formulaPadrao: Formula = { dados: [20], modo: "soma", bonus: 0, campos: [], alvo: 5 };
export const modeloVazio: Modelo = { versao: 0, link: "", abas: [{ id: "principal", titulo: "Principal" }], blocos: [] };

export function objeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor) ? valor as Record<string, unknown> : {};
}
function inteiro(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}
function texto(v: unknown, max: number): v is string {
  return typeof v === "string" && v.length <= max;
}
function titulo(v: unknown): v is string {
  return texto(v, 100) && Boolean(v.trim());
}
function id(v: unknown): v is string {
  return typeof v === "string" && /^(principal|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/i.test(v);
}
function listaTexto(v: unknown, max: number): v is string[] {
  return Array.isArray(v) && v.length <= max && v.every(item => titulo(item));
}
export function linkValido(v: unknown): v is string {
  if (!texto(v, 2048)) return false;
  if (v === "") return true;
  try { const u = new URL(v); return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password; }
  catch { return false; }
}
function formulaValida(v: unknown): v is Formula {
  const f = objeto(v);
  return eSelecaoDeDados(f.dados) && modos.includes(f.modo as Modo) &&
    inteiro(f.bonus, -100000, 100000) && Array.isArray(f.campos) && f.campos.length <= 20 &&
    f.campos.every(id) && new Set(f.campos).size === f.campos.length && inteiro(f.alvo, 1, 100) &&
    (f.modo !== "sucessos" || (f.bonus === 0 && !f.campos.length));
}
export function validarModelo(valor: unknown, publicar = true): Modelo | null {
  const m = objeto(valor);
  if (!inteiro(m.versao, 0, 2147483647) || !linkValido(m.link) || !Array.isArray(m.abas) ||
    m.abas.length < 1 || m.abas.length > 16 || !Array.isArray(m.blocos) || m.blocos.length > 80 ||
    (publicar && !m.blocos.length)) return null;
  const abas = m.abas.map(objeto);
  if (abas.some(a => !id(a.id) || ["esquerda", "direita"].includes(String(a.id)) || !titulo(a.titulo))) return null;
  const ids = new Set(abas.map(a => a.id));
  if (ids.size !== abas.length) return null;
  const locais = new Set([...ids, "esquerda", "direita"]);
  const campos: Campo[] = [];
  for (const item of m.blocos) {
    const b = objeto(item);
    if (!id(b.id) || ids.has(b.id) || !titulo(b.titulo) || !locais.has(b.local) ||
      typeof b.recolhivel !== "boolean" || !cores.includes(b.cor as Cor) || !inteiro(b.colunas, 1, 3) ||
      !Array.isArray(b.campos) || !b.campos.length || b.campos.length > 30) return null;
    ids.add(b.id);
    for (const valorCampo of b.campos) {
      const c = objeto(valorCampo);
      if (!id(c.id) || ids.has(c.id) || !titulo(c.titulo) || !tiposCampo.includes(c.tipo as TipoCampo) || (c.cor !== undefined && !cores.includes(c.cor as Cor)) ||
        !texto(c.inicial, c.tipo === "texto" ? 500 : 8000) || !inteiro(c.numero, -100000, 100000) || !inteiro(c.maximo, 0, 100000) ||
        !listaTexto(c.opcoes, 30) || new Set(c.opcoes).size !== c.opcoes.length ||
        (c.tipo === "recurso" && (c.numero < 0 || c.numero > c.maximo)) ||
        (["selecao", "tabela"].includes(String(c.tipo)) && !c.opcoes.length) ||
        (c.tipo === "tabela" && c.opcoes.length > 8) ||
        (["nome", "retrato"].includes(String(c.tipo)) && c.formula !== null) || (c.tipo === "rolagem" && !c.formula) || (c.formula !== null && !formulaValida(c.formula))) return null;
      if (c.somenteMestre !== undefined && (typeof c.somenteMestre !== "boolean" || ["nome","retrato","rolagem"].includes(String(c.tipo)))) return null;
      if (c.calculo !== undefined) {
        const calc = objeto(c.calculo);
        if (c.tipo !== "numero" || !inteiro(calc.bonus,-100000,100000) || !Array.isArray(calc.campos) || calc.campos.length > 20 || !calc.campos.every(id) || new Set(calc.campos).size !== calc.campos.length) return null;
      }
      ids.add(c.id);
      campos.push(c as Campo);
    }
  }
  if (campos.length > 240 || campos.filter(c => c.tipo === "nome").length > 1 ||
    campos.filter(c => c.tipo === "retrato").length > 1) return null;
  const numericos = new Set(campos.filter(c => ["numero", "recurso"].includes(c.tipo)).map(c => c.id));
  if (campos.some(c => c.formula?.campos.some(ref => !numericos.has(ref)))) return null;
  if (campos.some(c=>c.calculo?.campos.some(ref=>!numericos.has(ref)))) return null;
  const porId=new Map(campos.map(c=>[c.id,c]));
  const visitados=new Set<string>(), visitando=new Set<string>();
  function aciclico(c: Campo): boolean {
    if (visitando.has(c.id)) return false;
    if (visitados.has(c.id)) return true;
    visitando.add(c.id);
    for (const ref of c.calculo?.campos??[]) if (!aciclico(porId.get(ref)!)) return false;
    visitando.delete(c.id);visitados.add(c.id);return true;
  }
  if (!campos.every(aciclico)) return null;
  return m as Modelo;
}

export function todosCampos(m: Modelo) { return m.blocos.flatMap(b => b.campos); }
export function valorInicial(c: Campo): Valor {
  switch (c.tipo) {
    case "numero": return c.numero;
    case "recurso": return { atual: c.numero, maximo: c.maximo };
    case "selecao": return c.opcoes.includes(c.inicial) ? c.inicial : "";
    case "lista": case "tabela": return [];
    default: return c.inicial;
  }
}
export function recurso(valor: unknown): Recurso | null {
  const v = objeto(valor);
  return inteiro(v.maximo, 0, 100000) && inteiro(v.atual, 0, v.maximo)
    ? { atual: v.atual, maximo: v.maximo } : null;
}
function validarValor(c: Campo, valor: unknown): Valor | null {
  switch (c.tipo) {
    case "numero": return inteiro(valor, -100000, 100000) ? valor : null;
    case "recurso": return recurso(valor);
    case "selecao": return typeof valor === "string" && (valor === "" || c.opcoes.includes(valor)) ? valor : null;
    case "lista": case "tabela": {
      const colunas = c.tipo === "lista" ? 3 : c.opcoes.length;
      if (!Array.isArray(valor) || valor.length > 80 || !valor.every(linha =>
        Array.isArray(linha) && (linha.length === colunas || (c.tipo === "lista" && linha.length === 5 && texto(linha[3],30) && texto(linha[4],100))) && linha.every(v => texto(v, 2000)))) return null;
      return valor;
    }
    case "texto": return texto(valor, 500) ? valor : null;
    case "longo": return texto(valor, 8000) ? valor : null;
    default: return "";
  }
}
export function lerFichaGenerica(dados: unknown) {
  const g = objeto(objeto(dados).generico);
  return { versao: inteiro(g.versao, 0, 2147483647) ? g.versao : 0,
    valores: { ...objeto(g.valores), ...objeto(g.recursos) } };
}
export function valoresFicha(m: Modelo, dados: unknown): Valores {
  const salvos = lerFichaGenerica(dados).valores;
  return calcularCampos(m, Object.fromEntries(todosCampos(m).filter(c => !["nome", "retrato", "rolagem"].includes(c.tipo)).map(c =>
    [c.id, validarValor(c, salvos[c.id]) ?? valorInicial(c)])));
}
export function calcularCampos(m: Modelo, entrada: Valores): Valores {
  const resultado={...entrada}, campos=new Map(todosCampos(m).map(c=>[c.id,c])), visitando=new Set<string>(), feito=new Set<string>();
  function numero(id: string): number {
    const c=campos.get(id);
    if (visitando.has(id)) return 0;
    if (c?.calculo && !feito.has(id)) {
      visitando.add(id);
      resultado[id]=Math.max(-100000,Math.min(100000,c.calculo.bonus+c.calculo.campos.reduce((s,ref)=>s+numero(ref),0)));
      visitando.delete(id);feito.add(id);
    }
    const v=resultado[id];return typeof v==="number"?v:recurso(v)?.atual??0;
  }
  for (const c of campos.values()) if(c.calculo) numero(c.id);
  return resultado;
}
export function validarValores(m: Modelo, recebidos: unknown): Valores | null {
  const entrada = objeto(recebidos);
  const resultado: Valores = {};
  for (const c of todosCampos(m)) {
    if (["nome", "retrato", "rolagem"].includes(c.tipo)) continue;
    if (c.calculo) continue;
    const valor = validarValor(c, entrada[c.id]);
    if (valor === null) return null;
    resultado[c.id] = valor;
  }
  return calcularCampos(m,resultado);
}
export function separarValores(m: Modelo, valores: Valores, antigos: unknown) {
  // Conserva valores de campos removidos, permitindo recuperá-los se o modelo voltar a incluí-los.
  const g = objeto(objeto(antigos).generico);
  const normais = objeto(g.valores);
  const recursos = objeto(g.recursos);
  for (const c of todosCampos(m)) {
    if (!Object.hasOwn(valores, c.id)) continue;
    if (c.tipo === "recurso") recursos[c.id] = valores[c.id];
    else normais[c.id] = valores[c.id];
  }
  return { valores: normais as Valores, recursos: recursos as Valores };
}
export function recursosGenericos(m: Modelo, dados: unknown) {
  const valores = valoresFicha(m, dados);
  return todosCampos(m).filter(c => c.tipo === "recurso").map(c => {
    const r = recurso(valores[c.id])!;
    return { id: c.id, nome: c.titulo, valor: `${r.atual}/${r.maximo}` };
  });
}
export function calcularRolagem(f: Formula, dados: ResultadoDado[], valores: Valores) {
  const bonus = f.modo === "sucessos" ? 0 : f.bonus + f.campos.reduce((total, ref) => {
    const v = valores[ref];
    return total + (typeof v === "number" ? v : recurso(v)?.atual ?? 0);
  }, 0);
  const numeros = dados.map(d => d.valor);
  const resultado = f.modo === "maior" ? Math.max(...numeros)
    : f.modo === "menor" ? Math.min(...numeros)
    : f.modo === "sucessos" ? numeros.filter(n => n >= f.alvo).length
    : numeros.reduce((a, b) => a + b, 0);
  return { bonus, total: resultado + bonus };
}
export function lerRolagemGenerica(valor: unknown) {
  const m = objeto(valor);
  if (m.sistema !== "Generico" || !modos.includes(m.modo as Modo) || !inteiro(m.alvo, 1, 100) ||
    !inteiro(m.total, -3000000, 3000000) || !Array.isArray(m.dados) || !m.dados.length) return null;
  const dados = lerDadosRolagem(m.dados, 20, 1);
  return { modo: m.modo as Modo, alvo: m.alvo, total: m.total, dados };
}
