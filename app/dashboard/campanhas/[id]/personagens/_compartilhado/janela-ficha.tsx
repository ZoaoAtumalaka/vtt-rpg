"use client";

import { useId, useRef, type ReactNode } from "react";

export default function JanelaFicha({ titulo, children }: { titulo: string; children: ReactNode }) {
  const janela = useRef<HTMLDialogElement>(null);
  const abertura = useRef<HTMLButtonElement>(null);
  const tituloId = useId();

  return (
    <div className="vtt-ficha-atalho-modal">
      <button
        type="button"
        ref={abertura}
        className="vtt-ficha-botao-modal"
        aria-haspopup="dialog"
        onClick={() => janela.current?.showModal()}
      >
        {titulo}
      </button>
      <dialog ref={janela} className="vtt-ficha-modal" aria-labelledby={tituloId}
        onClose={() => abertura.current?.focus({ preventScroll: true })}>
        <div className="vtt-ficha-modal-topo">
          <h2 id={tituloId}>{titulo}</h2>
          <button type="button" className="vtt-ficha-botao-modal" onClick={() => janela.current?.close()}>
            Fechar
          </button>
        </div>
        {children}
      </dialog>
    </div>
  );
}
