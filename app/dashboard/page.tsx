import { redirect } from "next/navigation";
import { criarClienteSupabase } from "../../lib/supabase/server";
import { sair } from "./actions";
import { connection } from "next/server";

export default async function Dashboard() {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims.sub) {
    redirect("/login");
  }

  const nome = data.claims.user_metadata?.nome;
  const nomeExibido = typeof nome === "string" && nome.trim()
    ? nome.trim()
    : "aventureiro";

  return (
    <main className="mx-auto w-full max-w-3xl p-6">

        <h1 className="text-3xl font-bold">Meu painel</h1>
        <p>Olá, {nomeExibido}!</p>

        <section className="mt-6">
            <h2>Minhas campanhas</h2>
            <p>Você ainda não participa de nenhuma campanha.</p>
        </section>

        <form action={sair}>
            <button type="submit" className="bg-white text-black rounded-full p-2">Sair</button>  
        </form>

    </main>
  );
}