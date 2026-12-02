"use client";

import { useActionState, useRef } from "react";
import { excluirConta } from "./actions";

export default function ExcluirConta() {
  const janela = useRef<HTMLDialogElement>(null);
  const [mensagem, enviar, excluindo] = useActionState(excluirConta, "");

  return (
    <>
      <button
        type="button"
        className="rounded-lg border border-rose-400/50 px-4 py-2 font-semibold text-rose-200 hover:bg-rose-950"
        onClick={() => janela.current?.showModal()}
      >
        Deletar conta
      </button>

      <dialog
        ref={janela}
        aria-labelledby="titulo-excluir-conta"
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-xl border border-rose-400/50 bg-zinc-950 p-5 text-zinc-100 backdrop:bg-black/75"
        onCancel={(evento) => { if (excluindo) evento.preventDefault(); }}
      >
        <h3 id="titulo-excluir-conta" className="text-xl font-bold">Deletar sua conta?</h3>
        <p className="mt-3 text-sm">
          Sua conta e todos os seus personagens serão apagados de forma permanente.
          Campanhas que você mestra serão encerradas, e os outros jogadores poderão continuar consultando as próprias fichas.
        </p>
        <form action={enviar} className="mt-4 grid gap-3">
          <label className="grid gap-2 text-sm">
            Senha atual
            <input name="senha" type="password" autoComplete="current-password" required className="vtt-auth-campo" />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input name="confirmacao" type="checkbox" required className="mt-1" />
            Confirmo que quero deletar minha conta e meus personagens.
          </label>
          <p role="status" className="text-sm text-rose-200 empty:hidden">{mensagem}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" disabled={excluindo} onClick={() => janela.current?.close()} className="rounded-lg border border-zinc-600 px-3 py-2">
              Cancelar
            </button>
            <button type="submit" disabled={excluindo} className="rounded-lg bg-rose-800 px-3 py-2 font-semibold text-white disabled:opacity-60">
              {excluindo ? "Deletando…" : "Confirmar exclusão"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
