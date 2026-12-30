import { desenharIndicador, type Indicador } from "./combate";
import { desenharArea } from "./area";
import { padrao, mostrarGrade, type Exibicao } from "./exibicao";
import { amostrar, desenharTracos } from "./pincel";
import { desenharNevoa, padraoNevoa } from "./nevoa";
import { coberto } from "./dados";
import type { Forma, Traco, Recorte } from "./armazenamento";
import { ampliar, distancia, encaixar, mundo, type Ponto } from "./geometria";
import { comprimir, type Cena, type Token } from "./armazenamento";

export type Ferramenta = "Selecionar" | "Mover" | "Régua" | "Ping" | "Área" | "Desenhar" | "Névoa";
export const inicial: Cena = { tokens: [], grade: true, aderir: true, passo: 64, metros: 1.5, cor: "#ffffff" };

type Gesto = { ponteiro: number; inicio: Ponto; atual: Ponto; token?: Token; medir: boolean; forma?: Forma; traco?: Traco; recorte?: Recorte; origem: Ponto };

export class Motor {
  cena = inicial;
  private exibir = padrao;
  secreto = false;
  private mascara?: HTMLCanvasElement;
  private nevoa = padraoNevoa;
  configurarNevoa(opcoes: typeof padraoNevoa) {
    this.nevoa = opcoes;
    this.desenhar();
  }
  corPincel = "#ffc760";
  larguraPincel = 6;

  configurar(exibir: Exibicao) {
    this.exibir = exibir;
    if (!exibir.pings) this.ping = undefined;
    this.desenhar();
  }

  forma: Forma = "Círculo";
  private indicadores = new Map<string, Indicador>();

  informar(indicadores: Map<string, Indicador>) {
    this.indicadores = indicadores;
    this.desenhar();
  }
  camera = { x: 0, y: 0, escala: 1 };
  ferramenta: Ferramenta = "Selecionar";
  selecao?: string;
  private imagens = new Map<Blob, ImageBitmap>();

  private fechado = false;
  private quadro = 0;
  private gesto?: Gesto;
  private ping?: Ponto & { tempo: number };
  private observador: ResizeObserver;
  private carga = 0;
  private razao = 1;

  constructor(private tela: HTMLCanvasElement, private mestre: boolean, private encerrada: boolean, private gravar: (cena: Cena, token?: Token, origem?: Ponto) => void,
    private atualizar: (cena: Cena, id?: string) => void,
    private zoom: (valor: number) => void, private enviarPing: (p: Ponto) => void) {
    let largura = tela.clientWidth, altura = tela.clientHeight;
    this.observador = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = tela;
      if (!w || !h || this.fechado) return;
      if (largura && altura) {
        this.camera.x += (w - largura) / 2;
        this.camera.y += (h - altura) / 2;
      }
      largura = w;
      altura = h;
      this.razao = Math.min(2, window.devicePixelRatio, Math.sqrt(6_000_000 / (w * h || 1)));
      tela.width = Math.round(w * this.razao);
      tela.height = Math.round(h * this.razao);
      this.desenhar();
    });
    this.observador.observe(tela);
    tela.addEventListener("wheel", this.roda, { passive: false });
  }

  async carregar(cena: Cena, enquadrar: boolean, cancelado = () => false) {
    const carga = ++this.carga;
    const arquivos = new Set(cena.tokens.map(t => t.imagem));
    if (cena.mapa) arquivos.add(cena.mapa);
    for (const blob of arquivos) {
      if (this.imagens.has(blob)) continue;
      const img = await createImageBitmap(blob);
      if (this.fechado || cancelado() || carga !== this.carga) return img.close();
      this.imagens.set(blob, img);
    }
    if (this.fechado || cancelado() || carga !== this.carga) return;
    for (const blob of this.imagens.keys()) if (!arquivos.has(blob)) this.liberar(blob);
    this.gesto = undefined;
    this.cena = cena;
    if (!cena.tokens.some(t => t.id === this.selecao)) this.selecao = undefined;
    if (enquadrar) {
      this.selecao = undefined;
      this.ping = undefined;
      this.ajustar();
    }
    this.atualizar(cena, this.selecao);
    this.desenhar();
  }

  get arrastando() { return !!(this.gesto?.token || this.gesto?.forma || this.gesto?.recorte || this.gesto?.traco); }

  cancelar() {
    this.gesto = undefined;
    this.selecao = undefined;
    this.atualizar(this.cena);
    this.desenhar();
  }

  fechar() {
    this.fechado = true;

    this.observador.disconnect();
    this.tela.removeEventListener("wheel", this.roda);
    cancelAnimationFrame(this.quadro);
    this.imagens.forEach(img => img.close());
    this.imagens.clear();
    this.mascara = undefined;
  }

  mudar(dados: Partial<Cena>, token?: Token) {
    const origem = token && this.cena.tokens.find(t => t.id === token.id);
    this.cena = { ...this.cena, ...dados };
    this.atualizar(this.cena, this.selecao);
    this.desenhar();
    this.gravar(this.cena, token, origem);
  }

  private centro() {
    return { x: this.tela.clientWidth / 2, y: this.tela.clientHeight / 2 };
  }

  ajustar() {
    const centro = this.centro();
    const img = this.cena.mapa && this.imagens.get(this.cena.mapa);
    const w = img?.width ?? 1280, h = img?.height ?? 768;
    const escala = Math.min(centro.x / w, centro.y / h) * 1.9;
    this.camera = { x: centro.x - w * escala / 2, y: centro.y - h * escala / 2, escala: escala || 1 };
    this.zoom(this.camera.escala);
    this.desenhar();
  }

  aproximar(fator: number, foco = this.centro()) {
    if (this.gesto) return;
    this.camera = ampliar(this.camera, foco, fator);
    this.zoom(this.camera.escala);
    this.desenhar();
  }

  private ponto(e: MouseEvent) {
    const r = this.tela.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private roda = (e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    this.aproximar(Math.exp(-Math.sign(e.deltaY) * 0.12), this.ponto(e));
  };

  private liberar(blob: Blob) {
    this.imagens.get(blob)?.close();
    this.imagens.delete(blob);
  }

  async importar(arquivo: File, mapa: boolean) {
    const blob = await comprimir(arquivo, mapa ? 4096 : 384);
    if (blob.size > (mapa ? 3670016 : 262144)) throw new Error("Use PNG, JPEG ou WebP menor. A imagem comprimida excedeu o limite.");
    const imagem = await createImageBitmap(blob);
    if (this.fechado) return imagem.close();
    this.imagens.set(blob, imagem);
    if (mapa) {
      if (this.cena.mapa) this.liberar(this.cena.mapa);
      this.mudar({ mapa: blob });
      this.ajustar();
    } else {
      this.adicionar({ ...mundo(this.centro(), this.camera), imagem: blob, nome: arquivo.name, giro: 0, casas: 1 });
    }
  }

  private alinhar(t: Token) {
    const { grade, aderir, passo } = this.cena;
    return grade && aderir ? { ...t, ...encaixar(t, passo, passo * t.casas) } : t;
  }

  private adicionar(dados: Omit<Token, "id">) {
    this.selecao = crypto.randomUUID();
    this.mudar({ tokens: [...this.cena.tokens, this.alinhar({ ...dados, secreto: dados.secreto || this.secreto, id: this.selecao })] });
  }

  editar(t: Token, acao?: "duplicar" | "excluir") {
    if (acao === "duplicar") return this.adicionar({ ...t, x: t.x + this.cena.passo * t.casas });
    if (acao === "excluir") {
      const tokens = this.cena.tokens.filter(item => item.id !== t.id);
      if (!tokens.some(item => item.imagem === t.imagem)) this.liberar(t.imagem);
      this.selecao = undefined;
      this.mudar({ tokens, turno: this.cena.turno === t.id ? undefined : this.cena.turno });
    } else {
      const novo = this.alinhar(t);
      this.mudar({ tokens: this.cena.tokens.map(item => item.id === t.id ? novo : item) }, novo);
    }
  }

  marcar(p: Ponto) {
    if (!this.exibir.pings) return;
    this.ping = { ...p, tempo: performance.now() };
    this.desenhar();
  }

  inserirFicha(imagem: Blob, dados: Pick<Token,"nome" | "dono" | "personagem" | "npc">) {
    if (this.fechado || this.cena.tokens.length >= 100) return;
    this.adicionar({ ...mundo(this.centro(), this.camera), ...dados, imagem, giro: 0, casas: 1 });
  }

  async prepararFicha(imagem: Blob) {
    if (this.imagens.has(imagem)) return;
    const img = await createImageBitmap(imagem);
    if (this.fechado) return img.close();
    this.imagens.set(imagem, img);
  }

  iniciarGesto(e: PointerEvent) {
    if (this.gesto || e.button > 1) return;
    const inicio = this.ponto(e);
    const p = mundo(inicio, this.camera);
    const modo = e.button === 1 ? "Mover" : this.ferramenta;
    if (modo === "Ping") {
      this.marcar(p);
      if (!this.encerrada) this.enviarPing(p);
      return;
    }
    let recorte: Recorte | undefined;
    if (modo === "Névoa") {
      if (!this.mestre || (this.cena.nevoa?.recortes.length ?? 0) >= 150) return;
      const pontos = [Math.round(p.x), Math.round(p.y)];
      const { cobrir, retangulo, raio } = this.nevoa;
      recorte = { cobrir, raio: retangulo ? 0 : raio, pontos: retangulo ? [...pontos,...pontos] : pontos };
    }
    let traco: Traco | undefined;
    if (modo === "Desenhar") {
      if (!this.mestre || (this.cena.desenhos?.length ?? 0) >= 40) return;
      traco = {secreto: this.secreto, cor: this.corPincel, largura: this.larguraPincel, pontos: [Math.round(p.x), Math.round(p.y)]};
    }
    let token;
    if (modo === "Selecionar") {
      token = this.cena.tokens.findLast(t => Math.hypot(t.x - p.x, t.y - p.y) <= this.cena.passo * t.casas / 2);
      if (this.encerrada || (!this.mestre && !token?.dono)) token = undefined;
      this.selecao = token?.id;
      this.atualizar(this.cena, this.selecao);
    }
    this.tela.setPointerCapture(e.pointerId);
    this.gesto = { ponteiro: e.pointerId, inicio, atual: inicio, token, traco, recorte, medir: modo === "Régua" || modo === "Área", forma: modo === "Área" && this.mestre ? this.forma : undefined, origem: this.camera };
    this.desenhar();
  }

  mover(e: PointerEvent) {
    const g = this.gesto;
    if (!g || e.pointerId !== g.ponteiro) return;
    g.atual = this.ponto(e);
    if (g.recorte) {
      const p = mundo(g.atual, this.camera);
      if (g.recorte.raio) amostrar(g.recorte, p, this.camera.escala, e.type === "pointerup");
      else g.recorte.pontos.splice(2, 2, Math.round(p.x), Math.round(p.y));
    }
    else if (g.traco) amostrar(g.traco, mundo(g.atual, this.camera), this.camera.escala, e.type === "pointerup");
    else if (!g.token && !g.medir) {
      this.camera = { ...this.camera, x: g.origem.x + g.atual.x - g.inicio.x, y: g.origem.y + g.atual.y - g.inicio.y };
    }
    this.desenhar();
  }

  private deslocar(g: Gesto, t: Token) {
    return { ...t, x: t.x + (g.atual.x - g.inicio.x) / this.camera.escala,
      y: t.y + (g.atual.y - g.inicio.y) / this.camera.escala };
  }

  terminar(e: PointerEvent, cancelar = false) {
    const g = this.gesto;
    if (!g || g.ponteiro !== e.pointerId) return;
    if (!cancelar) this.mover(e);
    this.gesto = undefined;
    if (!cancelar && g.recorte) {
      const [x,y,a,b] = g.recorte.pontos;
      if (g.recorte.raio || (a !== x && b !== y)) {
        const anterior = this.cena.nevoa ?? {coberta:false, recortes:[]};
        this.mudar({nevoa:{coberta: anterior.coberta, recortes:[...anterior.recortes, g.recorte]}});
      }
    }
    if (!cancelar && g.traco) this.mudar({desenhos: [...(this.cena.desenhos ?? []), g.traco]});
    if (!cancelar && g.forma && Math.hypot(g.atual.x - g.inicio.x, g.atual.y - g.inicio.y) >= 3) {
      this.mudar({area: {forma: g.forma, inicio: mundo(g.inicio, this.camera), fim: mundo(g.atual, this.camera)}});
    }
    if (!cancelar && g.token && (g.atual.x !== g.inicio.x || g.atual.y !== g.inicio.y))
    {
      const destino = this.deslocar(g, g.token);
      const final = this.alinhar(destino);
      if (this.mestre || !coberto(this.cena.nevoa, final.x, final.y)) this.editar(destino);
    }
    this.desenhar();
  }

  private desenhar() {
    if (!this.quadro) this.quadro = requestAnimationFrame(() => {
      this.quadro = 0;
      this.renderizar();
    });
  }

  private renderizar() {
    const ctx = this.tela.getContext("2d");
    if (!ctx) return;
    const { x, y, escala: z } = this.camera;
    const { mapa, passo, grade, cor, tokens, metros } = this.cena;
    const w = this.tela.clientWidth, h = this.tela.clientHeight;
    ctx.setTransform(this.razao, 0, 0, this.razao, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const fundo = mapa && this.imagens.get(mapa);
    if (fundo) ctx.drawImage(fundo, x, y, fundo.width * z, fundo.height * z);
    const s = passo * z;
    if (mostrarGrade(this.exibir, grade) && s >= 4) {
      ctx.beginPath();
      for (let i = x % s; i < w; i += s) { ctx.moveTo(i, 0); ctx.lineTo(i, h); }
      for (let j = y % s; j < h; j += s) { ctx.moveTo(0, j); ctx.lineTo(w, j); }
      ctx.strokeStyle = cor + Math.round(this.exibir.opacidade * 255 / 100).toString(16).padStart(2, "0");
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const g = this.gesto;
    const area = g?.forma ? {forma: g.forma, inicio: mundo(g.inicio, this.camera), fim: mundo(g.atual, this.camera)} : this.cena.area;
    if (area && (this.exibir.areas || g?.forma)) desenharArea(ctx, area, this.camera, passo);
    if (this.exibir.desenhos && this.cena.desenhos?.length) desenharTracos(ctx, this.camera, this.cena.desenhos);
    if (g?.traco) desenharTracos(ctx, this.camera, [g.traco]);
    for (const item of tokens) {
      const t = g?.token === item ? this.deslocar(g, item) : item;
      const img = this.imagens.get(t.imagem);
      const r = s * t.casas / 2, a = x + t.x * z, b = y + t.y * z;
      if (!img || a < -r || b < -r || a > w + r || b > h + r) continue;
      ctx.save();
      if (t.secreto) ctx.globalAlpha = .5;
      ctx.translate(a, b);
      ctx.rotate(t.giro * Math.PI / 180);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, 2 * Math.PI);
      ctx.fillStyle = "#19171c";
      ctx.fill();
      ctx.save();
      ctx.clip();
      const lado = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width-lado)/2, (img.height-lado)/2, lado, lado, -r, -r, r*2, r*2);
      ctx.restore();
      ctx.strokeStyle = t.id === this.selecao ? "#ffce63" : "#fff9";
      ctx.lineWidth = t.id === this.selecao ? 3 : 1;
      ctx.stroke();
      ctx.restore();
      if (t.secreto) {
        ctx.save();
        ctx.setLineDash([4,3]);
        ctx.strokeStyle = "#d4a5ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(a,b,r+2,0,Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
      desenharIndicador(ctx, a, b, r, this.exibir.turno && t.id === this.cena.turno, this.indicadores.get(t.personagem ?? t.npc ?? ""), this.exibir);
    }
    if (this.cena.nevoa || g?.recorte) {
      this.mascara ??= document.createElement("canvas");
      desenharNevoa(ctx, this.mascara, this.camera, this.cena.nevoa, g?.recorte, this.mestre ? this.nevoa.opacidade : 100);
    }
    ctx.strokeStyle = "#ffce63";
    ctx.lineWidth = 3;
    if (g?.medir) {
      const { inicio: a, atual: b } = g;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const d = distancia(a, b, s, metros);
      const texto = d.toLocaleString("pt-BR", {maximumFractionDigits: 2}) + " m";
      ctx.font = "bold 14px monospace";
      const largura = ctx.measureText(texto).width + 18;
      const esquerda = Math.min(w - largura, b.x + 8), topo = Math.max(0, b.y - 36);
      ctx.fillStyle = "#19171c";
      ctx.fillRect(esquerda, topo, largura, 28);
      ctx.fillStyle = "#ffce63";
      ctx.fillText(texto, esquerda + 9, topo + 19);
    }
    if (this.ping) {
      const progresso = (performance.now() - this.ping.tempo) / 1100;
      if (progresso >= 1) { this.ping = undefined; return; }
      ctx.save();
      ctx.globalAlpha = 1 - progresso;
      ctx.beginPath();
      ctx.arc(x + this.ping.x * z, y + this.ping.y * z, 5 + progresso * 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      this.desenhar();
    }
  }
}
