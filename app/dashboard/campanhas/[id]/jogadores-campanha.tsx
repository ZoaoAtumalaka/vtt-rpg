import Link from "next/link";
import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { criarClienteAdmin, nomeDaConta } from "../../../../lib/supabase/conta";

export default async function JogadoresCampanha({
  campanhaId,
  mestreId,
}: {
  campanhaId: string;
  mestreId: string;
}) {
  const participacoes = await prisma.participacao.findMany({
    where: { campanhaId, usuarioId: { not: mestreId } },
    select: {
      usuarioId: true,
      personagens: {
        select: { id: true, nome: true, dados: true },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
      },
    },
    orderBy: { usuarioId: "asc" },
  });

  const jogadores = await carregarNomes(participacoes);

  return (
    <section className="mb-7" aria-labelledby="jogadores-da-campanha">
      <h2 id="jogadores-da-campanha" className="mb-4 text-xl font-bold">Jogadores da campanha</h2>
      {jogadores.length === 0 ? (
        <p className="text-sm text-zinc-300">Nenhum jogador entrou na campanha ainda.</p>
      ) : (
        <ul className="vtt-campanha-personagens">
          {jogadores.map(({ usuarioId, nome, personagens }) => (
            <li key={usuarioId} className="min-w-0 rounded-lg border border-zinc-700 bg-zinc-950/40 p-4">
              <h3 className="break-words font-semibold">{nome || "Jogador sem nome"}</h3>
              {personagens.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-300">Ainda não criou personagem.</p>
              ) : (
                <ul className="mt-2 grid gap-1 text-sm">
                  {personagens.map(({ id, nome, dados }) => (
                    <li key={id} className="break-words">
                      <Link href={`/dashboard/campanhas/${campanhaId}/personagens/${id}`} className="underline underline-offset-4 hover:text-[var(--vtt-acento)]">
                        {nome}
                      </Link>
                      {personagemEstaMorto(dados) && <span className="ml-2 text-zinc-300">Morto</span>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export async function carregarNomes<T extends { usuarioId: string }>(participacoes: T[]) {
  if (participacoes.length === 0) return [];

  try {
    const admin = criarClienteAdmin();
    const jogadores = await Promise.all(participacoes.map(async (participacao) => {
      const { data } = await admin.auth.admin.getUserById(participacao.usuarioId);
      return { ...participacao, nome: nomeDaConta(data.user?.user_metadata?.nome) };
    }));
    return jogadores.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  } catch {
    return participacoes.map((participacao) => ({ ...participacao, nome: "" }));
  }
}