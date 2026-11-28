"use client";

import { useActionState, useRef, useState } from "react";
import { encerrarCampanha } from "./encerrar-actions";

const botao =
  "min-h-11 rounded-lg border border-rose-400/60 bg-rose-950 px-4 py-2 font-semibold text-rose-100 hover:bg-rose-900 disabled:opacity-60";

export default function EncerrarCampanha({ campanhaId, nome }: { campanhaId: string; nome: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [nomeDigitado, setNomeDigitado] = useState("");
  const [erro, enviar, encerrando] = useActionState(encerrarCampanha.bind(null, campanhaId), "");

  return (
    <section
      className="mt-8 rounded-xl border border-rose-400/30 bg-[#1d1915] p-4 sm:p-6"
      aria-label="Ações da campanha"
    >
      <button type="button" className={botao} onClick={() => modal.current?.showModal()}>
        Encerrar campanha
      </button>

      <dialog
        ref={modal}
        aria-labelledby="titulo-encerramento"
        aria-describedby="efeito-encerramento"
        onClose={() => setNomeDigitado("")}
        onCancel={(evento) => { if (encerrando) evento.preventDefault(); }}
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-xl border border-[#8b7150] bg-[#211910] p-5 text-[#f7f2e8] shadow-2xl backdrop:bg-black/75 sm:p-7"
      >
        <h2 id="titulo-encerramento" className="text-xl font-bold">Encerrar campanha</h2>
        <p id="efeito-encerramento" className="mt-2 text-sm text-[#dfcdb2]">
          A campanha sai do painel e deixa de aceitar convites e novos personagens.
          As fichas e os retratos continuam em Meus Personagens.
        </p>

        <form action={enviar} aria-busy={encerrando} className="mt-5 grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="confirmar-encerramento">Digite o nome da campanha</label>
            <p id="nome-da-campanha" className="break-words font-semibold text-[#ffe0a1]">{nome}</p>
            <input
              id="confirmar-encerramento"
              name="nome"
              aria-describedby="nome-da-campanha"
              className="vtt-auth-campo"
              autoComplete="off"
              spellCheck={false}
              required
              value={nomeDigitado}
              onChange={(evento) => setNomeDigitado(evento.target.value)}
            />
          </div>

          {erro && <p role="alert" className="text-sm text-rose-200">{erro}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={encerrando}
              onClick={() => modal.current?.close()}
              className="min-h-11 rounded-lg border border-[#8b7150] px-4 py-2 hover:bg-[#382a19] disabled:opacity-60"
            >
              Cancelar
            </button>
            <button type="submit" disabled={encerrando || nomeDigitado.trim() !== nome.trim()} className={botao}>
              {encerrando ? "Encerrando…" : "Confirmar encerramento"}
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}