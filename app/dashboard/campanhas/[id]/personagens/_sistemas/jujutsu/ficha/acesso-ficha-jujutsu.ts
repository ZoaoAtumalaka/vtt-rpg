import "server-only";

import { redirect } from "next/navigation";

import { criarClienteSupabase } from "../../../../../../../../lib/supabase/server";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function acessoFichaJujutsu(campanhaId: string, personagemId: string) {
  if (!formatoUuid.test(campanhaId) || !formatoUuid.test(personagemId)) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) redirect("/login");

  const filtro = {
    id: personagemId,
    campanhaId,
    participacao: { is: { campanha: { is: { sistema: "Jujutsu" } } } },
    OR: [
      { usuarioId },
      { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
    ],
  };
  return { filtro, usuarioId };
}

export async function filtroFichaJujutsu(campanhaId: string, personagemId: string) {
  const acesso = await acessoFichaJujutsu(campanhaId, personagemId);
  return acesso?.filtro ?? null;
}
