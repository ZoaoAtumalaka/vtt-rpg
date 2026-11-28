"use client";

import { useActionState } from "react";
import { entrarCampanha } from "./actions";

export default function FormularioConvite() {
  const [mensagem, enviar, entrando] = useActionState(entrarCampanha, "");

  return (
    <form action={enviar} className="vtt-auth-formulario">
      <div className="grid gap-2">
        <label htmlFor="codigo-convite">Código de convite</label>
        <input
          id="codigo-convite"
          name="codigoConvite"
          type="text"
          required
          autoComplete="off"
          spellCheck={false}
          className="vtt-auth-campo"
        />
      </div>
      <button type="submit" className="vtt-auth-botao" disabled={entrando}>
        {entrando ? "Entrando…" : "Entrar"}
      </button>
      {mensagem && <p role="alert" className="text-sm text-rose-200">{mensagem}</p>}
    </form>
  );
}