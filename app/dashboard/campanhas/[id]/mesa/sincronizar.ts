import { lerIniciativa } from "../iniciativa-actions";
import type { ItemIniciativa } from "../iniciativa-ordem";
import { createBrowserClient } from "@supabase/ssr";
import { coordenada, imagens, type Dados, type Estado } from "./dados";
import { inicial, type Motor } from "./motor";
import type { Cena, Token } from "./armazenamento";

export class Sessao {
  private iniciativa?: { itens: ItemIniciativa[]; ate: number };
  private versaoOrdem = 0;

  async ordem() {
    if (!this.mestre) return;
    if (this.iniciativa && performance.now() < this.iniciativa.ate) return this.iniciativa.itens;
    const versao = this.versaoOrdem;
    const resposta = await lerIniciativa(this.campanha);
    if ("erro" in resposta || this.fechado) return;
    if (versao === this.versaoOrdem) this.iniciativa = {itens: resposta.itens, ate: performance.now() + 60000};
    return resposta.itens;
  }

  private numero = 1;
  private revisao = -1;
  private ativa = 0;
  private cache = new Map<string, Blob>();
  private ids = new WeakMap<Blob, string>();
  private contador = 0;
  private leitura?: AbortController;
  private origem = crypto.randomUUID();
  private ultimoPing = -Infinity;
  private fechado = false;
  private pendentes = 0;
  private fila = Promise.resolve();
  private falhou = false;
  private reconciliar = false;
  private desatualizada = false;
  private url: string;
  private desconectar: () => void = () => {};

  constructor(private campanha: string, private mestre: boolean, private motor: Motor,
    private mostrar: (estado: Estado) => void, private aviso: (s: string) => void,
    private erro: (s: string) => void, private carregar: (b: boolean) => void,
    private salvando: (b: boolean) => void) {
    this.url = "/dashboard/campanhas/" + campanha + "/mesa";
  }

  iniciar() {
    const cliente = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    let conectado = false;
    let timer: ReturnType<typeof setTimeout>;
    const agendar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (this.fechado || document.hidden) return;
        if (this.leitura || this.motor.arrastando || this.pendentes) return agendar();
        void this.ler();
      }, 160);
    };
    const invalidarOrdem = () => {
      this.versaoOrdem++;
      this.iniciativa = undefined;
    };
    const canal = cliente.channel("vtt-iniciativa:" + this.campanha.toLowerCase(), {config: {private: true}})
      .on("broadcast", {event: "iniciativa"}, invalidarOrdem)
      .on("broadcast", {event: "ping-mesa"}, ({payload}) => {
        if (!this.fechado && this.ativa === this.numero && payload?.numero === this.numero && payload.origem !== this.origem &&
            coordenada(payload.x) && coordenada(payload.y)) this.motor.marcar({x: payload.x, y: payload.y});
      })
      .on("broadcast", {event: "mesa"}, agendar);
    void cliente.realtime.setAuth().then(() => {
      if (!this.fechado) canal.subscribe(s => {
        invalidarOrdem();
        conectado = s === "SUBSCRIBED";
        if (conectado) agendar();
      });
    }).catch(() => undefined);
    const reserva = setInterval(() => { if (!conectado || this.desatualizada) agendar(); }, 8000);
    window.addEventListener("online", agendar);
    document.addEventListener("visibilitychange", agendar);
    this.desconectar = () => {
      clearTimeout(timer);
      clearInterval(reserva);
      window.removeEventListener("online", agendar);
      document.removeEventListener("visibilitychange", agendar);
      void cliente.removeChannel(canal);
    };
    void this.ler();
  }

  fechar() {
    this.fechado = true;
    this.leitura?.abort();
    this.cache.clear();
    this.desconectar();
    this.motor.fechar();
  }

  async ler(numero = this.numero, forcar = false) {
    if (this.pendentes || this.fechado) return;
    this.leitura?.abort();
    const leitura = new AbortController();
    this.leitura = leitura;
    const pedido = ++this.contador;
    const cancelado = () => this.fechado || pedido !== this.contador;
    try {
      const r = await fetch(this.url + "?numero=" + numero, {cache: "no-store",signal: leitura.signal});
      if (!r.ok) throw new Error();
      const estado: Estado = await r.json();
      if (cancelado()) return;
      const troca = this.numero !== estado.numero || this.revisao < 0;
      if (troca || forcar || this.reconciliar || estado.revisao !== this.revisao) {
        if (troca) {
          this.carregar(true);
          await this.motor.carregar(inicial, true);
        }
        const d = estado.dados;
        const atualizarMapa = !this.mestre && JSON.stringify(d?.nevoa) !== JSON.stringify(this.motor.cena.nevoa);
        const mesmoMapa = d?.mapa && this.cache.get(d.mapa) === this.motor.cena.mapa;
        const cache = new Map<string, Blob>();
        const faltam = [...imagens(d)];
        const baixar = async () => {
          while (faltam.length && !cancelado()) {
            const id = faltam.pop()!;
            let blob = !troca && !(atualizarMapa && id === d?.mapa) ? this.cache.get(id) : undefined;
            if (!blob) {
              const img = await fetch(this.url + "?numero=" + estado.numero + "&imagem=" + id, {signal: leitura.signal});
              if (!img.ok) throw new Error();
              blob = await img.blob();
            }
            this.ids.set(blob, id);
            cache.set(id, blob);
          }
        };
        await Promise.all(Array.from({length: Math.min(4, faltam.length)}, baixar));
        if (cancelado()) return;
        const cena: Cena = d ? { ...d, mapa: d.mapa ? cache.get(d.mapa) : undefined,
          tokens: d.tokens.map(t => ({ ...t, imagem: cache.get(t.imagem)! })) } : inicial;
        await this.motor.carregar(cena, troca || (!mesmoMapa && cena.mapa !== this.motor.cena.mapa), cancelado);
        if (cancelado()) return;
        this.cache = cache;
        this.reconciliar = false;
      }
      if (this.desatualizada) this.erro("");
      this.desatualizada = false;
      this.numero = estado.numero;
      this.ativa = estado.ativa;
      this.revisao = estado.revisao;
      this.mostrar(estado);
      this.aviso(this.numero ? "Sincronizado" : "Aguardando o mestre");
      this.carregar(false);
    } catch {
      leitura.abort();
      if (!cancelado()) {
        this.desatualizada = true;
        if (this.revisao < 0) this.mostrar({numero: this.numero, ativa: this.ativa, revisao: -1, dados: null});
        this.aviso("Sem sincronização");
        this.erro("Falha ao carregar a mesa. Confira a conexão e a migração do banco.");
        this.carregar(false);
      }
    } finally {
      if (this.leitura === leitura) this.leitura = undefined;
    }
  }

  trocar(numero: number) {
    if (this.pendentes) return;
    if (numero === this.numero && this.revisao >= 0) return;
    this.numero = numero;
    this.revisao = -1;
    this.carregar(true);
    void this.ler(numero);
  }

  ping(p: {x: number; y: number}) {
    const agora = performance.now();
    if (!this.ativa || this.numero !== this.ativa || agora - this.ultimoPing < 600) return;
    this.ultimoPing = agora;
    const f = new FormData();
    f.set("acao", "ping");
    f.set("origem", this.origem);
    f.set("numero", String(this.numero));
    f.set("x", String(p.x));
    f.set("y", String(p.y));
    void fetch(this.url, {method: "POST", headers: {"x-mesa": "1"}, body: f}).then(r => {
      if (!r.ok) throw new Error();
    }).catch(() => { if (!this.fechado) this.aviso("Ping só nesta tela"); });
  }

  async limpar() {
    if (!this.mestre || this.revisao <= 0 || this.pendentes || this.fechado) return;
    this.contador++;
    this.leitura?.abort();
    this.pendentes++;
    this.carregar(true);
    this.aviso("Limpando…");
    const f = new FormData();
    f.set("acao", "limpar");
    f.set("ativa", this.numero === this.ativa ? "1" : "0");
    f.set("numero", String(this.numero));
    f.set("revisao", String(this.revisao));
    try {
      const r = await fetch(this.url, {method: "POST", headers: {"x-mesa": "1"}, body: f});
      if (!r.ok) throw new Error();
      const {dados, revisao} = await r.json();
      if (this.fechado) return;
      this.revisao = revisao;
      if (this.ativa === this.numero) this.ativa = 0;
      this.cache.clear();
      await this.motor.carregar(dados, true);
      this.mostrar({numero: this.numero, ativa: this.ativa, revisao, dados: null});
      this.aviso("Cena limpa");
    } catch {
      if (!this.fechado) {
        this.erro("Não consegui confirmar a limpeza. Confira a cena antes de tentar novamente.");
        this.desatualizada = true;
      }
    } finally {
      this.pendentes--;
      if (!this.fechado) {
        this.carregar(false);
        if (this.desatualizada) void this.ler(this.numero, true);
      }
    }
  }

  gravar(cena?: Cena, token?: Token, publicar?: boolean, origem?: {x:number; y:number}) {
    if (this.revisao < 0 || this.fechado) return;
    this.contador++;
    this.leitura?.abort();
    this.pendentes++;
    this.salvando(true);
    this.aviso("Salvando…");
    this.fila = this.fila.then(async () => {
      if (this.falhou) return;
      const f = new FormData();
      f.set("numero", String(this.numero));
      f.set("revisao", String(this.revisao));
      const cache = new Map<string, Blob>();
      if (publicar !== undefined) {
        f.set("acao", publicar ? "publicar" : "ocultar");
      } else if (this.mestre && cena) {
        f.set("acao", "salvar");
        const arquivo = (blob: Blob) => {
          const id = this.ids.get(blob) ?? crypto.randomUUID();
          this.ids.set(blob, id);
          cache.set(id, blob);
          if (!this.cache.has(id)) f.set(id, blob, id + ".webp");
          return id;
        };
        const dados: Dados = { ...cena, mapa: cena.mapa && arquivo(cena.mapa),
          tokens: cena.tokens.map(t => ({ ...t, imagem: arquivo(t.imagem) })) };
        f.set("dados", JSON.stringify(dados));
      } else if (token) {
        f.set("acao", "mover");
        f.set("token", token.id);
        if (origem) {
          f.set("deX", String(origem.x));
          f.set("deY", String(origem.y));
        }
        f.set("x", String(token.x));
        f.set("y", String(token.y));
      } else return;
      const r = await fetch(this.url, {method: "POST", headers: {"x-mesa": "1"}, body: f});
      if (!r.ok) throw new Error(String(r.status));
      const resposta = await r.json();
      if (!this.mestre && resposta.revisao > this.revisao + 1) this.reconciliar = true;
      this.revisao = resposta.revisao;
      if (publicar !== undefined) this.ativa = publicar ? this.numero : 0;
      else if (this.mestre) this.cache = cache;
      if (!this.fechado) this.mostrar({numero: this.numero, ativa: this.ativa, revisao: this.revisao, dados: null});
    }).catch(e => {
      this.falhou = true;
      if (!this.fechado) this.erro(e.message === "409" ? "A mesa mudou em outra tela. Confira a posição e repita a ação." :
        "Falha ao salvar. Confira a conexão, o tamanho das imagens e o limite de 100 tokens.");
    }).finally(() => {
      if (--this.pendentes || this.fechado) return;
      this.salvando(false);
      if (this.falhou || this.reconciliar) {
        if (this.falhou) this.revisao = -1;
        this.falhou = false;
        this.carregar(true);
        void this.ler(this.numero, true);
      } else this.aviso("Salvo");
    });
  }
}
