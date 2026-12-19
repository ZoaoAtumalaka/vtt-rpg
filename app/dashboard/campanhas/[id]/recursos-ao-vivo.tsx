"use client";

import { createBrowserClient } from "@supabase/ssr";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { lerRecursosAoVivo } from "./recursos-ao-vivo-actions";
import type { ResumoFicha } from "./resumo-ficha";
import { recursosJujutsu } from "./personagens/[personagemId]/recursos-jujutsu";

type RecursosFicha = Pick<ResumoFicha, "recursos" | "restricaoCelestial">;
type RecursosPorFicha = Record<string, RecursosFicha>;
const RecursosAoVivo = createContext<RecursosPorFicha>({});
const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function SincronizarRecursosMestre({ campanhaId, children }: { campanhaId: string; children: ReactNode }) {
  const [recursos, definirRecursos] = useState<RecursosPorFicha>({});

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
        if (ativo && atualizacao) definirRecursos(anteriores => ids ? { ...anteriores, ...atualizacao } : atualizacao);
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
      });

    void cliente.realtime.setAuth().then(() => {
      if (ativo) canal.subscribe(estado => {
        if (estado === "SUBSCRIBED") sincronizar();
      });
    }).catch(() => {
      // Os valores iniciais da página continuam disponíveis.
    });

    document.addEventListener("visibilitychange", sincronizar);
    return () => {
      ativo = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", sincronizar);
      void cliente.removeChannel(canal);
    };
  }, [campanhaId]);

  return <RecursosAoVivo.Provider value={recursos}>{children}</RecursosAoVivo.Provider>;
}

export function RecursosNoCartao({ personagemId, inicial }: { personagemId: string; inicial: RecursosFicha }) {
  const { recursos, restricaoCelestial } = useContext(RecursosAoVivo)[personagemId] ?? inicial;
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
