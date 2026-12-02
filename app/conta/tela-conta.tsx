import Link from "next/link";
import type { ReactNode } from "react";

export default function TelaConta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="vtt-auth-pagina">
      <Link href="/login" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Voltar ao login
      </Link>
      <section className="vtt-auth-cartao" aria-labelledby="titulo-conta">
        <h1 id="titulo-conta" className="text-3xl font-semibold">{titulo}</h1>
        {children}
      </section>
    </main>
  );
}
