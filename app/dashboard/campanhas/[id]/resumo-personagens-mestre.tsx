import Image from "next/image";
import Link from "next/link";

import { personagemEstaMorto } from "../../../../lib/estado-personagem";
import { prisma } from "../../../../lib/prisma";
import { lerIdRetrato, urlRetrato } from "../../../../lib/retrato-personagem";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import { atributosJujutsu } from "./personagens/novo/atributos-jujutsu";
import { especies } from "./personagens/novo/especies-jujutsu";
import {
  bonusRecursosDaProgressao,
  calcularProgressaoFicha,
} from "./personagens/[personagemId]/progressao-jujutsu";
import {
  calcularRecursosJujutsu,
  recursosJujutsu,
} from "./personagens/[personagemId]/recursos-jujutsu";

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function lerObjeto(valor: unknown): Record<string, unknown> | null {
  return valor && typeof valor === "object" && !Array.isArray(valor)
    ? (valor as Record<string, unknown>)
    : null;
}

function resumirFicha(dados: unknown) {
  const ficha = lerObjeto(dados);
  const atributosBase = lerObjeto(ficha?.atributos);
  const { nivel, progressao, atributosFinais, restricaoCelestial } = calcularProgressaoFicha(ficha);
  const especie = especies.find((opcao) => opcao.id === ficha?.especieId);
  const recursos = especie
    ? calcularRecursosJujutsu(
        especie,
        ficha?.recursosGastos,
        bonusRecursosDaProgressao(progressao),
        ficha?.recursosAjustesMaximos,
      )
    : null;

  return {
    nivel,
    recursos,
    restricaoCelestial,
    atributos: atributosJujutsu.map(({ id, nome }) => {
      const valor = typeof atributosBase?.[id] === "number" ? atributosFinais[id] : undefined;
      return { id, nome, valor };
    }),
  };
}

function exibirAtributo(valor: number | undefined) {
  if (valor === undefined) return "—";
  return valor > 0 ? `+${valor}` : String(valor);
}

export default async function ResumoPersonagensMestre({
  campanhaId,
}: {
  campanhaId: string;
}) {
  if (!formatoUuid.test(campanhaId)) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) return null;

  const campanha = await prisma.campanha.findFirst({
    where: { id: campanhaId, mestreId: usuarioId },
    select: { sistema: true },
  });

  if (!campanha) return null;

  const fichas = await prisma.personagem.findMany({
    where: {
      campanhaId,
      participacao: { is: { campanha: { is: { mestreId: usuarioId } } } },
    },
    select: { id: true, nome: true, dados: true },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
  });

  const personagens = fichas.filter(({ dados }) => !personagemEstaMorto(dados));

  return (
    <section className="mt-6" aria-labelledby="personagens-da-campanha">
      <h2 id="personagens-da-campanha" className="text-xl font-bold">
        Personagens da campanha
      </h2>

      {personagens.length === 0 ? (
        <p className="mt-2">Ainda não há personagens nesta campanha.</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {personagens.map((personagem) => {
            const resumo = campanha.sistema === "Jujutsu" ? resumirFicha(personagem.dados) : null;
            const retratoId = lerIdRetrato(personagem.dados);

            return (
              <li key={personagem.id}>
                <Link
                  href={`/dashboard/campanhas/${campanhaId}/personagens/${personagem.id}`}
                  className="block h-full rounded-lg border border-zinc-700 bg-zinc-900/90 p-4 text-white hover:border-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <div className="flex items-center gap-3">
                    {retratoId && (
                      <Image
                        src={urlRetrato(campanhaId, personagem.id, retratoId)}
                        alt=""
                        width={44}
                        height={44}
                        unoptimized
                        loading="lazy"
                        className="aspect-square shrink-0 rounded-md object-cover"
                      />
                    )}
                    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="min-w-0 break-words font-semibold">{personagem.nome}</h3>
                      {resumo && <p className="text-sm text-zinc-300">Nível {resumo.nivel}</p>}
                    </div>
                  </div>

                  {resumo && (
                    <>
                      <dl className="mt-3 grid grid-cols-3 gap-2">
                        {recursosJujutsu.map(({ id, nome }) => {
                          const recurso = resumo.recursos?.[id];

                          return (
                            <div key={id} data-recurso={id} className="vtt-mestre-recurso">
                              <dt className="text-xs">{id === "pea" && resumo.restricaoCelestial ? "PE" : nome}</dt>
                              <dd className="font-semibold tabular-nums">
                                {recurso ? `${recurso.atual} / ${recurso.maximo}` : "—"}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>

                      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                        {resumo.atributos.map(({ id, nome, valor }) => (
                          <div key={id} className="flex justify-between gap-2">
                            <dt className="text-zinc-300">{nome}</dt>
                            <dd className="font-medium tabular-nums">{exibirAtributo(valor)}</dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}