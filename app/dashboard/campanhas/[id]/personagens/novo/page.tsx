import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import EscolhaEspecie from "./escolha-especie";
import FormularioPersonagem from "./formulario-personagem";

type Props = {
  params: Promise<{ id: string }>;
};

async function DetalhesCampanha({ params }: Props) {
  await connection();

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) {
    redirect("/login");
  }

  const { id } = await params;

  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const campanha = await prisma.campanha.findFirst({
    where: {
        id,
        mestreId: { not: usuarioId },
        participacoes: { some: { usuarioId } },
        },
        select: {
        nome: true,
        sistema: true,
        sinopse: true,
        },
  });

  if (!campanha) {
    notFound();
  }

  return (
    
  <main className="mx-auto w-full max-w-3xl p-6">
    <Link href={`/dashboard/campanhas/${id}`} className="underline">
      Voltar à campanha
    </Link>

    <h1 className="mt-4 text-3xl font-bold">Criar personagem</h1>
    <p className="mt-2">
    Campanha: <strong>{campanha.nome}</strong> - Sistema: {campanha.sistema}
    </p>

    {campanha.sinopse && (
    <p className="mt-2">{campanha.sinopse}</p>
    )}

    {campanha.sistema === "Jujutsu" && <FormularioPersonagem campanhaId={id} />}

  </main>

);

}

export default function PaginaCampanha({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando campanha...</p>}>
      <DetalhesCampanha params={params} />
    </Suspense>
  );
}