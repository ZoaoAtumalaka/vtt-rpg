"use client";

import { createBrowserClient } from "@supabase/ssr";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { atributosJujutsu } from "../novo/atributos-jujutsu";
import { grausDeTreino } from "./progressao-jujutsu";
import { sugerirAtributo, type Pedido, type Rolagem } from "./testes-jujutsu";
import { rolar, rolarDadoLivre } from "./rolar-actions";
import { eTipoDeDado, type FacesDado } from "./tipos-de-dados";
import { MenuDados, RolagemLivre } from "./menu-dados";
import DadoD20, { duracaoLancamentoMs } from "./dado-d20";
import { desbloquearSomRolagem, prepararSomRolagem } from "./som-rolagens";
import { useTemaFicha } from "./tema-ficha";

const Historico = createContext<ReactNode>(null);

export function HistoricoTestes() {
  return useContext(Historico);
}

const Mesa = createContext<null | ((atributo: string, pericia?: string) => void)>(null);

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
  if (r.livre) return <p>1d{r.faces ?? 20} · <strong>{r.dado}</strong></p>;
  return (
    <div>
      {r.pericia && r.pericia + " · "}
      {r.atributo}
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
  painelMestre?: boolean;
  dadosLivres?: boolean;
  children?: ReactNode;
};
type DadoAtivo = { chave: string; r: Rolagem; rever: boolean; posicao: number; inicioMs: number };
const limiteDados = 4;

export function MesaTestes({ campanhaId, personagemId, temaPersonagemId, nucleo = 1, painelMestre, dadosLivres = false, children }: Props) {
  const tema = useTemaFicha(temaPersonagemId);
  const [lista, atualizar] = useState<Rolagem[]>([]);
  const [aberto, abrir] = useState(false);
  const [status, avisar] = useState("Conectando…");
  const [dados, atualizarDados] = useState<DadoAtivo[]>([]);
  const ativos = useRef<DadoAtivo[]>([]);
  const recebidos = useRef(new Set<string>());
  const aguardando = useRef(new Map<string, Rolagem>());
  const temporizadores = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const bandeja = useRef<HTMLDivElement>(null);
  const numeroReprise = useRef(0);

  const lancar = useCallback((r: Rolagem, rever: boolean, chave: string, inicioMs: number) => {
    const posicao = [0, 1, 2, 3].find(i => !ativos.current.some(dado => dado.posicao === i));
    if (posicao === undefined) return false;
    ativos.current = [...ativos.current, { chave, r, rever, posicao, inicioMs }];
    atualizarDados(ativos.current);
    return true;
  }, []);
  const parar = useCallback((chave: string) => {
    const r = aguardando.current.get(chave);
    if (!r) return;
    aguardando.current.delete(chave);
    clearTimeout(temporizadores.current.get(chave));
    temporizadores.current.delete(chave);
    atualizar(antes => juntar(antes, [r]));
  }, []);
  const terminar = useCallback((chave: string) => {
    ativos.current = ativos.current.filter(dado => dado.chave !== chave);
    atualizarDados(ativos.current);
  }, []);
  const receber = useCallback((r: Rolagem) => {
    if (r?.campanhaId !== campanhaId || !r.id || recebidos.current.has(r.id)) return;
    const idadeMs = Date.now() - Date.parse(r.criadaEm);
    if (!Number.isFinite(idadeMs)) return;
    recebidos.current.add(r.id);
    if (recebidos.current.size > 250) recebidos.current.delete([...recebidos.current][0]);
    if (idadeMs >= duracaoLancamentoMs) {
      atualizar(antes => juntar(antes, [r]));
      return;
    }
    const atrasoMs = Math.max(0, idadeMs);
    aguardando.current.set(r.id, r);
    if (!lancar(r, false, r.id, performance.now() - atrasoMs)) {
      const timer = setTimeout(() => parar(r.id), duracaoLancamentoMs - atrasoMs);
      temporizadores.current.set(r.id, timer);
    }
  }, [campanhaId, lancar, parar]);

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
    async function sincronizar() {
      if (!ativo || document.hidden) return;
      if (carregando) {
        sincronizacaoPendente = true;
        return;
      }

      carregando = true;
      try {
        const { data, error } = await cliente
          .from("Rolagem")
          .select("*")
          .eq("campanhaId", campanhaId)
          .order("criadaEm", { ascending: false })
          .order("id", { ascending: false })
          .limit(50);
        if (!ativo) return;
        if (error) {
          if (!conectado) avisar("Histórico indisponível");
          return;
        }
        for (const r of (data as Rolagem[]).slice().reverse()) receber(r);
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
        if (ativo) receber(payload as Rolagem);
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
        if (conectado) void sincronizar();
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
    const timersAtivos = temporizadores.current;
    return () => {
      ativo = false;
      clearTimeout(esperaInicial);
      clearInterval(reserva);
      document.removeEventListener("visibilitychange", aoVoltar);
      void cliente.removeChannel(canal);
      timersAtivos.forEach(clearTimeout);
      timersAtivos.clear();
    };
  }, [campanhaId, receber]);

  async function enviarRolagem(enviar: () => Promise<Rolagem | null>) {
    if (pedidos.current >= limiteDados) return;
    desbloquearSomRolagem();
    pedidos.current += 1;
    aguardar(pedidos.current);
    falhar("");

    try {
      const r = await enviar();
      if (!r) {
        falhar("Teste indisponível. Confira sua ficha e o acesso à campanha.");
        return;
      }
      receber(r);
    } catch {
      falhar("Não foi possível confirmar o teste. Confira o histórico antes de repetir.");
    } finally {
      pedidos.current -= 1;
      aguardar(pedidos.current);
    }
  }

  function testar(atributo: string, pericia?: string) {
    if (personagemId) void enviarRolagem(() => rolar(campanhaId, personagemId, { atributo, pericia, nucleo }));
  }

  function testarDado(faces: FacesDado) {
    void enviarRolagem(() => rolarDadoLivre(campanhaId, faces, personagemId));
  }

  if (!campanhaId) return children;
  function rever(r: Rolagem) {
    const chave = `reprise-${++numeroReprise.current}`;
    abrir(false);
    desbloquearSomRolagem();
    lancar(r, true, chave, performance.now());
  }

  const registros = (
    <>
      <small>{status} · Últimos 50</small>
      <ol aria-live="polite" tabIndex={0} aria-label="Resultados de testes">
        {lista.map(r => (
          <li key={r.id}>
            <time dateTime={r.criadaEm}>{new Date(r.criadaEm).toLocaleTimeString("pt-BR")}</time>
            <b>{r.personagem}</b>
            <Conta r={r} />
            <button type="button" disabled={dados.length >= limiteDados} onClick={() => rever(r)}>
              Rever lançamento
            </button>
          </li>
        ))}
      </ol>
      {!lista.length && <p className="mt-2">Nenhum teste carregado.</p>}
    </>
  );
  const historico = painelMestre ? (
    <aside className="vtt-mesa-ao-vivo" aria-labelledby="vtt-testes-ao-vivo">
      <div className="vtt-mesa-topo-dados">
        <h2 id="vtt-testes-ao-vivo">Testes ao vivo</h2>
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
        <button type="button" className="vtt-rolagens-botao-historico" aria-expanded={aberto} onClick={() => abrir(!aberto)}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <path d="M3 12a9 9 0 1 1 2.6 6.4M3 5v7h7m2-5v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Histórico de testes</span>
          <svg className="vtt-rolagens-seta-historico" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {aberto && <div className="vtt-rolagens-registros">{registros}</div>}
      </aside>
      <MenuDados />
    </div>
  );
  return (
    <Mesa.Provider value={personagemId ? testar : null}>
      <Historico.Provider value={historico}>
        <RolagemLivre.Provider value={dadosLivres ? testarDado : null}>{children}</RolagemLivre.Provider>
      </Historico.Provider>
      {dados.map(({ chave, r, rever, posicao, inicioMs }) => (
        <DadoD20
          key={chave}
          chave={chave}
          valor={r.dado}
          faces={eTipoDeDado(r.faces) ? r.faces : 20}
          tema={tema}
          posicao={posicao}
          bandeja={painelMestre ? bandeja : undefined}
          inicioMs={inicioMs}
          parar={parar}
          terminar={terminar}
          rever={rever}
        >
          <b>{r.personagem}</b>
          <Conta r={r} />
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
