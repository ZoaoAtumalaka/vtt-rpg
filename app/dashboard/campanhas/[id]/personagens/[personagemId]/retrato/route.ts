import { prisma } from "../../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { formatoIdRetrato, lerIdRetrato } from "../../../../../../../lib/retrato-personagem";
import { baixarRetrato } from "../../../../../../../lib/retratos-storage";

type Contexto = { params: Promise<{ id: string; personagemId: string }> };

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(request: Request, { params }: Contexto) {
  const { id: campanhaId, personagemId } = await params;
  const versao = new URL(request.url).searchParams.get("v");

  if (!formatoIdRetrato.test(campanhaId) || !formatoIdRetrato.test(personagemId)) {
    return new Response(null, { status: 404, headers });
  }

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;
  if (error || !usuarioId) return new Response(null, { status: 404, headers });

  const ficha = await prisma.personagem.findFirst({
    where: {
      id: personagemId,
      campanhaId,
      OR: [
        { usuarioId },
        { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
        // Os colegas de mesa veem o retrato na aba de iniciativa.
        { participacao: { is: { campanha: { is: { participacoes: { some: { usuarioId } } } } } } },
      ],
    },
    select: { dados: true },
  });

  const retratoId = lerIdRetrato(ficha?.dados);
  if (!retratoId || versao !== retratoId) {
    return new Response(null, { status: 404, headers });
  }

  try {
    const imagem = await baixarRetrato(campanhaId, personagemId, retratoId);
    if (!imagem) return new Response(null, { status: 404, headers });
    return new Response(imagem, { headers: { ...headers, "Content-Type": "image/webp" } });
  } catch (erro) {
    console.warn("Falha ao ler o retrato do personagem.", erro);
    return new Response(null, { status: 503, headers });
  }
}