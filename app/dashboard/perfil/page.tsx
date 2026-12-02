import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { nomeDaConta } from "../../../lib/supabase/conta";
import { criarClienteSupabase } from "../../../lib/supabase/server";
import FormularioConta from "../../conta/formulario-conta";
import { alterarSenha } from "./actions";
import ExcluirConta from "./excluir-conta";

async function ConteudoPerfil() {
  await connection();
  const supabase = await criarClienteSupabase();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return (
    <main className="vtt-campanha-detalhe">
      <Link href="/dashboard" className="vtt-auth-voltar">
        <span aria-hidden="true">←</span> Voltar ao painel
      </Link>
      <header className="vtt-auth-cartao vtt-campanha-cabecalho">
        <h1 className="text-3xl font-bold">Meu perfil</h1>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-zinc-300">Nome</dt>
            <dd className="mt-1 break-words">{nomeDaConta(user.user_metadata?.nome) || "Nome não informado"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-zinc-300">E-mail</dt>
            <dd className="mt-1 break-words">{user.email || "E-mail não informado"}</dd>
          </div>
        </dl>
      </header>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <section className="vtt-auth-cartao !w-full" aria-labelledby="titulo-alterar-senha">
          <h2 id="titulo-alterar-senha" className="text-xl font-semibold">Mudar senha</h2>
          <p className="mt-2 text-sm text-zinc-300">Depois de salvar, entre novamente com a nova senha.</p>
          <FormularioConta tipo="troca" action={alterarSenha} botao="Salvar nova senha" />
        </section>
        <section className="vtt-auth-cartao !w-full" aria-labelledby="titulo-deletar">
          <h2 id="titulo-deletar" className="text-xl font-semibold">Excluir conta</h2>
          <p className="mb-4 mt-2 text-sm text-zinc-300">Remova sua conta e todos os seus personagens do VTTETAS.</p>
          <ExcluirConta />
        </section>
      </div>
    </main>
  );
}

export default function Perfil() {
  return (
    <Suspense fallback={<p className="p-6">Carregando perfil…</p>}>
      <ConteudoPerfil />
    </Suspense>
  );
}
