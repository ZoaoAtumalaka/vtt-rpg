import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { sistemasCampanha } from "../../../nova/sistemas-campanha";
import { formatoUuid } from "../../edicao-campanha";
import FichaGenerica from "../_sistemas/generico/ficha";
import { validarModelo } from "../_sistemas/generico/modelo";
import "../_compartilhado/ficha-compacta.css";
import "../_compartilhado/rolagens-visual.css";
import CriacaoYacidia from "../_sistemas/yacidia/criacao";
import FormularioPersonagem from "../_sistemas/jujutsu/criacao/formulario-personagem";
import "../_compartilhado/ficha-visual.css";
import "../_compartilhado/criacao-visual.css";

type Props = {
  params: Promise<{ id: string }>;
};

async function CriacaoPersonagem({ params }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  const { id } = await params;
  if (!formatoUuid.test(id)) notFound();

  const campanha = await prisma.campanha.findFirst({
    where: {
      id,
      OR: [{ mestreId: { not: usuarioId }, participacoes: { some: { usuarioId } } }, { mestreId: usuarioId, sistema: "Generico" }],
    },
    select: { nome: true, sistema: true, sinopse: true, encerradaEm: true, modeloGenerico: true, mestreId:true },
  });

  if (!campanha) notFound();
  if (campanha.sistema === "Generico") {
    const modelo = validarModelo(campanha.modeloGenerico);
    if (!modelo || campanha.encerradaEm) redirect(`/dashboard/campanhas/${id}`);
    return <FichaGenerica campanhaId={id} campanhaNome={campanha.nome} modelo={modelo} mestre={campanha.mestreId===usuarioId}/>;
  }

  return (
    <main className="vtt-ficha vtt-criacao vtt-caderno-criacao" data-sistema={campanha.sistema.toLowerCase()}>
      <Link href={`/dashboard/campanhas/${id}`} className="vtt-ficha-voltar">
        Voltar à campanha
      </Link>

      <header className="vtt-auth-cartao vtt-ficha-cabecalho vtt-criacao-cabecalho">
        <div className="min-w-0">
          <h1 className="font-bold">Criar personagem</h1>
          <p className="vtt-ficha-contexto">Campanha · {campanha.nome}</p>
          {campanha.sinopse && (
            <p className="vtt-criacao-sinopse">{campanha.sinopse}</p>
          )}
        </div>
        <p className="vtt-criacao-sistema">
          {sistemasCampanha.find(sistema => sistema.id === campanha.sistema)?.nome ?? campanha.sistema}
        </p>
      </header>

      <div className="vtt-ficha-painel vtt-ficha-edicao vtt-criacao-painel">
        {campanha.encerradaEm ? (
          <p>Esta campanha foi encerrada e não aceita novos personagens.</p>
        ) : campanha.sistema === "Jujutsu" ? (
          <FormularioPersonagem campanhaId={id} />
        ) : campanha.sistema === "Yacidia" ? (
          <CriacaoYacidia campanhaId={id} />
        ) : (
          <p>A criação de personagens para este sistema ainda está em desenvolvimento.</p>
        )}
      </div>
    </main>
  );
}

export default function PaginaNovoPersonagem({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando criação de personagem…</p>}>
      <CriacaoPersonagem params={params} />
    </Suspense>
  );
}
