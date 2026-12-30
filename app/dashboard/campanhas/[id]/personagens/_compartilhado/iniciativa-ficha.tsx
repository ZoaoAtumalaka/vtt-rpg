"use client";

import { createBrowserClient } from "@supabase/ssr";
import Image from "next/image";
import { useEffect, useState } from "react";
import { lerIniciativa } from "../../iniciativa-actions";
import type { ItemIniciativa } from "../../iniciativa-ordem";
import "./iniciativa-ficha.css";

// Consulta da ordem de iniciativa na barra da ficha. Só leitura: quem altera é o mestre.
export default function IniciativaFicha({ campanhaId, aberta, alternar }: {
  campanhaId: string; aberta: boolean; alternar: () => void;
}) {
  const [itens, definirItens] = useState<ItemIniciativa[] | null>(null);
  const [erro, definirErro] = useState("");

  // Só consulta e escuta enquanto o painel está aberto.
  useEffect(() => {
    if (!aberta) return;
    const cliente = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    let ativo = true, ligado = false, pedido = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    async function atualizar() {
      const atual = ++pedido;
      try {
        const resposta = await lerIniciativa(campanhaId);
        if (!ativo || atual !== pedido) return;
        if ("itens" in resposta) { definirItens(resposta.itens); definirErro(""); }
        else definirErro(resposta.erro);
      } catch {
        if (ativo) definirErro("Não foi possível carregar a iniciativa.");
      }
    }
    const agendar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => { if (ativo && !document.hidden) void atualizar(); }, 120);
    };
    const canal = cliente.channel(`vtt-iniciativa:${campanhaId.toLowerCase()}`, { config: { private: true } })
      .on("broadcast", { event: "iniciativa" }, agendar);
    void cliente.realtime.setAuth().then(() => {
      if (ativo) canal.subscribe(estado => { ligado = estado === "SUBSCRIBED"; if (ligado) agendar(); });
    }).catch(() => undefined);
    const reserva = setInterval(() => { if (!ligado) agendar(); }, 10000);
    document.addEventListener("visibilitychange", agendar);
    window.addEventListener("online", agendar);
    void atualizar();
    return () => {
      ativo = false;
      clearTimeout(espera);
      clearInterval(reserva);
      document.removeEventListener("visibilitychange", agendar);
      window.removeEventListener("online", agendar);
      void cliente.removeChannel(canal);
    };
  }, [aberta, campanhaId]);

  return <aside aria-label="Iniciativa" className="vtt-rolagens-historico vtt-iniciativa-ficha">
    <button type="button" className="vtt-rolagens-botao-historico" aria-expanded={aberta} onClick={alternar}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" strokeLinecap="round" />
      </svg>
      <span>Iniciativa</span>
      <svg className="vtt-rolagens-seta-historico" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    {aberta && <div className="vtt-rolagens-registros">
      {erro && <p role="alert">{erro}</p>}
      {!itens ? !erro && <p>Carregando…</p> : !itens.length ? <p>Nenhum card na iniciativa.</p> : (
        <ol className="vtt-iniciativa-ordem">
          {itens.map(item => <li key={item.chave}>
            <span className="vtt-iniciativa-foto">
              {item.foto ? <Image src={item.foto} alt="" fill unoptimized /> : <span aria-hidden="true">{Array.from(item.nome.trim())[0] || "?"}</span>}
            </span>
            <b>{item.nome}</b>
            <output aria-label={`Iniciativa de ${item.nome}`}>{item.valor ?? "—"}</output>
          </li>)}
        </ol>
      )}
    </div>}
  </aside>;
}
