"use client";

import { useActionState } from "react";
import { dicaSenha } from "../../lib/senha";

type Props = {
  action: (mensagem: string, formData: FormData) => Promise<string>;
  botao: string;
  tipo?: "email" | "senha" | "troca";
  token?: string;
};

export default function FormularioConta({ action, botao, tipo, token }: Props) {
  const [mensagem, enviar, enviando] = useActionState(action, "");

  return (
    <form action={enviar} className="vtt-auth-formulario">
      {token && <input type="hidden" name="token" value={token} />}
      {tipo === "email" && (
        <label className="grid gap-2">
          E-mail
          <input name="email" type="email" autoComplete="email" maxLength={254} required className="vtt-auth-campo" />
        </label>
      )}
      {tipo === "troca" && (
        <label className="grid gap-2">
          Senha atual
          <input name="atual" type="password" autoComplete="current-password" required className="vtt-auth-campo" />
        </label>
      )}
      {(tipo === "senha" || tipo === "troca") && (
        <>
          <label className="grid gap-2">
            Nova senha
            <input name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={128} required className="vtt-auth-campo" />
          </label>
          <label className="grid gap-2">
            Repita a nova senha
            <input name="confirmacao" type="password" autoComplete="new-password" minLength={8} maxLength={128} required className="vtt-auth-campo" />
          </label>
          <p className="text-sm text-zinc-300">{dicaSenha}</p>
        </>
      )}
      <button type="submit" className="vtt-auth-botao" disabled={enviando}>
        {enviando ? "Enviando…" : botao}
      </button>
      <p role="status" className="text-sm empty:hidden">{mensagem}</p>
    </form>
  );
}
