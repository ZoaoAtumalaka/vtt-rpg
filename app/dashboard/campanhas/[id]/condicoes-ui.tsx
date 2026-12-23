"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { alterarCondicoes, lerCondicoesDaFicha, levantarPersonagem } from "./condicoes-actions";
import { condicoesJujutsu, movimentoComCondicoes, regraCondicao, textoDuracao, type CondicaoAtiva, type EstadoCondicoes } from "./condicoes-jujutsu";
import { useTesteDaFicha } from "./personagens/_compartilhado/mesa-testes";
import { useCondicoesDoPainel } from "./recursos-ao-vivo";
import styles from "./condicoes.module.css";

const iconesCondicao: Record<string,string> = {atordoado:"✴",debilitado:"↓",confuso:"?",abalado:"◇",fraco:"−",pesado:"⬇",lento:"◷","terreno-dificil":"▧",flanqueado:"⚔",caido:"⤓",agarrado:"⛓",envenenado:"☠",sangrando:"◆"};
function RotulosCondicao({ condicao }: { condicao: CondicaoAtiva }) {
  return (
    <span className={styles.rotulos} data-condicao={condicao.id}>
      <i aria-hidden="true" className={styles.iconeCondicao}>{iconesCondicao[condicao.id]||"!"}</i>
      <strong>{regraCondicao(condicao.id)?.nome}</strong>
      <small>{textoDuracao(condicao)}</small>
    </span>
  );
}

export function CondicoesNaFicha({ campanhaId, personagemId, inicial, ativa }: {
  campanhaId: string; personagemId: string; inicial: EstadoCondicoes; ativa: boolean;
}) {
  const [atual, definirAtual] = useState(inicial);
  const [erroAcao, definirErroAcao] = useState("");
  const [pendente, executar] = useTransition();
  const testar = useTesteDaFicha();
  const router = useRouter();

  useEffect(() => {
    if (!ativa) return;

    const cliente = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    let montado = true;

    function receber(novo: EstadoCondicoes) {
      if (montado) definirAtual(anterior => novo.versao >= anterior.versao ? novo : anterior);
    }

    async function sincronizar() {
      if (!montado || document.hidden) return;
      const estado = await lerCondicoesDaFicha(campanhaId, personagemId).catch(() => null);
      if (estado) receber(estado);
    }

    const canal = cliente.channel(`vtt-condicoes:${personagemId.toLowerCase()}`, { config: { private: true } })
      .on("broadcast", { event: "condicoes" }, ({ payload }) => {
        if (payload?.personagemId === personagemId.toLowerCase()
          && Number.isInteger(payload.versao) && Array.isArray(payload.ativas)) receber(payload as EstadoCondicoes);
      })
      .on("broadcast", { event: "pv-condicao" }, () => { if (montado && !document.hidden) router.refresh(); });
    void cliente.realtime.setAuth().then(() => {
      if (montado) canal.subscribe(estado => { if (estado === "SUBSCRIBED") void sincronizar(); });
    }).catch(() => undefined);

    document.addEventListener("visibilitychange", sincronizar);
    return () => {
      montado = false;
      document.removeEventListener("visibilitychange", sincronizar);
      void cliente.removeChannel(canal);
    };
  }, [ativa, campanhaId, personagemId, router]);

  const { ativas } = atual.versao >= inicial.versao ? atual : inicial;
  return (
    <section className={styles.ficha} aria-label="Condições ativas">
      <h3>Condições ativas</h3>
      <div aria-live="polite">
        {ativas.length ? <ul className={styles.lista}>
          {ativas.map(condicao => (
            <li key={condicao.id} className={styles.efeito}>
              <RotulosCondicao condicao={condicao} />
              <p>{regraCondicao(condicao.id)?.efeito.replace("X PV", `${condicao.pv ?? "X"} PV`)}</p>
            </li>
          ))}
        </ul> : <p className={styles.vazio}>Nenhuma condição ativa.</p>}
      </div>
      {ativas.some(item => ["lento", "terreno-dificil", "agarrado"].includes(item.id)) &&
        <p className={styles.vazio}>Movimento por ação: {movimentoComCondicoes(ativas).toLocaleString("pt-BR")} m</p>}
      {ativa && ativas.some(item => item.id === "caido") &&
        <button type="button" className={styles.acao} disabled={pendente} onClick={() => {
          definirErroAcao("");
          executar(async () => {
            try {
              const novo = await levantarPersonagem(campanhaId, personagemId);
              if (!novo) definirErroAcao("Não foi possível levantar.");
              else definirAtual(anterior => novo.versao >= anterior.versao ? novo : anterior);
            } catch { definirErroAcao("Não foi possível levantar."); }
          });
        }}>Levantar (1 ação)</button>}
      {ativa && testar && ativas.some(item => item.id === "agarrado") &&
        <button type="button" className={styles.acao} disabled={pendente} onClick={() => {
          executar(async () => { await testar("vigor", undefined, { contexto: "escapar" }); });
        }}>Tentar escapar (1 ação)</button>}
      {erroAcao && <p className={styles.erro} role="alert">{erroAcao}</p>}
    </section>
  );
}

export function CondicoesNoCartao({ campanhaId, personagemId, inicial, editavel }: {
  campanhaId: string; personagemId: string; inicial: EstadoCondicoes; editavel: boolean;
}) {
  const { estados, receber } = useCondicoesDoPainel();
  const aoVivo = estados[personagemId];
  const { ativas, emTurno } = aoVivo && aoVivo.versao >= inicial.versao ? aoVivo : inicial;
  const precisaDeTurno = emTurno || ativas.some(item => item.id === "envenenado" || item.duracao === "turno");
  const painel = useRef<HTMLDetailsElement>(null);
  const [id, definirId] = useState<string>(condicoesJujutsu[0].id);
  const [duracao, definirDuracao] = useState<CondicaoAtiva["duracao"]>("turno");
  const [pendente, executar] = useTransition();
  const [erro, definirErro] = useState("");
  const regra = regraCondicao(id);
  const usaPV = regra && "usaPV" in regra;

  function salvar(alteracao: Parameters<typeof alterarCondicoes>[1]) {
    definirErro("");
    executar(async () => {
      try {
        const resultado = await alterarCondicoes(campanhaId, alteracao);
        if ("erro" in resultado) definirErro(resultado.erro);
        else {
          receber(resultado.atualizacoes);
          if (alteracao.tipo === "aplicar" && painel.current) painel.current.open = false;
        }
      } catch { definirErro("Não foi possível salvar a condição."); }
    });
  }

  function aplicar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!regra) return;
    const campos = new FormData(evento.currentTarget);
    salvar({ tipo: "aplicar", personagemId, condicao: {
      id: regra.id, duracao,
      rodadas: duracao === "rodadas" ? Number(campos.get("rodadas")) : null,
      pv: usaPV ? Number(campos.get("pv")) : null,
    } });
  }

  if (!editavel && !ativas.length) return null;
  return (
    <div className={styles.cartao}>
      {ativas.length > 0 && <ul className={styles.lista} aria-label="Condições ativas">
        {ativas.map(condicao => (
          <li key={condicao.id} className={styles.linha}>
            <RotulosCondicao condicao={condicao} />
            {editavel && <button type="button" className={styles.remover} disabled={pendente}
              aria-label={`Remover ${regraCondicao(condicao.id)?.nome}`}
              onClick={() => salvar({ tipo: "remover", personagemId, id: condicao.id })}>×</button>}
          </li>
        ))}
      </ul>}
      {editavel && precisaDeTurno && <button type="button" className={styles.acao} disabled={pendente}
        onClick={() => salvar({ tipo: emTurno ? "fim-turno" : "inicio-turno", personagemId })}>
        {emTurno ? "Encerrar turno" : "Iniciar turno"}
      </button>}
      {editavel && <details ref={painel}>
        <summary className={styles.acao}>Aplicar condição</summary>
        <form className={styles.formulario} onSubmit={aplicar}>
          <label>Condição <select value={id} disabled={pendente} onChange={e => definirId(e.target.value)}>
            {condicoesJujutsu.map(item => <option key={item.id} value={item.id}>{item.nome}</option>)}
          </select></label>
          <p>{regra?.efeito}</p>
          <label>Duração <select value={duracao} disabled={pendente}
            onChange={e => definirDuracao(e.target.value as CondicaoAtiva["duracao"])}>
            <option value="turno">Até o fim do próximo turno</option>
            <option value="rodadas">Por rodadas</option>
            <option value="manual">Até remover</option>
          </select></label>
          {duracao === "rodadas" && <label>Rodadas <input name="rodadas" type="number" min={1} max={99} defaultValue={1} required /></label>}
          {usaPV && <label>Valor em PV <input name="pv" type="number" min={1} max={9999} defaultValue={1} required /></label>}
          <button className={styles.acao} disabled={pendente}>{pendente ? "Salvando…" : "Aplicar"}</button>
        </form>
      </details>}
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
    </div>
  );
}

export function AvancarRodada({ campanhaId }: { campanhaId: string }) {
  const { receber } = useCondicoesDoPainel();
  const [pendente, executar] = useTransition();
  const [mensagem, definirMensagem] = useState("");
  return (
    <div className={styles.rodada}>
      <button type="button" disabled={pendente} className={styles.acao} onClick={() => {
        executar(async () => {
          try {
            const resultado = await alterarCondicoes(campanhaId, { tipo: "rodada" });
            if ("erro" in resultado) definirMensagem(resultado.erro);
            else {
              receber(resultado.atualizacoes);
              definirMensagem(resultado.atualizacoes.length
                ? "Duração das condições atualizada."
                : "Nenhuma condição com contador de rodadas.");
            }
          } catch { definirMensagem("Não foi possível avançar a rodada."); }
        });
      }}>{pendente ? "Avançando…" : "Avançar rodada"}</button>
      {mensagem && <small role="status">{mensagem}</small>}
    </div>
  );
}
