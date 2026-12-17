import { HistoricoTestes, MesaTestes } from "./personagens/[personagemId]/mesa-testes";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { lerIdRetrato, urlRetrato } from "../../../../lib/retrato-personagem";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { especies } from "./personagens/novo/especies-jujutsu";
import EncerrarCampanha from "./encerrar-campanha";
import ResumoPersonagensMestre from "./resumo-personagens-mestre";
import MundoCampanha from "./mundo-campanha";
import PainelMestre from "./painel-mestre";
import { formatoUuid } from "./edicao-campanha";
import "./personagens/[personagemId]/rolagens-visual.css";
import "./campanha-visual.css";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string; pagina?: string; novo?: string; editar?: string }>;
};

function nomeDaEspecie(dados: unknown) {
  if (!dados || typeof dados !== "object" || !("especieId" in dados)) {
    return undefined;
  }

  const especieId = dados.especieId;
  return typeof especieId === "string"
    ? especies.find((especie) => especie.id === especieId)?.nome
    : undefined;
}

async function DetalhesCampanha({ params, searchParams }: Props) {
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
  const consulta = await searchParams;
  const aba = consulta.aba === "mundo" || consulta.aba === "historico" ? consulta.aba : "personagens";
  const caminho = `/dashboard/campanhas/${id}`;
  const secoes = [
    { id: "personagens", nome: souMestre ? "Personagens da campanha" : "Seus personagens" },
    { id: "mundo", nome: "Mundo" },
    { id: "historico", nome: "Histórico de testes" },
  ];
  const fichas = souMestre || aba !== "personagens"
    ? []
    : await prisma.personagem.findMany({
        where: { campanhaId: id, usuarioId },
        select: { id: true, nome: true, dados: true },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
      });
  const meusPersonagens = fichas.filter(({ dados }) => !personagemEstaMorto(dados));

  return (
    <main className="vtt-campanha-aberta">
      <header className="vtt-campanha-capa">
        <Link href="/dashboard/campanhas" className="vtt-campanha-voltar">← Voltar às campanhas</Link>
        <div className="vtt-campanha-capa-texto">
          <p className="vtt-campanha-contexto">
            <span>{campanha.sistema}</span><span>{souMestre ? "Mestre" : "Jogador"}</span>
            {encerrada && <span>Encerrada</span>}
          </p>
          <h1>{campanha.nome}</h1>
          {campanha.sinopse && <p className="vtt-campanha-sinopse">{campanha.sinopse}</p>}
          {souMestre && !encerrada && campanha.codigoConvite && (
            <p className="vtt-campanha-convite">Código de convite <code>{campanha.codigoConvite}</code></p>
          )}
        </div>
      </header>

      <MesaTestes key={id} campanhaId={id} painelMestre={aba === "historico"} dadosLivres={!encerrada}>
        <section className="vtt-campanha-corpo" aria-label="Seções da campanha">
          <nav className="vtt-campanha-abas" aria-label="Navegação da campanha">
            {secoes.map(secao => (
              <Link key={secao.id} href={secao.id === "personagens" ? caminho : `${caminho}?aba=${secao.id}`}
                aria-current={aba === secao.id ? "page" : undefined}>
                {secao.nome}
              </Link>
            ))}
          </nav>

          {aba === "historico" ? <HistoricoTestes />
            : aba === "mundo" ? (
              <MundoCampanha campanhaId={id} usuarioId={usuarioId} podeEditar={souMestre && !encerrada} escolhida={consulta.pagina}
                nova={consulta.novo === "1"} editar={consulta.editar === "1"} />
            ) : souMestre ? (
              <ResumoPersonagensMestre campanhaId={id} compacto />
            ) : (
              <section aria-labelledby="meus-personagens">
                <div className="vtt-campanha-secao-topo">
                  <h2 id="meus-personagens">Seus personagens</h2>
                  {!encerrada && <Link href={caminho + "/personagens/novo"} className="vtt-campanha-primario">
                    + Criar personagem
                  </Link>}
                </div>
                {!meusPersonagens.length ? <p>Você ainda não tem personagens ativos nesta campanha.</p> : (
                  <ul className="vtt-campanha-fichas">
                    {meusPersonagens.map(personagem => {
                      const retrato = lerIdRetrato(personagem.dados);
                      const especie = campanha.sistema === "Jujutsu" ? nomeDaEspecie(personagem.dados) : undefined;
                      return (
                        <li key={personagem.id}>
                          <Link href={`${caminho}/personagens/${personagem.id}`}>
                            {retrato ? <Image src={urlRetrato(id, personagem.id, retrato)} width={84} height={84}
                              alt="" unoptimized className="vtt-campanha-ficha-retrato" />
                              : <span aria-hidden="true" className="vtt-campanha-ficha-inicial">{personagem.nome[0]}</span>}
                            <div><h3>{personagem.nome}</h3>{especie && <p>{especie}</p>}</div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
        </section>
      </MesaTestes>
      {souMestre && <PainelMestre campanhaId={id} usuarioId={usuarioId} encerrada={encerrada} />}
      {souMestre && !encerrada && aba === "personagens" && <EncerrarCampanha campanhaId={id} nome={campanha.nome} />}
    </main>
  );
}

export default function PaginaCampanha(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando campanha…</p>}>
      <DetalhesCampanha {...props} />
    </Suspense>
  );
}
