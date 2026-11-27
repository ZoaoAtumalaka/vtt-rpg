import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { prisma } from "../../../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import DetalhesEspecie from "../detalhes-especie";
import { atributosJujutsu } from "../novo/atributos-jujutsu";
import { especies } from "../novo/especies-jujutsu";
import {
  bonusDaOrigem,
  camposDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
  periciasDaOrigem,
  resumoEscolhasOrigem,
} from "../novo/origens-jujutsu";
import FormularioEditarNome from "./formulario-editar-nome";
import { estilosJujutsu, prepararPericiasDoEstilo } from "../novo/estilos-jujutsu";

type Props = {
  params: Promise<{
    id: string;
    personagemId: string;
  }>;
};

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function exibirBonus(valor: number) {
  return valor > 0 ? `+${valor}` : String(valor);
}

async function ConteudoFichaPersonagem({ params }: Props) {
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

  const personagem = await prisma.personagem.findFirst({
    where: {
      id: personagemId,
      campanhaId,
      OR: [
        { usuarioId },
        {
          participacao: {
            is: {
              campanha: {
                is: { mestreId: usuarioId },
              },
            },
          },
        },
      ],
    },
    select: {
      id: true,
      nome: true,
      dados: true,
      participacao: {
        select: {
          campanha: {
            select: {
              nome: true,
              sistema: true,
            },
          },
        },
      },
    },
  });

  if (!personagem) {
    notFound();
  }

  const campanha = personagem.participacao.campanha;
  const fichaJujutsu = campanha.sistema === "Jujutsu";

  const dados = personagem.dados;
  const dadosFicha =
    dados && typeof dados === "object" && !Array.isArray(dados)
      ? dados
      : null;

  const especieId = dadosFicha?.especieId;
  const especie =
    fichaJujutsu && typeof especieId === "string"
      ? especies.find((opcao) => opcao.id === especieId)
      : undefined;

  const origemId = dadosFicha?.origemId;
  const origem =
    fichaJujutsu && typeof origemId === "string"
      ? origensJujutsu.find((opcao) => opcao.id === origemId)
      : undefined;

  const escolhasSalvas = dadosFicha?.escolhasOrigem;
  const escolhasOrigem =
    origem &&
    escolhasSalvas &&
    typeof escolhasSalvas === "object" &&
    !Array.isArray(escolhasSalvas)
      ? lerEscolhasOrigem(origem.id, (id) => escolhasSalvas[id])
      : null;

  const atributosSalvos = dadosFicha?.atributos;
  const atributos =
    atributosSalvos &&
    typeof atributosSalvos === "object" &&
    !Array.isArray(atributosSalvos)
      ? atributosSalvos
      : null;

const estilo =
  fichaJujutsu
    ? estilosJujutsu.find((opcao) => opcao.id === dadosFicha?.estiloId)
    : undefined;

const principalSalva = dadosFicha?.periciaPrincipal;
const periciaPrincipal = typeof principalSalva === "string" ? principalSalva : "";

const extrasSalvas = dadosFicha?.periciasExtras;
const periciasExtras = Array.isArray(extrasSalvas)
  ? extrasSalvas.filter((valor): valor is string => typeof valor === "string")
  : [];

const intelectoBase = atributos?.intelecto;
const treinoEstilo =
  estilo && origem && typeof intelectoBase === "number"
    ? prepararPericiasDoEstilo(
        estilo,
        periciasDaOrigem(origem, escolhasOrigem),
        intelectoBase + bonusDaOrigem(origem.id, "intelecto", escolhasOrigem),
        periciaPrincipal,
      )
    : null;

const periciasTreinadas = [
  ...new Set([...(treinoEstilo?.treinadas ?? []), ...periciasExtras]),
];

  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <Link
        href={`/dashboard/campanhas/${campanhaId}`}
        className="underline"
      >
        Voltar à campanha
      </Link>

      <h1 className="mt-4 text-3xl font-bold">{personagem.nome}</h1>
      <p>{campanha.nome} · {campanha.sistema}</p>

      {fichaJujutsu && (
        <section className="mt-6">
          <h2 className="text-xl font-bold">Atributos</h2>

          {atributos ? (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {atributosJujutsu.map(({ id, nome }) => {
                const base = atributos[id];

                if (typeof base !== "number") {
                  return <li key={id}>{nome}: —</li>;
                }

                const bonus = origem
                  ? bonusDaOrigem(origem.id, id, escolhasOrigem)
                  : 0;

                return (
                  <li key={id}>
                    {nome}: {exibirBonus(base + bonus)}
                    {bonus !== 0 && (
                      <span className="text-sm text-zinc-300">
                        {" "}({exibirBonus(base)} base,{" "}
                        {exibirBonus(bonus)} de origem)
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p>Esta ficha ainda não tem atributos registrados.</p>
          )}
        </section>
      )}

      {especie && (
        <section className="mt-6">
          <h2 className="mb-2 text-xl font-bold">Espécie</h2>
          <DetalhesEspecie especie={especie} />
        </section>
      )}

      {fichaJujutsu && (
        <section className="mt-6">
          <h2 className="mb-2 text-xl font-bold">Origem</h2>

          {origem ? (
            <div className="rounded-lg bg-zinc-900/90 p-4 text-white">
              <h3 className="font-bold">{origem.nome}</h3>
              <p className="mt-2">
                Perícias treinadas:{" "}
                {periciasDaOrigem(origem, escolhasOrigem).join(", ")}
              </p>

              <p className="mt-2 font-semibold">{origem.talento}</p>
              <p>{origem.descricao}</p>

              {resumoEscolhasOrigem(origem.id, escolhasOrigem).map(
                ({ id, rotulo, nome }) => (
                  <p key={id} className="mt-2">
                    {rotulo}: {nome}
                  </p>
                ),
              )}

              {camposDaOrigem(origem.id).length > 0 && !escolhasOrigem && (
                <p className="mt-2 text-sm text-zinc-300">
                  As escolhas adicionais desta origem ainda não foram registradas.
                </p>
              )}
            </div>
          ) : (
            <p>Esta ficha ainda não tem uma origem registrada.</p>
          )}
        </section>
      )}

        {estilo && (
        <section className="mt-6">
            <h2 className="text-xl font-bold">Estilo e perícias</h2>
            <p className="mt-2 font-semibold">{estilo.nome}</p>
            <p>{estilo.descricao}</p>
            <p>Armas: {estilo.armas} · Armaduras: {estilo.armaduras}</p>

            {periciasTreinadas.length > 0 && (
            <p className="mt-2">Perícias treinadas: {periciasTreinadas.join(", ")}</p>
            )}
        </section>
        )}

      <div className="mt-6">
        <FormularioEditarNome
          campanhaId={campanhaId}
          personagemId={personagem.id}
          nomeAtual={personagem.nome}
        />
      </div>
    </main>
  );
}

export default function PaginaPersonagem({ params }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando ficha...</p>}>
      <ConteudoFichaPersonagem params={params} />
    </Suspense>
  );
}