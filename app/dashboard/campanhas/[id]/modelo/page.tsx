import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { formatoUuid } from "../edicao-campanha";
import EditorGenerico from "../personagens/_sistemas/generico/editor";
import { modeloVazio, validarModelo } from "../personagens/_sistemas/generico/modelo";
import "../personagens/_compartilhado/ficha-visual.css";
import "../personagens/_compartilhado/ficha-compacta.css";

type Props = { params: Promise<{ id: string }> };
async function Conteudo({params}: Props) {
  await connection();
  const { id } = await params;
  if (!formatoUuid.test(id)) notFound();
  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) redirect("/login");
  const campanha = await prisma.campanha.findFirst({
    where: { id, mestreId: data.claims.sub, sistema: "Generico", encerradaEm: null },
    select: { nome: true, modeloGenerico: true, rascunhoGenerico: true, revisaoModeloGenerico: true },
  });
  if (!campanha) notFound();
  const publicada = validarModelo(campanha.modeloGenerico);
  return <EditorGenerico campanhaId={id} campanhaNome={campanha.nome}
    inicial={validarModelo(campanha.rascunhoGenerico,false) ?? publicada ?? modeloVazio}
    revisaoInicial={campanha.revisaoModeloGenerico} publicadaInicial={publicada?.versao ?? 0}/>;
}
export default function PaginaModelo(props: Props) {
  return <Suspense fallback={<p>Carregando editor…</p>}><Conteudo {...props}/></Suspense>;
}
