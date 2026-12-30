"use client";

import { createBrowserClient } from "@supabase/ssr";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { lerRecursosAoVivo } from "./recursos-ao-vivo-actions";
import type { ResumoFicha, resumirFichaYacidia } from "./resumo-ficha";
import { recursosJujutsu } from "./personagens/_sistemas/jujutsu/ficha/recursos-jujutsu";
import type { AtualizacaoCondicoes, EstadoCondicoes } from "./condicoes-jujutsu";

type RecursosFicha = Pick<ResumoFicha, "recursos" | "restricaoCelestial"> & {
  recursosGenericos?: { id: string; nome: string; valor: string }[];
  recursosYacidia?: ReturnType<typeof resumirFichaYacidia>["recursosYacidia"];
};
type RecursosPorFicha = Record<string, RecursosFicha>;
const RecursosAoVivo = createContext<RecursosPorFicha>({});
const CondicoesAoVivo = createContext<{
  estados: Record<string, EstadoCondicoes>;
  receber: (atualizacoes: AtualizacaoCondicoes[]) => void;
}>({ estados: {}, receber: () => undefined });
const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function useRecursosDoPainel() {
  return useContext(RecursosAoVivo);
}

export function useCondicoesDoPainel() {
  return useContext(CondicoesAoVivo);
}

export function SincronizarRecursosMestre({ campanhaId, children }: { campanhaId: string; children: ReactNode }) {
  const [recursos, definirRecursos] = useState<RecursosPorFicha>({});
  const [estados, definirCondicoes] = useState<Record<string, EstadoCondicoes>>({});
  const receber = useCallback((atualizacoes: AtualizacaoCondicoes[]) => {
    definirCondicoes(anteriores => {
      const proximos = { ...anteriores };
      for (const { personagemId, versao, ativas, emTurno } of atualizacoes) {
        if (versao >= (proximos[personagemId]?.versao ?? 0)) proximos[personagemId] = { versao, ativas, emTurno };
      }
      return proximos;
    });
  }, []);

  useEffect(() => {
    const cliente = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    );
    const alterados = new Set<string>();
    let ativo = true;
    let consultando = false;
    let sincronizarTodos = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function consultar() {
      timer = undefined;
      if (!ativo || consultando || document.hidden || (!sincronizarTodos && !alterados.size)) return;
      const ids = sincronizarTodos || alterados.size > 100 ? undefined : [...alterados];
      sincronizarTodos = false;
      alterados.clear();
      consultando = true;
      try {
        const atualizacao = await lerRecursosAoVivo(campanhaId, ids);
        if (ativo && atualizacao) {
          definirRecursos(anteriores => ids ? { ...anteriores, ...atualizacao } : atualizacao);
          if (!ids) receber(Object.entries(atualizacao).flatMap(([personagemId, { condicoes }]) =>
            condicoes ? [{ personagemId, ...condicoes }] : []));
        }
      } catch {
        // O próximo evento ou retorno à aba tenta sincronizar novamente.
      } finally {
        consultando = false;
        if (sincronizarTodos || alterados.size) agendar();
      }
    }

    function agendar() {
      if (!ativo || consultando || timer !== undefined || document.hidden) return;
      timer = setTimeout(consultar, 150);
    }

    function sincronizar() {
      sincronizarTodos = true;
      agendar();
    }

    const canal = cliente.channel(`vtt-recursos:${campanhaId.toLowerCase()}`, { config: { private: true } })
      .on("broadcast", { event: "recursos" }, ({ payload }) => {
        const id: unknown = payload?.personagemId;
        if (typeof id !== "string" || !formatoUuid.test(id)) return;
        alterados.add(id);
        agendar();
      })
      .on("broadcast", { event: "condicoes" }, ({ payload }) => {
        if (!ativo || !payload || typeof payload.personagemId !== "string" || !formatoUuid.test(payload.personagemId)
            || !Number.isInteger(payload.versao) || !Array.isArray(payload.ativas)) return;
        receber([payload as AtualizacaoCondicoes]);
      });

    void cliente.realtime.setAuth().then(() => {
      if (ativo) canal.subscribe(estado => {
        if (estado === "SUBSCRIBED") sincronizar();
      });
    }).catch(() => {
      // Os valores iniciais da página continuam disponíveis.
    });

    sincronizar();
    document.addEventListener("visibilitychange", sincronizar);
    window.addEventListener("online", sincronizar);
    return () => {
      ativo = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sincronizar);
      window.removeEventListener("online", sincronizar);
      void cliente.removeChannel(canal);
    };
  }, [campanhaId, receber]);

  return (
    <RecursosAoVivo.Provider value={recursos}>
      <CondicoesAoVivo.Provider value={{ estados, receber }}>{children}</CondicoesAoVivo.Provider>
    </RecursosAoVivo.Provider>
  );
}

export function RecursosNoCartao({ personagemId, inicial }: { personagemId: string; inicial: RecursosFicha }) {
  const { recursos, restricaoCelestial, recursosYacidia, recursosGenericos } = useContext(RecursosAoVivo)[personagemId] ?? inicial;
  if (recursosGenericos) return recursosGenericos.length ? (
    <dl className="vtt-mesa-recursos" style={{gridTemplateColumns:"repeat(auto-fit,minmax(4rem,1fr))"}}>{recursosGenericos.map(({id,nome,valor}) => <div key={id} className="vtt-mestre-recurso"><dt>{nome}</dt><dd>{valor}</dd></div>)}</dl>
  ) : null;
  if (recursosYacidia) return (
    <dl className="vtt-mesa-recursos vtt-mesa-recursos-yacidia">
      {recursosYacidia.map(({ id, nome, valor }) => (
        <div key={id} data-recurso={id} className="vtt-mestre-recurso"><dt>{nome}</dt><dd>{valor}</dd></div>
      ))}
    </dl>
  );
  return (
    <dl className="vtt-mesa-recursos">
      {recursosJujutsu.map(({ id, nome }) => {
        const recurso = recursos?.[id];
        return (
          <div key={id} data-recurso={id} className="vtt-mestre-recurso">
            <dt>{id === "pea" && restricaoCelestial ? "PE" : nome}</dt>
            <dd>{recurso ? `${recurso.atual}/${recurso.maximo}` : "—"}</dd>
          </div>
        );
      })}
    </dl>
  );
}
