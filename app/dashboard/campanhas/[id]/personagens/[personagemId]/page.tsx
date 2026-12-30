import { autorRolagem } from "../_compartilhado/autor-rolagem";
import { PreferenciasJogador } from "../_compartilhado/tema-ficha";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import { formatoUuid } from "../../edicao-campanha";
import FichaGenerica from "../_sistemas/generico/ficha";
import { validarModelo } from "../_sistemas/generico/modelo";
import FichaJujutsu from "../_sistemas/jujutsu/ficha/ficha";
import FichaYacidia from "../_sistemas/yacidia/ficha";
import "../_compartilhado/ficha-visual.css";
import "../_compartilhado/rolagens-visual.css";
import "../_compartilhado/ficha-compacta.css";

type Props = {
  params: Promise<{ id: string; personagemId: string }>;
  searchParams: Promise<{
    aba?: string | string[];
    editar?: string | string[];
  }>;
};

async function ConteudoFichaPersonagem({ params, searchParams }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) {
    redirect("/login");
  }

  const { id: campanhaId, personagemId } = await params;

  if (!formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) {
    notFound();
  }

  // A chave composta de Personagem aponta para a participação do dono.
  const [linha] = await prisma.$queryRaw<{
    id: string; nome: string; dados: import("@/generated/prisma/client").Prisma.JsonValue;
    campanhaNome: string; sistema: string; encerradaEm: Date | null; mestreId: string; modeloGenerico: unknown;
  }[]>`
    SELECT p.id, p.nome, p.dados, c.nome AS "campanhaNome", c.sistema,
           c."encerradaEm", c."mestreId", c."modeloGenerico"
    FROM public."Personagem" p
    JOIN public."Campanha" c ON c.id = p."campanhaId"
    WHERE p.id = ${personagemId}::uuid AND c.id = ${campanhaId}::uuid
      AND (p."usuarioId" = ${usuarioId}::uuid OR c."mestreId" = ${usuarioId}::uuid)`;
  if (!linha) notFound();

  const { id, nome, dados, campanhaNome, ...detalhes } = linha;
  const personagem = { id, nome, dados };
  const campanha = { nome: campanhaNome, ...detalhes };
  const consulta = await searchParams;
  const comPreferencias = (ficha: React.ReactNode) => (
    <PreferenciasJogador autor={autorRolagem(campanhaId, usuarioId)} conta={autorRolagem("preferencias", usuarioId)}>
      {ficha}
    </PreferenciasJogador>
  );
  if (campanha.sistema === "Yacidia") {
    return comPreferencias(
      <FichaYacidia campanhaId={campanhaId} campanha={campanha} personagem={personagem}
        editar={consulta.editar === "1"} aba={consulta.aba === "tecnica" || consulta.aba === "detalhes" || consulta.aba === "habilidades" || consulta.aba === "progressao" ? consulta.aba : "ficha"} />
    );
  }

  if (campanha.sistema === "Generico") {
    const modelo = validarModelo(campanha.modeloGenerico);
    if (!modelo) notFound();
    return comPreferencias(<FichaGenerica campanhaId={campanhaId} campanhaNome={campanha.nome} modelo={modelo} personagem={personagem} encerrada={!!campanha.encerradaEm} mestre={campanha.mestreId===usuarioId} />);
  }
  if (campanha.sistema !== "Jujutsu") notFound();
  return comPreferencias(
    <FichaJujutsu campanhaId={campanhaId} campanha={campanha} personagem={personagem}
      usuarioId={usuarioId} consulta={consulta} />
  );
}

export default function PaginaPersonagem({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando ficha...</p>}>
      <ConteudoFichaPersonagem params={params} searchParams={searchParams} />
    </Suspense>
  );
}
