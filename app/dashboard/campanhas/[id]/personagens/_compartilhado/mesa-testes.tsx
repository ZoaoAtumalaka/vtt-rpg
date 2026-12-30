"use client";

import Compendio from "../../../../sistemas/compendio";
import IniciativaFicha from "./iniciativa-ficha";
import { createBrowserClient } from "@supabase/ssr";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { atributosJujutsu } from "../_sistemas/jujutsu/criacao/atributos-jujutsu";
import { grausDeTreino } from "../_sistemas/jujutsu/ficha/progressao-jujutsu";
import { lerMetadadosTeste, sugerirAtributo, type Pedido, type Rolagem } from "../_sistemas/jujutsu/ficha/testes-jujutsu";
import { rolar, rolarDadosLivres } from "./rolar-actions";
import { rolarGenerico } from "../_sistemas/generico/actions";
import { lerRolagemGenerica } from "../_sistemas/generico/modelo";
import { rolarYacidia } from "../_sistemas/yacidia/rolar-actions";
import { lerTesteYacidia, type OpcoesYacidia } from "../_sistemas/yacidia/testes";
import { lerDadosRolagem, type DanoArma, type FacesDado, type ResultadoDado } from "./tipos-de-dados";
import { MenuDados, RolagemLivre } from "./menu-dados";
import DadoD20, { duracaoLancamentoMs } from "./dado-d20";
import { desbloquearSomRolagem, prepararSomRolagem } from "./som-rolagens";
import { impacto } from "./impacto";
import { Efeito, type Destaque } from "./efeito-dados";
import { useEstiloDados, useFiltroRolagens, useTemaFicha } from "./tema-ficha";

const Historico = createContext<ReactNode>(null);

export function HistoricoTestes() {
  return useContext(Historico);
}

type OpcoesTeste = Pick<Pedido, "contexto" | "alvoFlanqueado"> & { yacidia?: OpcoesYacidia };
const Mesa = createContext<null | ((atributo: string, pericia?: string, opcoes?: OpcoesTeste) => Promise<boolean>)>(null);
export function useTesteDaFicha() {
  return useContext(Mesa);
}

export function BotaoDado({ atributo, nome, pericia }: { atributo: string; nome: string; pericia?: string }) {
  const testar = useContext(Mesa);
  if (!testar) return null;
  return (
    <button
      type="button"
      className="vtt-rolagens-botao-dado"
      aria-label={"Rolar " + nome}
      onClick={() => testar(atributo, pericia)}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden
      >
        <path d="M16 2 29 9v14l-13 7-13-7V9zM3 9l13-2 13 2-5 13-8 8-8-8zM16 2v5L8 22h16L16 7M3 23l5-1m16 0 5 1" />
      </svg>
    </button>
  );
}

function Pericia({ nome, grau }: { nome: string; grau: number }) {
  const [atributo, escolher] = useState<string>(sugerirAtributo(nome));
  return (
    <li className="vtt-rolagens-pericia">
      <span>{nome}</span>
      <strong>+{grau * 2}</strong>
      <select
        value={atributo}
        aria-label={"Atributo para " + nome}
        onChange={(e) => escolher(e.target.value)}
      >
        {atributosJujutsu.map((a) => (
          <option key={a.id} value={a.id}>
            {a.nome}
          </option>
        ))}
      </select>
      <BotaoDado atributo={atributo} nome={nome} pericia={nome} />
    </li>
  );
}

export function Pericias({ ranks }: { ranks: Record<string, number> }) {
  const pericias = Object.entries(ranks);
  return (
    <div className="vtt-rolagens-grupos">
      {[...grausDeTreino.keys()].reverse().map(grau => {
        const grupo = pericias.filter(([, nivel]) => nivel === grau);
        if (!grupo.length) return null;
        return (
          <section key={grau}>
            <h3 className="vtt-rolagens-nivel">{grausDeTreino[grau]} <span>+{grau * 2}</span></h3>
            <ul className="vtt-rolagens-pericias">
              {grupo.map(([nome]) => <Pericia key={nome} nome={nome} grau={grau} />)}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Conta({ r }: { r: Rolagem }) {
  if (r.livre) {
    const dados = lerDadosRolagem(r.dados, r.faces, r.dado);
    if (dados.length === 1) return <p>1d{dados[0].faces} · <strong>{dados[0].valor}</strong></p>;
    return <p className="vtt-rolagem-lote">
      {dados.map(dado => `d${dado.faces} (${dado.valor})`).join(" + ")}
      {" = "}<strong>{dados.reduce((soma, dado) => soma + dado.valor, 0)}</strong>
    </p>;
  }
  const generico = lerRolagemGenerica(r.dados);
  if (generico) {
    const modo = { soma: "Soma", maior: "Maior dado", menor: "Menor dado", sucessos: "Sucessos" }[generico.modo];
    return <div><p>{r.atributo} · {modo}</p><p>
      {generico.dados.map(d => `d${d.faces} (${d.valor})`).join(" · ")}
      {generico.modo === "sucessos" ? ` · ≥ ${generico.alvo}` : ` ${r.bonus < 0 ? "−" : "+"} ${Math.abs(r.bonus)}`}
      {" = "}<strong>{generico.total}</strong>
    </p></div>;
  }
  const yacidia = lerTesteYacidia(r.dados);
  if (yacidia) {
    return (
      <div>
        {r.pericia && r.pericia + " · "}{r.atributo}
        {yacidia.modo !== "normal" && (
          <p>{yacidia.modo === "vantagem" ? "Vantagem" : "Desvantagem"} · {yacidia.tentativas.map(dados =>
            dados.map(dado => `d${dado.faces} (${dado.valor})`).join(" + ")).join(" / ")}
            {" · usou o teste "}{yacidia.escolhida + 1}
          </p>
        )}
        <p>D20 ({r.dado}) {r.bonus < 0 ? "−" : "+"} {Math.abs(r.bonus)}
          {yacidia.maestria > 0 && ` + dados bônus (${yacidia.maestria})`}
          {" = "}<strong>{r.dado + r.bonus + yacidia.maestria}</strong>
        </p>
        {yacidia.especial ? <>
          <p>{yacidia.resultado}{yacidia.dt !== undefined ? " · DT "+yacidia.dt : ""}</p>
          {yacidia.recompensas.length>0&&<p>Opções de crítico (gaste cada dado só uma vez): {yacidia.recompensas.map(r=>r.valor+" — "+r.descricao).join(" · ")}</p>}
          {yacidia.agravantes.length>0&&<p>Agravações: {yacidia.agravantes.join(" · ")}</p>}
        </> : (r.dado === 20 || r.dado === 1) && <p>{r.dado === 20 ? "20 natural · Crítico" : "1 natural · Desastre"}</p>}
      </div>
    );
  }
  const teste = lerMetadadosTeste(r.dados);
  return (
    <div>
      {r.pericia && r.pericia + " · "}
      {r.atributo}
      {teste && teste.modo !== "normal" && <p>
        {teste.modo === "vantagem" ? "Vantagem" : "Desvantagem"} · {teste.dados.map(({ valor }) => valor).join(" e ")}
        {" · usou "}<strong>{r.dado}</strong>
      </p>}
      {teste?.resultadoOposto && <p>
        Escape contra {teste.resultadoOposto.alvo} · <strong>{teste.resultadoOposto.venceu ? "Escapou" : "Continua agarrado"}</strong>
      </p>}
      <p>
        D20 ({r.dado}) {r.bonus < 0 ? "−" : "+"} {Math.abs(r.bonus)}
        {r.pericia && " + " + r.treino} = <strong>{r.dado + r.bonus + r.treino}</strong>
      </p>
    </div>
  );
}

function juntar(atuais: Rolagem[], novas: Rolagem[]) {
  return Array.from(new Map([...atuais, ...novas].map((r) => [r.id, r])).values())
    .sort((a, b) => Date.parse(b.criadaEm) - Date.parse(a.criadaEm) || b.id.localeCompare(a.id))
    .slice(0, 50);
}

type Props = {
  campanhaId: string;
  personagemId?: string;
  temaPersonagemId?: string;
  nucleo?: Pedido["nucleo"];
  compacto?: "Dados" | "Histórico" | "Ficha" | "fechado";
  painelMestre?: boolean;
  podeRolarSecreto?: boolean;
  dadosLivres?: boolean;
  dadosFlutuantes?: boolean;
  sistema?: "Jujutsu" | "Yacidia" | "Generico";
  children?: ReactNode;
};
type DadoAtivo = {
  chave: string; grupo: string; r: Rolagem; resultado: ResultadoDado; rever: boolean;
  posicao: number; inicioMs: number; primeiro: boolean; emLote: boolean; mostrar: boolean;
};
// A bandeja 3D possui cinco posições, independentemente do tamanho máximo do lote.
const capacidadeBandeja = 5;
function estatico(r: Rolagem) {
  return lerDadosRolagem(r.dados, r.faces, r.dado).length >= 5;
}

function ResultadoFixo({ r, fechar }: { r: Rolagem; fechar: () => void }) {
  useEffect(() => {
    const timer = setTimeout(fechar, 6000);
    return () => clearTimeout(timer);
  }, [fechar]);
  const dados = lerDadosRolagem(r.dados, r.faces, r.dado);
  const formula = lerRolagemGenerica(r.dados);
  return <article role="status">
    <b>{r.personagem}{r.secreta && " · 🔒 Secreta"} · {r.atributo}</b>
    <ul>{dados.map((d,i) => <li key={i}><small>d{d.faces}</small>{d.valor}</li>)}</ul>
    {r.livre || formula ? <strong>Resultado: {formula?.total ?? dados.reduce((n,d)=>n+d.valor,0)}</strong> : <Conta r={r}/>}
  </article>;
}
const maximoAdiantamentoMs = 250;

export function MesaTestes({ campanhaId, personagemId, temaPersonagemId, nucleo = 1, compacto, painelMestre, podeRolarSecreto = false, dadosLivres = false, dadosFlutuantes = false, sistema = "Jujutsu", children }: Props) {
  const estilo = useEstiloDados();
  const [evento, destacar] = useState<(Destaque & {id:string})|null>(null);
  const vivos = useRef(new Set<string>());
  const temaBase = useTemaFicha(temaPersonagemId, sistema === "Yacidia" ? "yacidia" : "jujutsu");
  const tema = estilo.tema ?? temaBase;
  const { ocultar, autor } = useFiltroRolagens();
  // Alterar a preferência não deve reabrir o canal nem cancelar os timers da bandeja.
  const filtrarPor = useRef(ocultar ? autor : "");
  useEffect(() => { filtrarPor.current = ocultar ? autor : ""; }, [ocultar, autor]);
  const [fixos, setFixos] = useState<{ chave: string; r: Rolagem; fechar: () => void }[]>([]);
  const mostrarFixo = useCallback((r: Rolagem, chave: string) => {
    const fechar = () => setFixos(antes => antes.filter(item => item.chave !== chave));
    setFixos(antes => [{ r, chave, fechar }, ...antes.slice(0, 1)]);
  }, []);
  const [secreta, setSecreta] = useState(false);
  const [lista, atualizar] = useState<Rolagem[]>([]);
  const [aberto, abrir] = useState(false);
  const [iniciativaAberta, abrirIniciativa] = useState(false);
  const [status, avisar] = useState("Conectando…");
  const [dados, atualizarDados] = useState<DadoAtivo[]>([]);
  const ativos = useRef<DadoAtivo[]>([]);
  const parados = useRef(new Set<string>());
  const fila = useRef<{r: Rolagem; chave: string}[]>([]);
  const recebidos = useRef(new Set<string>());
  const aguardando = useRef(new Map<string, Rolagem>());
  const temporizadores = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const bandeja = useRef<HTMLDivElement>(null);
  const numeroReprise = useRef(0);

  const lancar = useCallback((r: Rolagem, rever: boolean, chave: string, inicioMs: number) => {
    const resultados = lerDadosRolagem(r.dados, r.faces, r.dado);
    const lugares = Array.from({length: capacidadeBandeja}, (_, i) => i)
      .filter(i => !ativos.current.some(dado => dado.posicao === i));
    if (lugares.length < resultados.length) return false;
    const emLote = resultados.length > 1;
    ativos.current = [...ativos.current, ...resultados.map((resultado, i) => ({
      chave: `${chave}-${i}`, grupo: chave, r, resultado, rever, posicao: lugares[i], inicioMs,
      primeiro: i === 0, emLote, mostrar: !emLote && i === 0,
    }))];
    atualizarDados(ativos.current);
    return true;
  }, []);
  const parar = useCallback((chave: string) => {
    const r = aguardando.current.get(chave);
    if (!r) return;
    aguardando.current.delete(chave);
    if (vivos.current.delete(chave) && (!filtrarPor.current || r.autor === filtrarPor.current)) {
      const tipo = impacto(r);
      if (tipo) destacar({id:r.id,tipo,nome:r.personagem});
    }
    clearTimeout(temporizadores.current.get(chave));
    temporizadores.current.delete(chave);
    atualizar(antes => juntar(antes, [r]));
  }, []);
  const pararDado = useCallback((chave: string) => {
    const dado = ativos.current.find(item => item.chave === chave);
    if (!dado) return;
    parados.current.add(chave);
    if (ativos.current.some(item => item.grupo === dado.grupo && !parados.current.has(item.chave))) return;
    parar(dado.grupo);
    if (dado.emLote) {
      ativos.current = ativos.current.map(item => item.grupo === dado.grupo && item.primeiro
        ? { ...item, mostrar: true }
        : item);
      atualizarDados(ativos.current);
    }
  }, [parar]);

  const terminar = useCallback((chave: string) => {
    parados.current.delete(chave);
    ativos.current = ativos.current.filter(dado => dado.chave !== chave);
    atualizarDados(ativos.current);
    while (fila.current.length) {
      const proximo = fila.current[0];
      if (filtrarPor.current && proximo.r.autor !== filtrarPor.current) {
        parar(proximo.chave);
        fila.current.shift();
        continue;
      }
      if (!lancar(proximo.r, false, proximo.chave, performance.now())) break;
      fila.current.shift();
    }
  }, [lancar, parar]);
  const receber = useCallback((r: Rolagem, origem: "historico" | "ao-vivo", lote?: Rolagem[]) => {
    if (r?.campanhaId !== campanhaId || !r.id || recebidos.current.has(r.id)) return;
    // Antes da migração, o broadcast sem autor pode chegar antes da resposta do jogador.
    if (filtrarPor.current && !r.autor) return;
    const idadeMs = Date.now() - Date.parse(r.criadaEm);
    if (!Number.isFinite(idadeMs)) return;
    recebidos.current.add(r.id);
    if (recebidos.current.size > 250) recebidos.current.delete([...recebidos.current][0]);
    if ((filtrarPor.current && r.autor !== filtrarPor.current) || (origem === "historico" && idadeMs >= duracaoLancamentoMs)) {
      if (lote) lote.push(r);
      else atualizar(antes => juntar(antes, [r]));
      return;
    }
    if (estatico(r)) {
      atualizar(antes => juntar(antes, [r]));
      mostrarFixo(r, r.id);
      const tipo = origem === "ao-vivo" && impacto(r);
      if (tipo) destacar({id:r.id,tipo,nome:r.personagem});
      return;
    }
    // Um evento ao vivo deve ter tempo para animar mesmo se a rede demorar ou os relógios divergirem.
    const atrasoMs = Math.min(maximoAdiantamentoMs, Math.max(0, idadeMs));
    if (origem === "ao-vivo") vivos.current.add(r.id);
    aguardando.current.set(r.id, r);
    if (!lancar(r, false, r.id, performance.now() - atrasoMs)) {
      if (fila.current.length < capacidadeBandeja) {
        fila.current.push({ r, chave: r.id });
        return;
      }
      const timer = setTimeout(() => parar(r.id), duracaoLancamentoMs - atrasoMs);
      temporizadores.current.set(r.id, timer);
    }
  }, [campanhaId, lancar, parar, mostrarFixo]);

  const [erro, falhar] = useState("");
  const [pendentes, aguardar] = useState(0);
  const pedidos = useRef(0);

  useEffect(() => {
    if (!campanhaId) return;
    void prepararSomRolagem();
    document.addEventListener("pointerup", desbloquearSomRolagem, true);
    document.addEventListener("keydown", desbloquearSomRolagem, true);
    return () => {
      document.removeEventListener("pointerup", desbloquearSomRolagem, true);
      document.removeEventListener("keydown", desbloquearSomRolagem, true);
    };
  }, [campanhaId]);

  useEffect(() => {
    if (!campanhaId) return;
    const cliente = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    let ativo = true;
    let conectado = false;
    let carregando = false;
    let sincronizacaoPendente = false;
    let cursor: string | undefined;
    let ultimaCompleta = 0;
    async function sincronizar() {
      if (!ativo || document.hidden) return;
      if (carregando) {
        sincronizacaoPendente = true;
        return;
      }

      carregando = true;
      try {
        let consulta = cliente.from("Rolagem").select("*").eq("campanhaId", campanhaId);
        const completa = Date.now()-ultimaCompleta>60_000;
        if (cursor && !completa) consulta = consulta.gte("criadaEm", new Date(Date.parse(cursor)-30_000).toISOString());
        const { data, error } = await consulta
          .order("criadaEm", { ascending: false })
          .order("id", { ascending: false })
          .limit(50);
        if (!ativo) return;
        if (error) {
          if (!conectado) avisar("Histórico indisponível");
          return;
        }
        if (completa) ultimaCompleta=Date.now();
        if (data?.length) cursor = data[0].criadaEm;
        // Ordenar uma vez por consulta, preservando os lançamentos ainda em animação.
        const lote: Rolagem[] = [];
        for (const r of (data as Rolagem[]).slice().reverse()) receber(r, "historico", lote);
        if (lote.length) atualizar(antes => juntar(antes, lote));
      } catch {
        if (ativo && !conectado) avisar("Histórico indisponível");
      } finally {
        carregando = false;
        if (sincronizacaoPendente) {
          sincronizacaoPendente = false;
          void sincronizar();
        }
      }
    }

    const canal = cliente.channel("vtt-rolagens:" + campanhaId, { config: { private: true } })
      .on("broadcast", { event: "rolagem" }, ({ payload }) => {
        if (ativo) receber(payload as Rolagem, "ao-vivo");
      });
    // Se a conexão demorar, abre o histórico mesmo antes de o canal estar pronto.
    const esperaInicial = setTimeout(sincronizar, 3000);
    void cliente.realtime.setAuth().then(() => {
      if (!ativo) return;
      canal.subscribe(estado => {
        if (!ativo) return;
        clearTimeout(esperaInicial);
        conectado = estado === "SUBSCRIBED";
        avisar(conectado ? "Ao vivo" : "Reconectando…");
        if (conectado) { ultimaCompleta=0; void sincronizar(); }
        else if (!carregando) void sincronizar();
      });
    }).catch(() => {
      if (!ativo) return;
      clearTimeout(esperaInicial);
      avisar("Conexão ao vivo indisponível");
      void sincronizar();
    });

    // O Broadcast mantém a mesa atualizada. Consultas periódicas só cobrem quedas.
    const reserva = setInterval(() => {
      if (!conectado && !carregando) void sincronizar();
    }, 20_000);
    const aoVoltar = () => { if (!document.hidden) void sincronizar(); };
    document.addEventListener("visibilitychange", aoVoltar);
    window.addEventListener("online", aoVoltar);
    const timersAtivos = temporizadores.current;
    return () => {
      ativo = false;
      clearTimeout(esperaInicial);
      clearInterval(reserva);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("online", aoVoltar);
      void cliente.removeChannel(canal);
      timersAtivos.forEach(clearTimeout);
      timersAtivos.clear();
    };
  }, [campanhaId, receber]);

  async function enviarRolagem(enviar: () => Promise<Rolagem | null>) {
    if (pedidos.current >= capacidadeBandeja) return false;
    desbloquearSomRolagem();
    pedidos.current += 1;
    aguardar(pedidos.current);
    falhar("");

    try {
      const r = await enviar();
      if (!r) {
        falhar("Teste indisponível. Confira sua ficha e o acesso à campanha.");
        return false;
      }
      receber(r, "ao-vivo");
      return true;
    } catch {
      falhar("Não foi possível confirmar o teste. Confira o histórico antes de repetir.");
      return false;
    } finally {
      pedidos.current -= 1;
      aguardar(pedidos.current);
    }
  }

  async function testar(atributo: string, pericia?: string, opcoes?: OpcoesTeste) {
    if (!personagemId) return false;
    if (sistema === "Generico") return enviarRolagem(() => rolarGenerico(campanhaId, personagemId, atributo));
    return enviarRolagem(() => sistema === "Yacidia"
      ? rolarYacidia(campanhaId, personagemId, atributo, pericia, opcoes?.yacidia?.modo ?? "normal", opcoes?.yacidia)
      : rolar(campanhaId, personagemId, { atributo, pericia, nucleo, ...opcoes }));
  }

  function testarDado(selecao: FacesDado[], ataque?: DanoArma) {
    return enviarRolagem(() => rolarDadosLivres(campanhaId, selecao, personagemId, podeRolarSecreto && secreta, ataque));
  }

  if (!campanhaId) return children;
  function rever(r: Rolagem) {
    const chave = `reprise-${++numeroReprise.current}`;
    abrir(false);
    desbloquearSomRolagem();
    if (estatico(r)) return mostrarFixo(r, chave);
    lancar(r, true, chave, performance.now());
  }

  const visiveis = ocultar ? lista.filter(r => r.autor === autor) : lista;
  const registros = (compacto ? compacto === "Histórico" : painelMestre || aberto) && (
    <>
      <small>{status} · Últimos 50</small>
      <ol aria-live="polite" tabIndex={0} aria-label="Resultados de testes">
        {visiveis.map(r => (
          <li key={r.id}>
            <time dateTime={r.criadaEm}>{new Date(r.criadaEm).toLocaleTimeString("pt-BR")}</time>
            <b>{r.personagem}{r.secreta && " · 🔒 Secreta"}</b>
            <Conta r={r} />
            <button type="button" disabled={!estatico(r) && dados.length + lerDadosRolagem(r.dados, r.faces, r.dado).length > capacidadeBandeja} onClick={() => rever(r)}>
              Rever lançamento
            </button>
          </li>
        ))}
      </ol>
      {!visiveis.length && <p className="mt-2">Nenhum teste carregado.</p>}
    </>
  );
  const historico = compacto ? <>
    <div hidden={compacto !== "Dados"}>
    {podeRolarSecreto && dadosLivres && <label><input type="checkbox" checked={secreta} onChange={e => setSecreta(e.target.checked)}/> Rolagem secreta</label>}
    <MenuDados embutido />
    </div>
    {compacto === "Histórico" && <div className="vtt-rolagens-registros">{registros}</div>}
  </> : painelMestre ? (
    <aside className="vtt-mesa-ao-vivo" aria-labelledby="vtt-testes-ao-vivo">
      <div className="vtt-mesa-topo-dados">
        <h2 id="vtt-testes-ao-vivo">Testes ao vivo</h2>
        {podeRolarSecreto && dadosLivres && <label className="vtt-rolagens-modo"><input type="checkbox" checked={secreta} onChange={e => setSecreta(e.target.checked)}/> 🔒 Rolagem secreta</label>}
        <MenuDados />
      </div>
      <div ref={bandeja} className="vtt-mesa-bandeja">
        {!dados.length && <span>Aguardando rolagens</span>}
      </div>
      <div className="vtt-rolagens-registros">{registros}</div>
    </aside>
  ) : (
    <div className="vtt-rolagens-controles">
      <aside aria-label="Histórico da campanha" className="vtt-rolagens-historico">
        <button type="button" className="vtt-rolagens-botao-historico" aria-expanded={aberto} onClick={() => { abrirIniciativa(false); abrir(!aberto); }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="vtt-historico-completo">Histórico de testes</span><span className="vtt-historico-curto">Histórico</span>
          <svg className="vtt-rolagens-seta-historico" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {aberto && <div className="vtt-rolagens-registros">{registros}</div>}
      </aside>
      <IniciativaFicha campanhaId={campanhaId} aberta={iniciativaAberta} alternar={() => { abrir(false); abrirIniciativa(!iniciativaAberta); }} />
      {temaPersonagemId && <Compendio sistema={sistema} ficha aoAbrir={() => { abrir(false); abrirIniciativa(false); }}/>}
      {!dadosFlutuantes && <MenuDados />}
    </div>
  );
  return (
    <Mesa.Provider value={personagemId ? testar : null}>
      <Historico.Provider value={historico}>
        <RolagemLivre.Provider value={dadosLivres ? testarDado : null}>
          {children}
          {dadosFlutuantes && <MenuDados flutuante />}
        </RolagemLivre.Provider>
      </Historico.Provider>
      {evento && <Efeito key={evento.id} evento={evento} limpar={destacar} oculto={!estilo.ativado}/>}
      <div className="vtt-resultados-fixos">
        {fixos.filter(item => !ocultar || item.r.autor === autor).map(item =>
          <ResultadoFixo key={item.chave} r={item.r} fechar={item.fechar}/>)}
      </div>
      {dados.map(({ chave, r, rever, posicao, inicioMs, resultado, primeiro, emLote, mostrar }) => (
        <DadoD20
          key={chave}
          chave={chave}
          valor={resultado.valor}
          faces={resultado.faces}
          emLote={emLote}
          comSom={primeiro}
          tema={tema} estilo={estilo.acabamento}
          posicao={posicao}
          bandeja={bandeja}
          inicioMs={inicioMs}
          parar={pararDado}
          terminar={terminar}
          rever={rever}
        >
          {mostrar && <><b>{r.personagem}{r.secreta && " · 🔒 Secreta"}</b><Conta r={r} /></>}
        </DadoD20>
      ))}
      {(erro || pendentes > 0) && (
        <div role="status" className="vtt-rolagens-aviso">
          {erro || "Rolando…"}
          {erro && (
            <button type="button" onClick={() => falhar("")}>
              {" "}
              Fechar
            </button>
          )}
        </div>
      )}
    </Mesa.Provider>
  );
}
