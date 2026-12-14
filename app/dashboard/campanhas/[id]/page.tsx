import { HistoricoTestes, MesaTestes } from "./personagens/[personagemId]/mesa-testes";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { especies } from "./personagens/novo/especies-jujutsu";
import EncerrarCampanha from "./encerrar-campanha";
import ResumoPersonagensMestre from "./resumo-personagens-mestre";
import "./personagens/[personagemId]/rolagens-visual.css";

type Props = {
  params: Promise<{ id: string }>;
};

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function nomeDaEspecie(dados: unknown) {
  if (!dados || typeof dados !== "object" || !("especieId" in dados)) {
    return undefined;
  }

  const especieId = dados.especieId;
  return typeof especieId === "string"
    ? especies.find((especie) => especie.id === especieId)?.nome
    : undefined;
}

async function DetalhesCampanha({ params }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data: { user }, error } = await supabase.auth.getUser();
  const usuarioId = user?.id;

  if (error || !usuarioId) {
    redirect("/login");
  }

  const { id } = await params;

  if (!formatoUuid.test(id)) {
    notFound();
  }

  const campanha = await prisma.campanha.findFirst({
    where: {
      id,
      OR: [
        { mestreId: usuarioId },
        { participacoes: { some: { usuarioId } } },
      ],
    },
    select: {
      nome: true,
      sistema: true,
      sinopse: true,
      mestreId: true,
      codigoConvite: true,
      encerradaEm: true,
    },
  });

  if (!campanha) {
    notFound();
  }

  const souMestre = campanha.mestreId === usuarioId;
  const encerrada = campanha.encerradaEm !== null;
  const fichas = souMestre
    ? []
    : await prisma.personagem.findMany({
        where: { campanhaId: id, usuarioId },
        select: { id: true, nome: true, dados: true },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
      });
  const meusPersonagens = fichas.filter(({ dados }) => !personagemEstaMorto(dados));

  const mesaAoVivo = souMestre && campanha.sistema === "Jujutsu";

  return (
    <main className={mesaAoVivo ? "vtt-campanha-detalhe vtt-mesa-mestre" : "vtt-campanha-detalhe"}>
      <Link href="/dashboard" className={mesaAoVivo ? "vtt-auth-voltar vtt-mesa-voltar" : "vtt-auth-voltar"}>
        <span aria-hidden="true">←</span> Voltar ao painel
      </Link>

      {campanha.sistema === "Jujutsu" && !mesaAoVivo && (
        <div className="mb-3">
          <MesaTestes key={id} campanhaId={id} dadosLivres={!encerrada}><HistoricoTestes /></MesaTestes>
        </div>
      )}

      <header className="vtt-auth-cartao vtt-campanha-cabecalho">
        <p className="text-sm font-semibold text-[var(--vtt-acento)]">
          {campanha.sistema} · {souMestre ? "Mestre" : "Jogador"}
        </p>

        <h1 className="mt-2 break-words text-3xl font-bold sm:text-4xl">
          {campanha.nome}
        </h1>

        {campanha.sinopse && (mesaAoVivo ? (
          <details className="vtt-mesa-sinopse">
            <summary>Sinopse</summary>
            <p className="mt-2 max-w-[85ch] whitespace-pre-wrap break-words">{campanha.sinopse}</p>
          </details>
        ) : (
          <p className="mt-4 max-w-[65ch] whitespace-pre-wrap break-words text-[#d2c6b5]">
            {campanha.sinopse}
          </p>
        ))}

        {encerrada && (
          <p className="mt-4 rounded-md text-sm font-semibold text-[#ffe0a1]">Campanha encerrada</p>
        )}

        {souMestre && !encerrada && campanha.codigoConvite && (
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span>Código de convite</span>
            <code className="break-all rounded-md bg-black/30 px-2 py-1 text-[var(--vtt-acento)]">
              {campanha.codigoConvite}
            </code>
          </p>
        )}
      </header>

      {mesaAoVivo ? (
        <div className="vtt-mesa-colunas">
          <div className="vtt-mesa-personagens">
            <ResumoPersonagensMestre campanhaId={id} compacto />
          </div>
          <MesaTestes key={id} campanhaId={id} painelMestre dadosLivres={!encerrada}><HistoricoTestes /></MesaTestes>
        </div>
      ) : souMestre ? (
        <ResumoPersonagensMestre campanhaId={id} />
      ) : (
        <section aria-labelledby="meus-personagens">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="meus-personagens" className="text-xl font-bold">
              Meus personagens
            </h2>

            {!encerrada && (
              <Link
                href={`/dashboard/campanhas/${id}/personagens/novo`}
                className="vtt-inicio-botao"
              >
                Criar personagem
              </Link>
            )}
          </div>

          {meusPersonagens.length === 0 ? (
            <p className="text-[#d2c6b5]">Você ainda não tem personagens ativos nesta campanha.</p>
          ) : (
            <ul className="vtt-campanha-personagens">
              {meusPersonagens.map((personagem) => {
                const especie = campanha.sistema === "Jujutsu"
                  ? nomeDaEspecie(personagem.dados)
                  : undefined;

                return (
                  <li key={personagem.id} className="min-w-0">
                    <Link
                      href={`/dashboard/campanhas/${id}/personagens/${personagem.id}`}
                      className="vtt-campanha-personagem"
                    >
                      <h3 className="font-semibold">{personagem.nome}</h3>
                      {especie && <p className="mt-1 text-sm text-[#d2c6b5]">{especie}</p>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
      {souMestre && !encerrada && <EncerrarCampanha campanhaId={id} nome={campanha.nome} />}
    </main>
  );
}

export default function PaginaCampanha({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando campanha…</p>}>
      <DetalhesCampanha params={params} />
    </Suspense>
  );
}
