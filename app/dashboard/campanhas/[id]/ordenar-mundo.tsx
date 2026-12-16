"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { moverPaginaMundo } from "./mundo-actions";

export function OrdenarMundo({ campanhaId, children }: { campanhaId: string; children: ReactNode }) {
  const [erro, mover, movendo] = useActionState(moverPaginaMundo.bind(null, campanhaId), "");

  return (
    <form action={mover} aria-busy={movendo}>
      {children}
      {erro && <p className="vtt-campanha-status" role="alert">{erro}</p>}
    </form>
  );
}

export function SetasMundo({ id, titulo, primeira, ultima }: {
  id: string; titulo: string; primeira: boolean; ultima: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <div className="vtt-mundo-setas">
      <button type="submit" name="mover" value={`${id}:subir`} disabled={pending || primeira}
        aria-label={`Subir ${titulo}`} title="Subir página">↑</button>
      <button type="submit" name="mover" value={`${id}:descer`} disabled={pending || ultima}
        aria-label={`Descer ${titulo}`} title="Descer página">↓</button>
    </div>
  );
}
