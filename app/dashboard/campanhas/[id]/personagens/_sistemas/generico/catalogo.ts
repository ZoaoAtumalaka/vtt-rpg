import { formulaPadrao, type Bloco, type Campo, type TipoCampo, type Cor } from "./modelo";

export const catalogo = [
  { id: "retrato", nome: "Retrato", descricao: "Foto do personagem", categoria: "Identidade", simbolo: "♙" },
  { id: "identidade", nome: "Identidade", descricao: "Nome, raça, classe e nível", categoria: "Identidade", simbolo: "Aa" },
  { id: "atributos", nome: "Atributos", descricao: "Valores numéricos em colunas", categoria: "Testes", simbolo: "+3" },
  { id: "pericias", nome: "Perícias", descricao: "Testes com dados e modificadores", categoria: "Testes", simbolo: "⚄" },
  { id: "recursos", nome: "Recursos", descricao: "Barras de valor atual e máximo", categoria: "Recursos", simbolo: "▰" },
  { id: "contador", nome: "Contador", descricao: "Nível, experiência, moedas", categoria: "Recursos", simbolo: "#" },
  { id: "texto", nome: "Texto", descricao: "História, regras e anotações", categoria: "Conteúdo", simbolo: "≡" },
  { id: "inventario", nome: "Inventário", descricao: "Itens, quantidades e descrição", categoria: "Conteúdo", simbolo: "▤" },
  { id: "habilidades", nome: "Habilidades", descricao: "Lista de cards recolhíveis", categoria: "Conteúdo", simbolo: "✦" },
  { id: "selecao", nome: "Seleção", descricao: "Opções que o jogador escolhe", categoria: "Identidade", simbolo: "⌄" },
  { id: "rolagem", nome: "Rolagem", descricao: "Botão com fórmula configurável", categoria: "Testes", simbolo: "⚄" },
  { id: "tabela", nome: "Tabela", descricao: "Colunas e linhas personalizadas", categoria: "Conteúdo", simbolo: "▦" },
] as const;
export type Preset = typeof catalogo[number]["id"];

export function criarCampo(tipo: TipoCampo, titulo: string): Campo {
  return { id: crypto.randomUUID(), titulo, tipo, inicial: "", numero: 0, maximo: 10,
    opcoes: tipo === "selecao" ? ["Opção 1", "Opção 2"] : tipo === "tabela" ? ["Nome", "Valor"] : [],
    formula: tipo === "rolagem" ? { ...formulaPadrao } : null };
}
export function criarBloco(preset: Preset, local: string): Bloco {
  const b: Bloco = { id: crypto.randomUUID(), titulo: catalogo.find(c => c.id === preset)!.nome, local,
    recolhivel: local === "direita", colunas: 1, cor: "dourado", campos: [] };
  switch (preset) {
    case "retrato": b.campos = [criarCampo("retrato", "Retrato")]; break;
    case "identidade": b.campos = [criarCampo("nome", "Nome"), criarCampo("texto", "Raça"), criarCampo("texto", "Classe"), { ...criarCampo("numero", "Nível"), numero: 1 }]; b.colunas = 2; break;
    case "atributos": b.campos = ["Força", "Agilidade", "Mente", "Carisma"].map((n,i) => ({...criarCampo("numero", n),cor:(["vermelho","verde","azul","roxo"] as Cor[])[i]})); b.colunas = 2; break;
    case "pericias": b.campos = ["Atletismo", "Furtividade", "Percepção"].map(n => ({ ...criarCampo("numero", n), formula: { ...formulaPadrao } })); b.colunas = 3; break;
    case "recursos": b.campos = [ "Vida", "Energia"].map((n,i) => ({...criarCampo("recurso", n), numero: 10, cor: (["vermelho","azul"] as Cor[])[i]})); break;
    case "contador": b.campos = [criarCampo("numero", "Contador")]; break;
    case "texto": b.campos = [criarCampo("longo", "Descrição")]; b.recolhivel = true; break;
    case "inventario": case "habilidades": b.campos = [criarCampo("lista", preset === "inventario" ? "Itens" : "Habilidades")]; b.recolhivel = true; break;
    case "selecao": b.campos = [criarCampo("selecao", "Escolha")]; break;
    case "rolagem": b.campos = [criarCampo("rolagem", "Teste")]; break;
    case "tabela": b.campos = [criarCampo("tabela", "Registros")]; break;
  }
  return b;
}
