import Link from "next/link";
import FormularioConvite from "./formulario-convite";

export default function PaginaEntrarCampanha() {
  return (
    <main className="vtt-auth-pagina">
      <Link href="/dashboard/campanhas" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Voltar às campanhas
      </Link>

      <section
        className="vtt-auth-cartao vtt-campanha-cartao"
        aria-labelledby="titulo-entrar"
      >
        <h1 id="titulo-entrar" className="text-3xl font-semibold">
          Entrar em campanha
        </h1>

        <p className="mt-2 text-sm text-[#d2c6b5]">
          Peça ao mestre o código de convite da campanha.
        </p>

        <FormularioConvite />

        <p className="vtt-auth-alternativa">
          Quer mestrar?{" "}
          <Link href="/dashboard/campanhas/nova">Criar campanha</Link>
        </p>
      </section>
    </main>
  );
}