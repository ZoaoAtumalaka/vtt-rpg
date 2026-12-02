"use client";

import Link from "next/link";
import { useActionState } from "react";
import { validar } from "./actions";

export default function Cadastro() {
  const [mensagem, enviarFormulario, enviando] = useActionState(
    validar,
    "",
  );

  return (
    <main className="vtt-auth-pagina">
      <Link href="/" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Início
      </Link>

      <section className="vtt-auth-cartao" aria-labelledby="titulo-cadastro">
        <h1 id="titulo-cadastro" className="text-3xl font-semibold">
          Criar conta
        </h1>

        <form action={enviarFormulario} className="vtt-auth-formulario">
          <div className="grid gap-2">
            <label htmlFor="nome">Nome</label>
            <input
              id="nome"
              type="text"
              name="nome"
              autoComplete="name"
              maxLength={80}
              required
              className="vtt-auth-campo"
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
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
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
              className="vtt-auth-campo"
            />
          </div>

          <button
            type="submit"
            className="vtt-auth-botao"
            disabled={enviando}
          >
            {enviando ? "Criando conta…" : "Criar conta"}
          </button>

          <p role="status" className="text-sm empty:absolute">
            {mensagem}
          </p>
        </form>

        <p className="vtt-auth-alternativa">
          <Link href="/confirmar-email">Reenviar confirmação de e-mail</Link>
        </p>
        <p className="vtt-auth-alternativa">
          Já tem conta? <Link href="/login">Entrar</Link>
        </p>
      </section>
    </main>
  );
}