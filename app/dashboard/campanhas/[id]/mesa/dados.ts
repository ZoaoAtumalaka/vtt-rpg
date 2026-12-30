import type { Cena, Token, Nevoa, Recorte } from "./armazenamento";

export type Dados = Omit<Cena, "mapa" | "tokens"> & {
  mapa?: string;
  tokens: (Omit<Token,"imagem"> & { imagem: string })[];
};
export type Estado = { numero: number; ativa: number; revisao: number; dados: Dados | null };
export const numeroValido = (n: number) => Number.isInteger(n) && n >= 1 && n <= 3;
const uuid = (s: unknown) => typeof s === "string" && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s);
export const coordenada = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1e7;

export function validar(d: Dados) {
  return !!d && (!d.mapa || uuid(d.mapa)) && typeof d.grade === "boolean" && typeof d.aderir === "boolean"
    && typeof d.cor === "string" && /^#[a-f\d]{6}$/i.test(d.cor)
    && Number.isInteger(d.passo) && d.passo >= 8 && d.passo <= 512
    && Number.isFinite(d.metros) && d.metros >= 0.01 && d.metros <= 10000
    && (d.nevoa === undefined || (!!d.nevoa && typeof d.nevoa.coberta === "boolean"
      && Array.isArray(d.nevoa.recortes) && d.nevoa.recortes.length <= 150
      && d.nevoa.recortes.every(r => r && typeof r.cobrir === "boolean"
        && Number.isInteger(r.raio) && r.raio >= 0 && r.raio <= 1024
        && Array.isArray(r.pontos) && r.pontos.length % 2 === 0
        && (r.raio === 0 ? r.pontos.length === 4 : r.pontos.length >= 2 && r.pontos.length <= 192)
        && r.pontos.every(n => Number.isInteger(n) && coordenada(n)))))
    && Array.isArray(d.tokens) && d.tokens.length <= 100
    && d.tokens.every(t => t && (t.secreto === undefined || typeof t.secreto === "boolean") && uuid(t.id) && uuid(t.imagem) && (!t.dono || uuid(t.dono))
      && (t.personagem === undefined || uuid(t.personagem)) && (t.npc === undefined || uuid(t.npc))
      && !(t.personagem && t.npc)
      && typeof t.nome === "string" && t.nome.length <= 256 && coordenada(t.x) && coordenada(t.y)
      && [.5,1,2,3,4,5,6].includes(t.casas) && Number.isFinite(t.giro))
    && (d.desenhos === undefined || (Array.isArray(d.desenhos) && d.desenhos.length <= 40
      && d.desenhos.every(t => t && (t.secreto === undefined || typeof t.secreto === "boolean") && typeof t.cor === "string" && /^#[a-f0-9]{6}$/i.test(t.cor)
        && [3, 6, 12].includes(t.largura) && Array.isArray(t.pontos) && t.pontos.length >= 2
        && t.pontos.length <= 192 && t.pontos.length % 2 === 0 && t.pontos.every(coordenada))))
    && (d.turno === undefined || d.tokens.some(t => t.id === d.turno))
    && (d.area === undefined || (!!d.area && ["Círculo","Cone","Linha","Quadrado"].includes(d.area.forma)
      && [d.area.inicio,d.area.fim].every(p => p && coordenada(p.x) && coordenada(p.y))))
    && new Set(d.tokens.map(t => t.id)).size === d.tokens.length;
}

export function imagens(d?: Dados | null) {
  const ids = new Set(d?.tokens.map(t => t.imagem));
  if (d?.mapa) ids.add(d.mapa);
  return ids;
}

// Só concilia movimentos independentes. A autorização e a névoa continuam em mover().
export function mesmaOrigem(d: Dados, id: string, x: unknown, y: unknown) {
  return typeof x === "string" && typeof y === "string" && x.trim() !== "" && y.trim() !== ""
    && d.tokens.some(t => t.id === id && t.x === Number(x) && t.y === Number(y));
}

export function mover(d: Dados, usuario: string, id: string, x: number, y: number) {
  const t = d.tokens.find(t => t.id === id && t.dono === usuario);
  if (!t || t.secreto || coberto(d.nevoa, t.x, t.y) || coberto(d.nevoa, x, y) || !coordenada(x) || !coordenada(y)) return false;
  t.x = x;
  t.y = y;
  return true;
}

export function limparCena(dados: Dados): Dados {
  const { grade, aderir, cor, passo, metros } = dados;
  return { grade, aderir, cor, passo, metros, tokens: [] };
}

export function bytesImagens(cena: Cena) {
  const arquivos = new Set(cena.tokens.map(t => t.imagem));
  if (cena.mapa) arquivos.add(cena.mapa);
  let total = 0;
  for (const arquivo of arquivos) total += arquivo.size;
  return total;
}

// O raio zero identifica um retângulo. Os demais recortes são pinceladas.
function contem({raio, pontos}: Recorte, x: number, y: number) {
  if (!raio) {
    const [a,b,c,d] = pontos;
    return x >= Math.min(a,c) && x < Math.max(a,c) && y >= Math.min(b,d) && y < Math.max(b,d);
  }
  let a = pontos[0], b = pontos[1];
  for (let i = 0; i < pontos.length; i += 2) {
    const dx = pontos[i] - a, dy = pontos[i+1] - b;
    const t = Math.min(1, Math.max(0, ((x-a)*dx + (y-b)*dy) / (dx*dx + dy*dy || 1)));
    if ((x-a-t*dx)**2 + (y-b-t*dy)**2 <= raio*raio) return true;
    a = pontos[i];
    b = pontos[i+1];
  }
  return false;
}

export function coberto(nevoa: Nevoa | undefined, x: number, y: number) {
  if (!nevoa) return false;
  return nevoa.recortes.findLast(r => contem(r,x,y))?.cobrir ?? nevoa.coberta;
}

export function paraJogador(d: Dados, usuario: string): Dados {
  const tokens = d.tokens.filter(t => !t.secreto && !coberto(d.nevoa,t.x,t.y)).map(t => ({
    id: t.id, imagem: t.imagem, nome: "Token", x: t.x, y: t.y, casas: t.casas, giro: t.giro,
    dono: t.dono === usuario ? usuario : undefined,
  }));
  return {
    ...d, tokens,
    turno: tokens.some(t => t.id === d.turno) ? d.turno : undefined,
    desenhos: d.desenhos?.filter(t => !t.secreto),
  };
}
