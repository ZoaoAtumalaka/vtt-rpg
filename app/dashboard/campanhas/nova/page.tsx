import Link from "next/link";
import FormularioCampanha from "./formulario-campanha";

export default function PaginaNovaCampanha() {
  return (
    <main className="vtt-auth-pagina">
      <Link href="/dashboard/campanhas" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Voltar às campanhas
      </Link>

      <section
        className="vtt-auth-cartao vtt-campanha-cartao"
        aria-labelledby="titulo-nova"
      >
        <h1 id="titulo-nova" className="text-3xl font-semibold">
          Criar campanha
        </h1>

        <FormularioCampanha />

        <p className="vtt-auth-alternativa">
          Tem um convite?{" "}
          <Link href="/dashboard/campanhas/entrar">Entrar em campanha</Link>
        </p>
      </section>
    </main>
  );
}