import { compactar } from "./mesa/resumo";
import { validarModelo } from "./personagens/_sistemas/generico/modelo";
import { autorRolagem } from "./personagens/_compartilhado/autor-rolagem";
import { PreferenciasJogador } from "./personagens/_compartilhado/tema-ficha";
import Tutorial from "../../tour-site";
import { HistoricoTestes, MesaTestes } from "./personagens/_compartilhado/mesa-testes";
import { lerIdRetrato, urlRetrato } from "@/lib/retrato-personagem";
import AbrirMesa from "./mesa/abrir";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import CartaoPersonagem from "../../personagens/cartao-personagem";
import estilosCartao from "../../personagens/cartao-personagem.module.css";
import { resumirFicha } from "./resumo-ficha";
import EncerrarCampanha from "./encerrar-campanha";
import ResumoPersonagensMestre from "./resumo-personagens-mestre";
import MundoCampanha from "./mundo-campanha";
import { IdentidadeCampanha, NpcsCampanha } from "./identidade-ui";
import PainelMestre from "./painel-mestre";
import Combate from "./combate";
import Iniciativa from "./iniciativa";
import { lerListaIniciativa } from "./iniciativa-dados";
import { formatoUuid } from "./edicao-campanha";
import "./personagens/_compartilhado/rolagens-visual.css";
import "./campanha-visual.css";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string; pagina?: string; novo?: string; editar?: string }>;
};

async function DetalhesCampanha({ params, searchParams }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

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
      modeloGenerico: true, capaUrl: true, fundoUrl: true, capaId:true, fundoId:true,
    },
  });

  if (!campanha) {
    notFound();
  }

  const souMestre = campanha.mestreId === usuarioId;
  const generico = campanha.sistema === "Generico";
  const publicado = !generico || Boolean(campanha.modeloGenerico);
  if (!publicado && !souMestre) notFound();
  const encerrada = campanha.encerradaEm !== null;
  const consulta = await searchParams;
  const aba = consulta.aba === "mesa" ? "mesa" : consulta.aba === "combate" || consulta.aba === "npcs" ? "combate" : consulta.aba === "mundo" || consulta.aba === "historico" ? consulta.aba : "personagens";
  const caminho = `/dashboard/campanhas/${id}`;
  const capaUrl=campanha.capaId?`${caminho}/arte?tipo=capa&v=${campanha.capaId}`:campanha.capaUrl;
  const fundoUrl=campanha.fundoId?`${caminho}/arte?tipo=fundo&v=${campanha.fundoId}`:campanha.fundoUrl;
  const secoes = [
    { id: "personagens", nome: souMestre ? "Personagens da campanha" : "Seus personagens" },
    { id: "mundo", nome: "Mundo" },
    { id: "historico", nome: "Histórico de testes" },
    { id: "combate", nome: "Combate" },
    { id: "mesa", nome: "Mesa virtual" },
  ];
  const [iniciativa, npcs] = await Promise.all([
    aba === "combate" ? lerListaIniciativa(id, souMestre) : [],
    souMestre && aba === "combate"
      ? prisma.npcCampanha.findMany({ where: { campanhaId: id }, orderBy: [{ tipo: "asc" }, { nome: "asc" }] })
      : [],
  ]);
  const [personagensMesa, npcsMesa] = aba === "mesa" && souMestre ? await Promise.all([
    prisma.$queryRaw<{id: string; usuarioId: string; nome: string; retratoId: string | null}[]>`
      SELECT id, "usuarioId", nome, dados->>'retratoId' AS "retratoId" FROM public."Personagem"
      WHERE "campanhaId" = ${id}::uuid ORDER BY nome, id`,
    prisma.npcCampanha.findMany({
      where: { campanhaId: id }, orderBy: { nome: "asc" },
      select: { id: true, nome: true, tipo: true, vida: true, vidaMax: true, defesa: true },
    }),
  ]) : [[], []];
  const controles = personagensMesa.map(p => {
    const foto = lerIdRetrato(p);
    return { id: p.id, nome: p.nome, usuarioId: p.usuarioId, foto: foto ? urlRetrato(id, p.id, foto) : null };
  });
  const fichas = souMestre || (aba !== "personagens" && aba !== "mesa")
    ? []
    : await prisma.personagem.findMany({
        where: { campanhaId: id, usuarioId },
        select: { id: true, nome: true, dados: true },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
      });
  const meusPersonagens = fichas.filter(({ dados }) => !personagemEstaMorto(dados));

  const modelo = generico && aba === "mesa" ? validarModelo(campanha.modeloGenerico) : null;
  const corpo = (
        <section className="vtt-campanha-corpo" aria-label="Seções da campanha">
          <nav className="vtt-campanha-abas" aria-label="Navegação da campanha">
            {secoes.map(secao => (
              <Link data-tour={secao.id} key={secao.id} href={secao.id === "personagens" ? caminho : `${caminho}?aba=${secao.id}`}
                aria-current={aba === secao.id ? "page" : undefined}>
                {secao.nome}
              </Link>
            ))}
          </nav>

          {aba === "mesa" ? <AbrirMesa key={id} publicado={publicado} sistema={generico ? "Generico" : campanha.sistema === "Yacidia" ? "Yacidia" : "Jujutsu"}
              fichas={meusPersonagens.map(p => compactar(id,campanha.sistema,modelo,p))} chave={usuarioId + ":" + id} campanha={id} mestre={souMestre} encerrada={encerrada} controles={controles} npcs={npcsMesa} /> : aba === "combate" ? (() => {
            const lista = <Iniciativa key={id} campanhaId={id} inicial={iniciativa} editavel={souMestre && !encerrada}
              npcs={npcs.map(npc => ({ id: npc.id, nome: npc.nome, tipo: npc.tipo }))}/>;
            return souMestre ? <Combate iniciativa={lista} npcs={<NpcsCampanha campanhaId={id} npcs={npcs} encerrada={encerrada}/>}/> : lista;
          })() : aba === "historico" ? <HistoricoTestes />
            : aba === "mundo" ? (
              <MundoCampanha campanhaId={id} usuarioId={usuarioId} podeEditar={souMestre && !encerrada} escolhida={consulta.pagina}
                nova={consulta.novo === "1"} editar={consulta.editar === "1"} />
            ) : souMestre ? (
              <Suspense key={id} fallback={<p role="status">Carregando personagens…</p>}>
                <ResumoPersonagensMestre campanhaId={id} usuarioId={usuarioId} campanha={campanha} />
              </Suspense>
            ) : (
              <section aria-labelledby="meus-personagens">
                <div className="vtt-campanha-secao-topo">
                  <h2 id="meus-personagens">Seus personagens</h2>
                  {!encerrada && <Link href={caminho + "/personagens/novo"} className="vtt-campanha-primario">
                    + Criar personagem
                  </Link>}
                </div>
                {!meusPersonagens.length ? <p>Você ainda não tem personagens ativos nesta campanha.</p> : (
                  <ul className={`${estilosCartao.grade} vtt-grade-compacta`}>
                    {meusPersonagens.map(personagem => {
                      const resumo = campanha.sistema === "Jujutsu" ? resumirFicha(personagem.dados) : undefined;
                      return (
                        <li key={personagem.id}>
                          <CartaoPersonagem campanhaId={id} personagem={personagem}
                            especie={resumo?.especie} estilo={resumo?.estilo} nivel={resumo?.nivel} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}
        </section>
  );
  return (
    <main data-mesa={aba === "mesa" || undefined} className="vtt-campanha-aberta" style={fundoUrl ? {backgroundImage:`linear-gradient(#171310ba,#171310e8),url(${JSON.stringify(fundoUrl)})`,backgroundSize:"cover",backgroundPosition:"center",backgroundAttachment:"fixed"}:undefined}>
      <header className="vtt-campanha-capa" style={capaUrl ? {backgroundImage:`linear-gradient(90deg,#100d0be8,#100d0b42),url(${JSON.stringify(capaUrl)})`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}>
        <Link data-tour="voltar" href="/dashboard/campanhas" className="vtt-campanha-voltar">← Voltar às campanhas</Link>
        <div className="vtt-campanha-capa-texto">
          <p className="vtt-campanha-contexto">
            <Tutorial campanha usuario={usuarioId} feito={data?.claims.user_metadata?.tour_site_v1 === true} />
            <span>{generico ? "Sistema Genérico" : campanha.sistema}</span><span>{souMestre ? "Mestre" : "Jogador"}</span>
            {encerrada && <span>Encerrada</span>}
          </p>
          <h1>{campanha.nome}</h1>
          {campanha.sinopse && <p className="vtt-campanha-sinopse">{campanha.sinopse}</p>}
          {souMestre && !encerrada && <div className="vtt-campanha-ferramentas">
            {publicado && campanha.codigoConvite && (
              <p className="vtt-campanha-convite">Código de convite <code>{campanha.codigoConvite}</code></p>
            )}
            <IdentidadeCampanha id={id} capa={campanha.capaUrl} fundo={campanha.fundoUrl} capaId={campanha.capaId} fundoId={campanha.fundoId}/>
          </div>}
          {generico && souMestre && !encerrada && <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link href={caminho + "/modelo"} className="vtt-campanha-primario">{publicado ? "Editar modelo de ficha" : "Construir modelo de ficha"}</Link>
            {!publicado && <p>Convites bloqueados até publicar o modelo.</p>}
            {publicado && <Link href={caminho + "/personagens/novo"} className="vtt-campanha-primario">+ Criar personagem</Link>}
          </div>}
        </div>
      </header>

      {aba === "mesa" ? <PreferenciasJogador autor={autorRolagem(id,usuarioId)} conta={autorRolagem("preferencias",usuarioId)}>{corpo}</PreferenciasJogador> :
      <MesaTestes key={id} campanhaId={id} painelMestre={aba === "historico"} podeRolarSecreto={souMestre} dadosLivres={!encerrada && publicado}>
        {corpo}
      </MesaTestes>}
      {souMestre && (
        <Suspense key={`painel-${id}`} fallback={<p role="status">Carregando ferramentas do mestre…</p>}>
          <PainelMestre campanhaId={id} usuarioId={usuarioId} encerrada={encerrada} />
        </Suspense>
      )}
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
