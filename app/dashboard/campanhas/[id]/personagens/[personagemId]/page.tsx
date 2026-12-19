import { BotaoDado, HistoricoTestes, MesaTestes, Pericias } from "./mesa-testes";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { personagemEstaMorto } from "../../../../../../lib/estado-personagem";
import { prisma } from "../../../../../../lib/prisma";
import { lerIdRetrato, urlRetrato } from "../../../../../../lib/retrato-personagem";
import { criarClienteSupabase } from "../../../../../../lib/supabase/server";
import {
  atributosTecnicaJujutsu,
  bonusDaOrigemNaTecnica,
  lerTecnicaSalva,
  talentosDaTecnica,
} from "../novo/atributos-tecnica-jujutsu";
import { lerDetalhesSalvos } from "../novo/detalhes-personagem";
import { atributosJujutsu } from "../novo/atributos-jujutsu";
import { capacidadeInventario, validarItensInventario } from "../novo/equipamentos-jujutsu";
import { especies } from "../novo/especies-jujutsu";
import {
  estilosJujutsu,
  talentosGeraisIniciais,
  todosTalentosIniciais,
} from "../novo/estilos-jujutsu";
import FormularioPersonagem from "../novo/formulario-personagem";
import { lerAtributosDaRestricao, lerPeculiaridade } from "../novo/peculiaridades-jujutsu";
import {
  bonusDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
} from "../novo/origens-jujutsu";
import DestinoPersonagem from "./destino-personagem";
import FormularioDetalhes from "./formulario-detalhes";
import FormularioEditarNome from "./formulario-editar-nome";
import InventarioPersonagem from "./inventario-personagem";
import { calcularCombate, lerAjustesCombate } from "./combate-jujutsu";
import PainelCombate from "./painel-combate";
import { AtributosDoNucleo, EscolherTalentoCoringa, NomeDoNucleo } from "./formulario-nucleo";
import { calcularTalentoCoringa } from "./talento-coringa";
import { especieComNucleos, lerNucleos, numerosNucleos } from "./nucleos-jujutsu";
import PainelRecursos from "./painel-recursos";
import { CondicoesNaFicha } from "../../condicoes-ui";
import { condicoesVazias } from "../../condicoes-jujutsu";
import { lerCondicoesDosPersonagens } from "../../condicoes-dados";
import HabilidadeEditavel from "./habilidade-editavel";
import PainelRecolhivel from "./painel-recolhivel";
import PainelShikigamis from "./painel-shikigamis";
import { lerShikigamis, talentoDeShikigami } from "./shikigamis-jujutsu";
import ProgressaoPersonagem from "./progressao-personagem";
import {
  bonusRecursosDaProgressao, calcularProgressaoFicha, talentosDaProgressao,
} from "./progressao-jujutsu";
import { calcularRecursosJujutsu } from "./recursos-jujutsu";
import TemaFicha from "./tema-ficha";
import "./ficha-visual.css";
import "./rolagens-visual.css";
import "./ficha-compacta.css";

type Props = {
  params: Promise<{ id: string; personagemId: string }>;
  searchParams: Promise<{
    aba?: string | string[];
    editar?: string | string[];
  }>;
};

const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function exibirBonus(valor: number) {
  return valor > 0 ? `+${valor}` : String(valor);
}

function CartaoAtributo({ id, nome, total, base, origem = 0, progressao = 0, peculiaridade = 0 }: {
  id: (typeof atributosJujutsu)[number]["id"] | (typeof atributosTecnicaJujutsu)[number]["id"];
  nome: string;
  total?: number;
  base?: number;
  origem?: number;
  progressao?: number;
  peculiaridade?: number;
}) {
  return (
    <li className="vtt-ficha-atributo" data-atributo={id}>
      <span className="vtt-ficha-atributo-nome">{nome}{total !== undefined && <BotaoDado atributo={id} nome={nome} />}</span>
      <strong className="vtt-ficha-atributo-valor">
        {total === undefined ? "—" : exibirBonus(total)}
      </strong>
      {base !== undefined && (origem !== 0 || progressao !== 0 || peculiaridade !== 0) && (
        <small>
          {exibirBonus(base)} base
          {origem !== 0 && ` · ${exibirBonus(origem)} origem`}
          {peculiaridade !== 0 && ` · ${exibirBonus(peculiaridade)} Restrição Celestial`}
          {progressao !== 0 && ` · ${exibirBonus(progressao)} progressão`}
        </small>
      )}
    </li>
  );
}

function classeAba(ativa: boolean) {
  return ativa
    ? "vtt-ficha-aba vtt-ficha-aba-ativa"
    : "vtt-ficha-aba";
}

const classesTagTalento = {
  especie: "vtt-tag-dourada",
  origem: "bg-teal-900/70 text-teal-100",
  inicial: "bg-sky-900/70 text-sky-100",
  nivel: "bg-amber-900/70 text-amber-100",
};

type TalentoDaFicha = {
  chave: string;
  nome: string;
  categoria: keyof typeof classesTagTalento;
  tag: string;
  detalhes: readonly string[];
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

  const personagem = await prisma.personagem.findFirst({
    where: {
      id: personagemId,
      campanhaId,
      OR: [
        { usuarioId },
        { participacao: { is: { campanha: { is: { mestreId: usuarioId } } } } },
      ],
    },
    select: {
      id: true,
      nome: true,
      dados: true,
      participacao: {
        select: {
          campanha: { select: { nome: true, sistema: true, encerradaEm: true, mestreId: true } },
        },
      },
    },
  });

  if (!personagem) {
    notFound();
  }

  const campanha = personagem.participacao.campanha;
  const fichaJujutsu = campanha.sistema === "Jujutsu";
  const condicoes = fichaJujutsu ? (await lerCondicoesDosPersonagens([personagem.id]))[personagem.id] : undefined;
  const consulta = await searchParams;
  const abaTecnica = fichaJujutsu && consulta.aba === "tecnica";
  const abaDetalhes = fichaJujutsu && consulta.aba === "detalhes";
  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${personagemId}`;
  const caminhoTecnica = `${caminhoFicha}?aba=tecnica`;
  const caminhoDetalhes = `${caminhoFicha}?aba=detalhes`;
  const caminhoShikigamis = `${caminhoFicha}?aba=shikigamis`;

  const dados = personagem.dados;
  const dadosFicha =
    dados && typeof dados === "object" && !Array.isArray(dados) ? dados : null;

  const morto = personagemEstaMorto(dadosFicha);
  const retratoId = lerIdRetrato(dadosFicha);
  const retratoUrl = retratoId ? urlRetrato(campanhaId, personagemId, retratoId) : undefined;

  const contexto = calcularProgressaoFicha(dadosFicha);
  const peculiaridade = lerPeculiaridade(dadosFicha?.peculiaridadeId);
  const atributosRestricao = contexto.restricaoCelestial ? lerAtributosDaRestricao(dadosFicha?.atributosRestricao) : [];
  const tecnica = lerTecnicaSalva(dadosFicha?.tecnica);
  const atributosTecnicaFinais = tecnica ? contexto.atributosTecnica : null;
  const talentoShikigami = fichaJujutsu ? talentoDeShikigami(atributosTecnicaFinais) : null;
  const abaShikigamis = Boolean(talentoShikigami) && consulta.aba === "shikigamis";
  const corpoAmaldicoado = fichaJujutsu && dadosFicha?.especieId === especieComNucleos;
  const nucleos = lerNucleos(dadosFicha?.nucleos);
  const nucleosExtras = numerosNucleos.filter((numero) => numero !== 1);
  const nucleoExtra = corpoAmaldicoado
    ? nucleosExtras.find((numero) => consulta.aba === `nucleo-${numero}`)
    : undefined;
  const numeroNucleo = nucleoExtra ?? 1;
  const nucleo = nucleos[numeroNucleo];
  const abaFeiticeiro = !abaTecnica && !abaDetalhes && !abaShikigamis && !nucleoExtra;
  const abaAtributos = abaFeiticeiro || Boolean(nucleoExtra);
  const modoEdicao = consulta.editar === "1" && (abaFeiticeiro || abaTecnica);
  const layoutEmPaineis = fichaJujutsu && !modoEdicao;
  const caminhoAba = abaTecnica ? caminhoTecnica : caminhoFicha;
  const caminhoEdicao = `${caminhoAba}${abaTecnica ? "&" : "?"}editar=1`;

  const talentosAdquiridos = talentosDaProgressao(contexto.progressao);
  const especieId = dadosFicha?.especieId;
  const especie =
    fichaJujutsu && typeof especieId === "string"
      ? especies.find((opcao) => opcao.id === especieId)
      : undefined;

  const recursos = especie
    ? calcularRecursosJujutsu(
        especie, dadosFicha?.recursosGastos, bonusRecursosDaProgressao(contexto.progressao),
        dadosFicha?.recursosAjustesMaximos, dadosFicha?.reducaoPvSangramento,
      )
    : null;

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

  const atributosDaAba = nucleo.atributos ?? atributos;

  const estiloId = dadosFicha?.estiloId;
  const estilo =
    fichaJujutsu && typeof estiloId === "string"
      ? estilosJujutsu.find((opcao) => opcao.id === estiloId)
      : undefined;

  const principalSalva = dadosFicha?.periciaPrincipal;
  const periciaPrincipal = typeof principalSalva === "string" ? principalSalva : "";

  const extrasSalvas = dadosFicha?.periciasExtras;
  const periciasExtras = Array.isArray(extrasSalvas)
    ? extrasSalvas.filter((valor): valor is string => typeof valor === "string")
    : [];

  const talentoInicialId = dadosFicha?.talentoInicialId;
  const talentoInicial =
    fichaJujutsu && typeof talentoInicialId === "string"
      ? (corpoAmaldicoado ? todosTalentosIniciais : [...(estilo?.talentosIniciais ?? []), ...talentosGeraisIniciais])
        .find(({ id }) => id === talentoInicialId)
      : undefined;

  const coringa = corpoAmaldicoado && dadosFicha ? calcularTalentoCoringa(dadosFicha, numeroNucleo) : null;
  const talentoDaForma = coringa
    ? coringa.atual && !coringa.atual.motivo ? coringa.atual : undefined
    : talentoInicial;

  const itensInventario = validarItensInventario(dadosFicha?.itensInventario) ?? [];
  const versaoInventarioSalva = dadosFicha?.versaoInventario;
  const versaoInventario =
    typeof versaoInventarioSalva === "number" && Number.isSafeInteger(versaoInventarioSalva)
      ? versaoInventarioSalva
      : 0;
  const vigorBase = atributosDaAba?.vigor;
  const contextoDaForma = coringa?.contexto ?? contexto;
  const capacidade =
    typeof vigorBase === "number"
      ? capacidadeInventario(
          contextoDaForma.atributosFinais.vigor ?? vigorBase,
          talentosAdquiridos.some(({ id }) => id === "bem-equipado") ? "bem-equipado" : talentoDaForma?.id,
        )
      : null;

  const detalhes = lerDetalhesSalvos(dadosFicha?.detalhes);
  const versaoSalva = dadosFicha?.versaoFichaFeiticeiro;
  const versao =
    typeof versaoSalva === "number" && Number.isSafeInteger(versaoSalva)
      ? versaoSalva
      : 0;

  const combate = calcularCombate(
    origem?.id,
    escolhasOrigem?.combate,
    contexto,
    nucleo.ajustesCombate ?? lerAjustesCombate(dadosFicha?.ajustesCombate),
  );

  const talentos: TalentoDaFicha[] = (especie?.habilidades ?? []).map(
    ({ nome, regras }, indice) => ({
      chave: `especie-${indice}`,
      nome,
      categoria: "especie",
      tag: "De espécie",
      detalhes: regras,
    }),
  );

  if (origem) {
    talentos.push({
      chave: "origem",
      nome: origem.talento,
      categoria: "origem",
      tag: "De origem",
      detalhes: [origem.descricao],
    });
  }

  if (talentoDaForma) {
    talentos.push({
      chave: "inicial",
      nome: talentoDaForma.nome,
      categoria: "inicial",
      tag: coringa ? "Talento Coringa" : "Talento inicial",
      detalhes: [talentoDaForma.descricao],
    });
  }

  contexto.progressao.evolucoes.forEach(({ talentoId }, indice) => {
    const talento = talentosAdquiridos.find(({ id }) => id === talentoId);
    if (talento) {
      talentos.push({
        chave: `nivel-${indice + 2}`,
        nome: talento.nome,
        categoria: "nivel",
        tag: `Adquirido no nível ${indice + 2}`,
        detalhes: [talento.descricao],
      });
    }
  });

  const talentosTecnica = atributosTecnicaFinais
    ? talentosDaTecnica(atributosTecnicaFinais)
    : [];

  return (
    <main className={layoutEmPaineis ? "vtt-ficha vtt-ficha-ampla" : "vtt-ficha"}>
      <MesaTestes key={campanhaId} campanhaId={campanhaId} nucleo={numeroNucleo} temaPersonagemId={personagemId}
        dadosFlutuantes
        dadosLivres={!modoEdicao && !campanha.encerradaEm}
        personagemId={!modoEdicao && !campanha.encerradaEm ? personagemId : undefined}>
      <div className="vtt-ficha-barra">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link href={caminhoCampanha} className="vtt-ficha-voltar">
            Voltar à campanha
          </Link>
          <HistoricoTestes />
        </div>
        {fichaJujutsu && <TemaFicha personagemId={personagem.id} />}
        {(abaFeiticeiro || abaTecnica) && (
          <Link
            href={modoEdicao ? caminhoAba : caminhoEdicao}
            className="vtt-inicio-botao vtt-ficha-acao-editar"
          >
            {modoEdicao ? "Cancelar edição" : "Editar"}
          </Link>
        )}
      </div>

      <div className={layoutEmPaineis ? "vtt-ficha-paineis" : undefined}>
        <div className={layoutEmPaineis ? "vtt-ficha-resumo" : undefined}>
          {layoutEmPaineis && retratoUrl && (
            <figure className="vtt-ficha-retrato-painel">
              <Image
                src={retratoUrl}
                alt={`Retrato de ${personagem.nome}`}
                fill
                sizes="(max-width: 54rem) 100vw, 256px"
                unoptimized
              />
            </figure>
          )}
          <header className={`vtt-auth-cartao vtt-ficha-cabecalho${modoEdicao ? " vtt-ficha-cabecalho-edicao" : ""}`}>
            <div className="vtt-ficha-apresentacao min-w-0">
              <h1 className="text-3xl font-bold">{personagem.nome}</h1>
              {campanha.encerradaEm && (
                <p className="mt-2 text-sm font-semibold text-[#ffe0a1]">Campanha encerrada</p>
              )}
              {morto && (
                <p className="mt-2 inline-flex rounded-md bg-rose-950 px-2 py-1 text-sm font-semibold text-rose-100">
                  Morto
                </p>
              )}
              <p className="vtt-ficha-contexto">{campanha.nome} · {campanha.sistema}</p>
            </div>

            {fichaJujutsu && (
              <dl className="vtt-ficha-identidade">
                <div><dt>Origem</dt><dd>{origem?.nome ?? "—"}</dd></div>
                <div><dt>Espécie</dt><dd>{especie?.nome ?? "—"}</dd></div>
                <div><dt>Estilo</dt><dd>{estilo?.nome ?? "—"}</dd></div>
                {peculiaridade && <div><dt>Peculiaridade</dt><dd>{peculiaridade.nome}</dd></div>}
              </dl>
            )}

            {layoutEmPaineis && (
              <div className="vtt-ficha-progressao">
                <ProgressaoPersonagem
                  key={`${personagem.id}-${contexto.nivel}`}
                  campanhaId={campanhaId}
                  personagemId={personagem.id}
                  contexto={contexto}
                  podeRemoverExp={campanha.mestreId === usuarioId}
                />
              </div>
            )}
          </header>

          {layoutEmPaineis && (
            <div className="vtt-ficha-painel vtt-ficha-recursos-painel">
              {recursos ? (
                <PainelRecursos
                  campanhaId={campanhaId}
                  personagemId={personagem.id}
                  recursos={recursos}
                  restricaoCelestial={contexto.restricaoCelestial}
                />
              ) : (
                <>
                  <h2 className="text-xl font-bold">Recursos</h2>
                  <p className="mt-2 text-sm">Escolha a espécie em Editar para calcular os recursos.</p>
                </>
              )}
              <CondicoesNaFicha key={personagem.id} campanhaId={campanhaId} personagemId={personagem.id}
                inicial={condicoes ?? condicoesVazias} ativa={!campanha.encerradaEm} />
            </div>
          )}
        </div>

        <div className={layoutEmPaineis ? "vtt-ficha-centro" : undefined}>
          {layoutEmPaineis && (
            <nav
              aria-label="Abas da ficha"
              className="vtt-ficha-abas"
            >
              <Link
                href={caminhoFicha}
                aria-current={abaFeiticeiro ? "page" : undefined}
                className={classeAba(abaFeiticeiro)}
              >
                {corpoAmaldicoado ? nucleos[1].nome ?? "Núcleo 1" : "Ficha do Feiticeiro"}
              </Link>

              {corpoAmaldicoado && nucleosExtras.map((numero) => (
                <Link key={numero} href={`${caminhoFicha}?aba=nucleo-${numero}`}
                  aria-current={numeroNucleo === numero ? "page" : undefined}
                  className={classeAba(numeroNucleo === numero)}>
                  {nucleos[numero].nome ?? `Núcleo ${numero}`}
                </Link>
              ))}

              <Link
                href={caminhoTecnica}
                aria-current={abaTecnica ? "page" : undefined}
                className={classeAba(abaTecnica)}
              >
                {contexto.restricaoCelestial ? "Arte Marcial" : "Ficha da Técnica"}
              </Link>

              <Link
                href={caminhoDetalhes}
                aria-current={abaDetalhes ? "page" : undefined}
                className={classeAba(abaDetalhes)}
              >
                Detalhes
              </Link>
              {talentoShikigami && (
                <Link href={caminhoShikigamis} aria-current={abaShikigamis ? "page" : undefined}
                  className={classeAba(abaShikigamis)}>
                  Shikigamis
                </Link>
              )}
            </nav>
          )}

          {modoEdicao && (
            <section className="vtt-ficha-painel vtt-ficha-edicao" aria-label="Editar ficha">
              {fichaJujutsu ? (
                <FormularioPersonagem
                  key={`${personagem.id}-${versao}-${abaTecnica ? "tecnica" : "feiticeiro"}`}
                  campanhaId={campanhaId}
                  edicao={{
                    personagemId: personagem.id,
                    versao,
                    aba: abaTecnica ? "tecnica" : "feiticeiro",
                    tecnica,
                    retratoUrl,
                    nome: personagem.nome,
                    peculiaridadeId: peculiaridade?.id,
                    atributosRestricao,
                    atributos: Object.fromEntries(
                      atributosJujutsu.map(({ id }) => {
                        const valor = atributos?.[id];
                        return [id, typeof valor === "number" ? String(valor) : ""];
                      }),
                    ),
                    especieId: especie?.id ?? "",
                    origemId: origem?.id ?? "",
                    escolhasOrigem: escolhasOrigem ?? {},
                    estiloId: estilo?.id ?? "",
                    periciaPrincipal,
                    periciasExtras,
                    talentoInicialId: talentoInicial?.id ?? "",
                  }}
                />
              ) : (
                <div>
                  <FormularioEditarNome
                    campanhaId={campanhaId}
                    personagemId={personagem.id}
                    nomeAtual={personagem.nome}
                  />
                </div>
              )}
            </section>
          )}

          {abaTecnica && !modoEdicao && (
            tecnica && atributosTecnicaFinais ? (
              <>
                <section className="vtt-ficha-painel vtt-ficha-atributos-tecnica">
                  <h2 className="text-xl font-bold">Atributos da técnica</h2>
                  <ul className="vtt-ficha-atributos-grade">
                    {atributosTecnicaJujutsu.map(({ id, nome }) => {
                      const base = tecnica.atributosBase[id];
                      const total = atributosTecnicaFinais[id];
                      const bonus = contexto.restricaoCelestial ? 0 : bonusDaOrigemNaTecnica(origem?.id ?? "", id, escolhasOrigem);

                      return (
                        <CartaoAtributo
                          key={id}
                          id={id}
                          nome={nome}
                          total={total}
                          base={base}
                          origem={bonus}
                          progressao={total - base - bonus}
                        />
                      );
                    })}
                  </ul>
                </section>

                <PainelRecolhivel titulo={tecnica.nome || "Conceito da técnica"} className="vtt-ficha-texto vtt-ficha-tecnica-prosa">
                  <p className="whitespace-pre-wrap break-words">{tecnica.conceito || "Nenhum conceito registrado."}</p>
                </PainelRecolhivel>

                <PainelRecolhivel titulo="Talentos da técnica" className="vtt-ficha-texto vtt-ficha-talentos">
                  {talentosTecnica.length > 0 ? (
                    <ul className="grid gap-2">
                      {talentosTecnica.map(({ atributo, minimo, nome, descricao }) => (
                        <li key={`${atributo}-${minimo}`} className="vtt-ficha-item">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <h4 className="font-semibold">{nome}</h4>
                            <span className="vtt-tag-bronze rounded px-2 py-0.5 text-xs">
                              {atributo}
                            </span>
                          </div>
                          <p className="mt-1">{descricao}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Nenhum talento desbloqueado pelos atributos da técnica.</p>
                  )}
                </PainelRecolhivel>

                <PainelRecolhivel titulo="Habilidades" className="vtt-ficha-texto vtt-ficha-tecnica-prosa">
                  <div className="grid gap-3">
                    <HabilidadeEditavel
                      campanhaId={campanhaId}
                      personagemId={personagemId}
                      habilidade={{ descricao: tecnica.habilidades, evolucao: null }}
                      energia={contexto.restricaoCelestial ? "PE" : "PEA"}
                    />

                    {contexto.progressao.evolucoes.map(({ tecnica: desenvolvimento }, indice) =>
                      desenvolvimento && (
                        <HabilidadeEditavel
                          key={indice}
                          campanhaId={campanhaId}
                          personagemId={personagemId}
                          habilidade={{ descricao: desenvolvimento.descricao, evolucao: { indice, ...desenvolvimento } }}
                          energia={contexto.restricaoCelestial ? "PE" : "PEA"}
                        />
                      ),
                    )}
                  </div>
                </PainelRecolhivel>

                <PainelRecolhivel titulo="Votos Vinculativos" className="vtt-ficha-texto vtt-ficha-tecnica-prosa">
                  <p className="whitespace-pre-wrap break-words">
                    {tecnica.votos || "Nenhum voto registrado."}
                  </p>
                </PainelRecolhivel>
              </>
            ) : (
              <section className="vtt-ficha-painel vtt-ficha-texto">
                <p>Esta ficha ainda não tem uma técnica registrada. Use Editar para preenchê-la.</p>
              </section>
            )
          )}

          {abaDetalhes && (
            <section className="vtt-ficha-painel vtt-ficha-texto vtt-ficha-detalhes" aria-labelledby="titulo-detalhes">
              <h2 id="titulo-detalhes" className="text-xl font-bold">Detalhes do personagem</h2>
              {peculiaridade && (
                <PainelRecolhivel
                  titulo={`Peculiaridade · ${peculiaridade.nome}`}
                  className="vtt-ficha-detalhe-peculiaridade"
                >
                  <p>{peculiaridade.descricao}</p>
                </PainelRecolhivel>
              )}
              <FormularioDetalhes
                key={`${personagem.id}-${versao}`}
                campanhaId={campanhaId}
                personagemId={personagem.id}
                versao={versao}
                detalhes={detalhes}
              />
            </section>
          )}

          {abaShikigamis && talentoShikigami && (
            <PainelShikigamis
              campanhaId={campanhaId}
              personagemId={personagemId}
              talento={talentoShikigami.nome}
              shikigamis={lerShikigamis(dadosFicha?.shikigamis)}
            />
          )}

          {layoutEmPaineis && corpoAmaldicoado && abaAtributos && (
            <NomeDoNucleo key={`nome-nucleo-${numeroNucleo}`} campanhaId={campanhaId} personagemId={personagem.id}
              numero={numeroNucleo} nome={nucleo.nome} />
          )}

          {layoutEmPaineis && coringa && abaAtributos && (
            <EscolherTalentoCoringa key={`talento-coringa-${numeroNucleo}`} campanhaId={campanhaId} personagemId={personagem.id}
              numero={numeroNucleo} grupos={coringa.grupos} atual={coringa.atual} />
          )}

          {layoutEmPaineis && abaAtributos && (
            <div className="vtt-ficha-grade">
              <section>
                <h2 className="text-xl font-bold">Atributos</h2>

                <ul className="vtt-ficha-atributos-grade">
                  {atributosJujutsu.map(({ id, nome }) => {
                    const base = atributosDaAba?.[id];
                    if (typeof base !== "number") {
                      return <CartaoAtributo key={id} id={id} nome={nome} />;
                    }

                    const bonus = origem ? bonusDaOrigem(origem.id, id, escolhasOrigem) : 0;
                    const bonusRestricao = Number(atributosRestricao.includes(id));
                    const basePrincipal = atributos?.[id];
                    const progressao = (contexto.atributosFinais[id] ?? 0)
                      - (typeof basePrincipal === "number" ? basePrincipal : 0) - bonus - bonusRestricao;
                    const total = base + bonus + bonusRestricao + progressao;
                    return (
                      <CartaoAtributo
                        key={id}
                        id={id}
                        nome={nome}
                        total={total}
                        base={base}
                        origem={bonus}
                        peculiaridade={bonusRestricao}
                        progressao={progressao}
                      />
                    );
                  })}
                </ul>
                {nucleoExtra && !nucleo.atributos && (
                  <p className="mt-3 text-sm">Usa os atributos do primeiro núcleo até você salvar uma distribuição própria.</p>
                )}
                {nucleoExtra && (
                  <AtributosDoNucleo key={nucleoExtra} campanhaId={campanhaId} personagemId={personagem.id}
                    numero={nucleoExtra} atributos={atributosDaAba} />
                )}
              </section>

              <div className="vtt-ficha-painel vtt-ficha-combate">
                <PainelCombate
                  key={numeroNucleo}
                  nucleo={nucleoExtra}
                  campanhaId={campanhaId}
                  personagemId={personagem.id}
                  versao={versao}
                  valores={combate}
                />
              </div>

              <section className="vtt-ficha-largo" aria-labelledby="titulo-pericias">
                <h2 id="titulo-pericias" className="text-xl font-bold">Perícias</h2>

                <Pericias ranks={contexto.ranks} />
              </section>
            </div>
          )}
        </div>

        {layoutEmPaineis && (
          <aside className="vtt-ficha-consulta" aria-label="Equipamentos e talentos">
            <InventarioPersonagem
              key={personagem.id}
              campanhaId={campanhaId}
              personagemId={personagem.id}
              itens={itensInventario}
              versao={versaoInventario}
              capacidade={capacidade}
            />

            <PainelRecolhivel titulo="Talentos" className="vtt-ficha-talentos">
              {estilo && (
                <div className="vtt-ficha-equipamento-talentos">
                  <h3>Armas e armaduras</h3>
                  <dl className="vtt-ficha-equipaveis">
                    <div><dt>Armas</dt><dd>{estilo.armas}</dd></div>
                    <div><dt>Armaduras</dt><dd>{estilo.armaduras}</dd></div>
                  </dl>
                </div>
              )}
              {talentos.length > 0 ? (
                <ul className="grid gap-2">
                  {talentos.map(({ chave, nome, categoria, tag, detalhes }) => (
                    <li key={chave} className="vtt-ficha-item">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h3 className="font-semibold">{nome}</h3>
                        <span className={`rounded px-2 py-0.5 text-xs ${classesTagTalento[categoria]}`}>
                          {tag}
                        </span>
                      </div>
                      {detalhes.length === 1 ? (
                        <p className="mt-1">{detalhes[0]}</p>
                      ) : detalhes.length > 1 && (
                        <ul className="mt-1 list-disc space-y-1 pl-5">
                          {detalhes.map((detalhe, indice) => (
                            <li key={indice}>{detalhe}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Esta ficha ainda não tem talentos registrados.</p>
              )}
            </PainelRecolhivel>
          </aside>
        )}
      </div>

      {!modoEdicao && (
        <DestinoPersonagem
          key={`${personagemId}-${morto}`}
          campanhaId={campanhaId}
          personagemId={personagemId}
          nome={personagem.nome}
          morto={morto}
        />
      )}
      </MesaTestes>
    </main>
  );
}

export default function PaginaPersonagem({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando ficha...</p>}>
      <ConteudoFichaPersonagem params={params} searchParams={searchParams} />
    </Suspense>
  );
}
