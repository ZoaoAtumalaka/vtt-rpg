import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { personagemEstaMorto } from "../../lib/estado-personagem";
import { prisma } from "../../lib/prisma";
import { criarClienteSupabase } from "../../lib/supabase/server";
import { sair } from "./actions";

type Props = {
  searchParams: Promise<{ aba?: string | string[] }>;
};

const classeCard =
  "block h-full rounded-xl border border-[#5a4529] bg-[#1e1914] p-5 " +
  "transition-colors hover:border-[var(--vtt-acento)] " +
  "focus-visible:outline-2 focus-visible:outline-offset-4 " +
  "focus-visible:outline-[var(--vtt-acento)]";

async function ConteudoDashboard({ searchParams }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const usuarioId = user.id;
  const nome = user.user_metadata?.nome;
  const nomeExibido = typeof nome === "string" ? nome.trim() : "";

  const { aba } = await searchParams;
  const mostrarPersonagens = aba === "personagens";

  return (
    <>
      <header className="vtt-inicio-cabecalho">
        <nav
          className="vtt-inicio-barra vtt-dashboard-barra"
          aria-label="Navegação do painel"
        >
          <Link
            href="/dashboard"
            className="vtt-inicio-marca vtt-dashboard-marca"
            aria-label="VTTETAS, voltar ao painel"
          >
            VT<span>TETAS</span>{" "}
            <span className="vtt-dashboard-simbolo" aria-hidden="true">(⊙)(⊙)</span>
          </Link>

          <div className="vtt-dashboard-abas">
            <Link
              href="/dashboard"
              className="vtt-inicio-login"
              aria-current={mostrarPersonagens ? undefined : "page"}
            >
              Minhas Campanhas
            </Link>
            <Link
              href="/dashboard?aba=personagens"
              className="vtt-inicio-login"
              aria-current={mostrarPersonagens ? "page" : undefined}
            >
              Meus Personagens
            </Link>
          </div>

          <div className="vtt-dashboard-sair flex items-center gap-1">
            <Link href="/dashboard/perfil" className="vtt-inicio-login max-[540px]:px-2">
              Meu perfil
            </Link>
            <form action={sair}>
              <button type="submit" className="vtt-inicio-login max-[540px]:px-2">Sair</button>
            </form>
          </div>
        </nav>
      </header>

      <main className="vtt-inicio-conteudo vtt-dashboard-conteudo">
        <p className="mb-2 text-sm text-[#d2c6b5]">
          {nomeExibido ? `Olá, ${nomeExibido}!` : "Olá!"}
        </p>

        {mostrarPersonagens ? (
          <MeusPersonagens usuarioId={usuarioId} />
        ) : (
          <MinhasCampanhas usuarioId={usuarioId} />
        )}
      </main>
    </>
  );
}

async function MinhasCampanhas({ usuarioId }: { usuarioId: string }) {
  const campanhas = await prisma.campanha.findMany({
    where: {
      encerradaEm: null,
      OR: [
        { mestreId: usuarioId },
        { participacoes: { some: { usuarioId } } },
      ],
    },
    select: {
      id: true,
      nome: true,
      sistema: true,
      sinopse: true,
      mestreId: true,
    },
    orderBy: { nome: "asc" },
  });

  return (
    <section aria-labelledby="titulo-campanhas">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 id="titulo-campanhas" className="text-3xl font-bold">Minhas Campanhas</h1>

        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/campanhas/entrar" className="vtt-inicio-login border border-[#5a4529]">
            Entrar com convite
          </Link>
          <Link href="/dashboard/campanhas/nova" className="vtt-inicio-botao">
            Criar campanha
          </Link>
        </div>
      </div>

      {campanhas.length === 0 ? (
        <p className="text-[#d2c6b5]">Você ainda não participa de nenhuma campanha.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campanhas.map((campanha) => (
            <li key={campanha.id} className="min-w-0">
              <Link href={`/dashboard/campanhas/${campanha.id}`} className={classeCard}>
                <p className="mb-1 text-sm text-[var(--vtt-acento)]">
                  {campanha.mestreId === usuarioId ? "Mestre" : "Jogador"}
                </p>

                <h2 className="break-words text-xl font-bold">{campanha.nome}</h2>
                <p className="break-words text-[#d2c6b5]">{campanha.sistema}</p>

                {campanha.sinopse && (
                  <p className="mt-3 line-clamp-3 break-words text-sm">{campanha.sinopse}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function MeusPersonagens({ usuarioId }: { usuarioId: string }) {
  const personagens = await prisma.personagem.findMany({
    where: { usuarioId },
    select: {
      id: true,
      nome: true,
      dados: true,
      campanhaId: true,
      participacao: { select: { campanha: { select: { nome: true, sistema: true, encerradaEm: true } } } },
    },
    orderBy: { nome: "asc" },
  });

  return (
    <section aria-labelledby="titulo-personagens">
      <h1 id="titulo-personagens" className="mb-6 text-3xl font-bold">Meus Personagens</h1>

      {personagens.length === 0 ? (
        <p className="text-[#d2c6b5]">
          Você ainda não tem personagens. Abra uma campanha para criar o primeiro.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {personagens.map((personagem) => {
            const campanha = personagem.participacao.campanha;

            return (
              <li key={personagem.id} className="min-w-0">
                <Link
                  href={`/dashboard/campanhas/${personagem.campanhaId}/personagens/${personagem.id}`}
                  className={classeCard}
                >
                  <h2 className="break-words text-xl font-bold">{personagem.nome}</h2>
                  <p className="mt-1 break-words text-sm text-[#d2c6b5]">
                    {campanha.nome} · {campanha.sistema}
                  </p>
                  {campanha.encerradaEm && (
                    <p className="mt-2 rounded-md text-sm font-semibold text-[#ffe0a1]">
                      Campanha encerrada
                    </p>
                  )}
                  {personagemEstaMorto(personagem.dados) && (
                    <p className="mt-2 inline-flex rounded-md bg-rose-950 px-2 py-1 text-sm font-semibold text-rose-100">
                      Morto
                    </p>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando painel…</p>}>
      <ConteudoDashboard searchParams={searchParams} />
    </Suspense>
  );
}