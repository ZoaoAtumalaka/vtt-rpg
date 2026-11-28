"use client";

import Link from "next/link";
import { useActionState } from "react";
import { testarLogin } from "./actions";

export default function Login() {
  const [mensagem, enviarFormulario, enviando] = useActionState(
    testarLogin,
    "",
  );

  return (
    <main className="vtt-auth-pagina">
      <Link href="/" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Início
      </Link>

      <section className="vtt-auth-cartao" aria-labelledby="titulo-login">
        <h1 id="titulo-login" className="text-3xl font-semibold">
          Fazer login
        </h1>

        <form action={enviarFormulario} className="vtt-auth-formulario">
          <div className="grid gap-2">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="username"
              required
              className="vtt-auth-campo"
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              name="senha"
              autoComplete="current-password"
              required
              className="vtt-auth-campo"
            />
          </div>

          <button
            type="submit"
            className="vtt-auth-botao"
            disabled={enviando}
          >
            {enviando ? "Entrando…" : "Entrar"}
          </button>

          <p role="status" className="text-sm empty:absolute">
            {mensagem}
          </p>
        </form>

        <p className="vtt-auth-alternativa">
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </p>
      </section>
    </main>
  );
}