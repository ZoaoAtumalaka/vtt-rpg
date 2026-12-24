"use client";

import { CadernoEtapa, CadernoEscolhas, CartoesCaderno, MarcaCaderno } from "../../../_compartilhado/caderno-criacao";
import CampoImagem from "@/app/_compartilhado/recorte-imagem";
import Image from "next/image";
import { useActionState, useEffect, useState } from "react";
import { comprimirRetrato } from "../../../../../../../../lib/comprimir-retrato";
import CartoesEspecie from "../../../_compartilhado/cartoes-especie";

import DetalhesEspecie from "./detalhes-especie";
import { criarPersonagem, editarPersonagem } from "./actions";
import {
  atributosJujutsu,
  bonusIniciais,
  type AtributoJujutsu,
} from "./atributos-jujutsu";
import {
  atributosTecnicaJujutsu,
  atributosTecnicaZerados,
  bonusDaOrigemNaTecnica,
  calcularAtributosTecnica,
  limiteInicialDeHabilidades,
  motivoBloqueioComTecnica,
  pontosTecnicaIniciais,
  pontosUsadosNaTecnica,
  validarAtributosTecnica,
  type TecnicaJujutsu,
} from "./atributos-tecnica-jujutsu";
import {
  camposDetalhes,
  detalhesVazios,
  type DetalhesPersonagem,
} from "./detalhes-personagem";
import { GuiaHabilidades, GuiaVotos, TalentosDaTecnica } from "./guia-tecnica-jujutsu";
import { capacidadeInventario, itensSemTreino, pacotesEquipamentoJujutsu, totalEspacos } from "./equipamentos-jujutsu";
import { especies } from "./especies-jujutsu";
import {
  descreverRequisitoTalento,
  estilosJujutsu,
  gruposDeTalentosIniciais,
  prepararPericiasDoEstilo,
  talentosGeraisIniciais,
} from "./estilos-jujutsu";
import {
  bonusDaOrigem,
  camposDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
  periciasDaOrigem,
  resumoEscolhasOrigem,
} from "./origens-jujutsu";

import { lerPeculiaridade, peculiaridadesJujutsu } from "./peculiaridades-jujutsu";

import { especieComNucleos } from "../ficha/nucleos-jujutsu";

const etapasCriacao = [
  "identidade",
  "peculiaridade",
  "atributos",
  "especie",
  "origem",
  "estilo",
  "conceito-tecnica",
  "atributos-tecnica",
  "habilidades-tecnica",
  "votos-tecnica",
  "talento",
  "detalhes",
  "equipamentos",
  "revisao",
] as const;

type Etapa = (typeof etapasCriacao)[number];

type Props = {
  campanhaId: string;
  edicao?: {
    personagemId: string;
    versao: number;
    aba: "feiticeiro" | "tecnica";
    tecnica: TecnicaJujutsu | null;
    retratoUrl?: string;
    nome: string;
    peculiaridadeId?: string;
    atributosRestricao?: AtributoJujutsu[];
    atributos: Partial<Record<AtributoJujutsu, string>>;
    especieId: string;
    origemId: string;
    escolhasOrigem: Record<string, string>;
    estiloId: string;
    periciaPrincipal: string;
    periciasExtras: string[];
    talentoInicialId: string;
  };
};

const classeCampo = "rounded-md bg-white p-2 text-black";

function exibirBonus(valor: number) {
  return valor > 0 ? `+${valor}` : String(valor);
}

export default function FormularioPersonagem({ campanhaId, edicao }: Props) {
  const [etapa, setEtapa] = useState<Etapa>(edicao?.aba === "tecnica" ? "conceito-tecnica" : "identidade");
  const [nome, setNome] = useState(edicao?.nome ?? "");
  const [peculiaridadeId, setPeculiaridadeId] = useState(edicao?.peculiaridadeId ?? "");
  const [atributosRestricao, setAtributosRestricao] = useState<AtributoJujutsu[]>(edicao?.atributosRestricao ?? []);
  const peculiaridade = lerPeculiaridade(peculiaridadeId);
  const restricaoCelestial = peculiaridadeId === "restricao-celestial";
  const [atributos, setAtributos] = useState<Record<AtributoJujutsu, string>>({
    vigor: edicao?.atributos.vigor ?? "",
    agilidade: edicao?.atributos.agilidade ?? "",
    intelecto: edicao?.atributos.intelecto ?? "",
    emocao: edicao?.atributos.emocao ?? "",
  });
  const [especieId, setEspecieId] = useState(edicao?.especieId ?? "");
  const [origemId, setOrigemId] = useState(edicao?.origemId ?? "");
  const [escolhasOrigem, setEscolhasOrigem] = useState<Record<string, string>>(
    edicao?.escolhasOrigem ?? {},
  );
  const [estiloId, setEstiloId] = useState(edicao?.estiloId ?? "");
  const [periciaPrincipal, setPericiaPrincipal] = useState(
    edicao?.periciaPrincipal ?? "",
  );
  const [periciasExtras, setPericiasExtras] = useState<string[]>(
    edicao?.periciasExtras ?? [],
  );
  const [talentoInicialId, setTalentoInicialId] = useState(
    edicao?.talentoInicialId ?? "",
  );

  const [tecnica, setTecnica] = useState<TecnicaJujutsu>(
    edicao?.tecnica ?? {
      nome: "",
      conceito: "",
      atributosBase: { ...atributosTecnicaZerados },
      habilidades: "",
      votos: "",
    },
  );
  const [detalhes, setDetalhes] = useState<DetalhesPersonagem>({ ...detalhesVazios });

  const [pacoteId, setPacoteId] = useState("");

  const [retrato, setRetrato] = useState<{ arquivo: File; previa: string } | null>(null);
  const previaRetrato = retrato?.previa;
  const [erroRetrato, setErroRetrato] = useState("");
  const [preparandoRetrato, setPreparandoRetrato] = useState(false);

  useEffect(() => {
    if (!previaRetrato) return;
    return () => URL.revokeObjectURL(previaRetrato);
  }, [previaRetrato]);

  async function escolherRetrato(arquivo: File) {
    setPreparandoRetrato(true);
    setErroRetrato("");
    try {
      const comprimido = await comprimirRetrato(arquivo);
      setRetrato({ arquivo: comprimido, previa: URL.createObjectURL(comprimido) });
    } catch (erro) {
      setErroRetrato(erro instanceof Error ? erro.message : "Não foi possível preparar o retrato.");
    } finally {
      setPreparandoRetrato(false);
    }
  }

  const acao = edicao
    ? editarPersonagem.bind(null, campanhaId, edicao.personagemId)
    : criarPersonagem.bind(null, campanhaId);
  const [erro, finalizarPersonagem, salvando] = useActionState(
    async (estado: string, dados: FormData) => {
      if (preparandoRetrato) return "Espere o retrato terminar de carregar.";
      if (retrato) dados.set("retrato", retrato.arquivo);
      return acao(estado, dados);
    },
    "",
  );
  const fonteRetrato = previaRetrato ?? edicao?.retratoUrl;

  const especie = especies.find((opcao) => opcao.id === especieId);
  const origem = origensJujutsu.find((opcao) => opcao.id === origemId);
  const estilo = estilosJujutsu.find((opcao) => opcao.id === estiloId);
  const camposOrigem = camposDaOrigem(origemId);
  const escolhasValidas = lerEscolhasOrigem(origemId, (id) => escolhasOrigem[id]);

  const atributosPreenchidos = atributosJujutsu.every(
    ({ id }) => bonusIniciais.some((bonus) => String(bonus) === atributos[id]),
  ) && new Set(Object.values(atributos)).size === atributosJujutsu.length
    && (!restricaoCelestial || atributosRestricao.length === 3);

  const atributosFinais = Object.fromEntries(
    atributosJujutsu.map(({ id }) => [
      id,
      Number(atributos[id]) + bonusDaOrigem(origemId, id, escolhasValidas)
        + Number(restricaoCelestial && atributosRestricao.includes(id)),
    ]),
  );

  const treinoNormal =
    estilo && origem && escolhasValidas
      ? prepararPericiasDoEstilo(
          estilo,
          periciasDaOrigem(origem, escolhasValidas),
          atributosFinais.intelecto ?? 0,
          periciaPrincipal,
        )
      : null;

  const treinoEstilo = treinoNormal && {
    ...treinoNormal,
    quantidadeExtras: treinoNormal.quantidadeExtras + (restricaoCelestial ? 3 : 0),
  };
  const extrasSelecionadas = treinoEstilo
    ? [...new Set(periciasExtras)]
        .filter((pericia) => treinoEstilo.disponiveis.includes(pericia))
        .slice(0, treinoEstilo.quantidadeExtras)
    : [];

  const periciaPrincipalValida = estilo
    ? estilo.escolhaDePericia.length === 0
      ? periciaPrincipal === ""
      : estilo.escolhaDePericia.some((pericia) => pericia === periciaPrincipal)
    : false;

  const estiloCompleto =
    treinoEstilo !== null &&
    periciaPrincipalValida &&
    extrasSelecionadas.length === treinoEstilo.quantidadeExtras;

  const periciasTreinadas = [
    ...(treinoEstilo?.treinadas ?? []),
    ...extrasSelecionadas,
  ];

  const atributosTecnicaFinais = restricaoCelestial ? atributosTecnicaZerados : calcularAtributosTecnica(
    tecnica.atributosBase, origemId, escolhasValidas,
  );
  const pontosRestantes = pontosTecnicaIniciais - pontosUsadosNaTecnica(tecnica.atributosBase);
  const erroTecnica = restricaoCelestial ? null : validarAtributosTecnica(tecnica.atributosBase, origemId, escolhasValidas);
  const tecnicaCompleta = Boolean(
    tecnica.nome.trim() && tecnica.conceito.trim() && tecnica.habilidades.trim() && !erroTecnica,
  );
  const limiteHabilidades = limiteInicialDeHabilidades(origemId, escolhasValidas);
  const limiteVotos = origemId === "figura-religiosa" ? 5 : 3;

  const editandoCoringaExistente = edicao?.especieId === especieComNucleos &&
    especieId === especieComNucleos && Boolean(edicao.talentoInicialId);
  const gruposTalentos = estilo
    ? (especieId === especieComNucleos ? gruposDeTalentosIniciais : [
        { nome: `Talentos de ${estilo.nome}`, talentos: estilo.talentosIniciais },
        { nome: "Talentos Gerais", talentos: talentosGeraisIniciais },
      ]).map((grupo) => ({
        nome: grupo.nome,
        opcoes: grupo.talentos.map((talento) => ({
          talento,
          motivo: motivoBloqueioComTecnica(
            talento,
            periciasTreinadas,
            atributosFinais,
            atributosTecnicaFinais,
          ),
        })),
      }))
    : [];

  const talentoInicial = gruposTalentos
    .flatMap((grupo) => grupo.opcoes)
    .find(
      ({ talento, motivo }) => editandoCoringaExistente
        ? talento.id === edicao.talentoInicialId
        : talento.id === talentoInicialId && motivo === null,
    )?.talento;

  const pacote = pacotesEquipamentoJujutsu.find((opcao) => opcao.id === pacoteId);
  const capacidade = capacidadeInventario(atributosFinais.vigor ?? 0, talentoInicial?.id);
  const equipamentoSemTreino = pacote && estilo ? itensSemTreino(pacote, estilo.id, talentoInicial?.id) : [];
  const pesoDoPacote = pacote ? totalEspacos(pacote.itens) : 0;

  function atualizarEscolhaOrigem(id: string, valor: string) {
    setEscolhasOrigem((atuais) => ({ ...atuais, [id]: valor }));
  }

  const detalhesOrigem = origem ? (
    <div className="rounded-lg bg-zinc-900/90 p-4 text-white">
      <h3 className="font-bold">{origem.nome}</h3>
      <p className="mt-2">
        Perícias treinadas: {periciasDaOrigem(origem, escolhasValidas).join(", ")}
      </p>
      <p className="mt-2 font-semibold">{origem.talento}</p>
      <p>{origem.descricao}</p>

      {resumoEscolhasOrigem(origem.id, escolhasValidas).map(
        ({ id, rotulo, nome: escolha }) => (
          <p key={id} className="mt-2">{rotulo}: {escolha}</p>
        ),
      )}
    </div>
  ) : null;

  const etapas: readonly Etapa[] = restricaoCelestial
    ? etapasCriacao.filter((item) => item !== "atributos-tecnica")
    : etapasCriacao;
  const numeroDaEtapa = etapas.indexOf(etapa) + 1;
  const tituloEtapa = (titulo: string) => edicao ? titulo : `${numeroDaEtapa}. ${titulo}`;

  const resumoCaderno = <><MarcaCaderno sistema="jujutsu"/>{nome && <p className="vtt-caderno-nome">{nome}</p>}<dl className="vtt-caderno-resumo">{especie && <><dt>Espécie</dt><dd>{especie.nome}</dd></>}{origem && <><dt>Origem</dt><dd>{origem.nome}</dd></>}{estilo && <><dt>Estilo</dt><dd>{estilo.nome}</dd></>}{tecnica.nome && <><dt>Técnica</dt><dd>{tecnica.nome}</dd></>}</dl></>;
  return (
    <section className="mt-6 flex flex-col gap-3">
      {!edicao && (
        <div className="vtt-criacao-progresso">
          <label htmlFor="progresso-criacao">
            Etapa {numeroDaEtapa} de {etapas.length}
          </label>
          <progress
            id="progresso-criacao"
            value={numeroDaEtapa}
            max={etapas.length}
          />
        </div>
      )}

      {etapa === "identidade" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Identidade")}</h2>

          <label htmlFor="nome">Nome do personagem</label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(evento) => setNome(evento.target.value)}
            className={classeCampo}
          />

          <button
            type="button"
            disabled={!nome.trim()}
            onClick={() => setEtapa(edicao ? "atributos" : "peculiaridade")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "peculiaridade" && !edicao && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Peculiaridades")}</h2>
          <CadernoEscolhas>
            <p>Escolha no máximo uma Peculiaridade.</p>
            <CartoesCaderno rotulo="Peculiaridades" valor={peculiaridadeId} opcoes={[{id:"",nome:"Sem Peculiaridade"}, ...peculiaridadesJujutsu.map(o=>({id:o.id,nome:o.nome,desabilitada:o.indisponivel!==null}))]} escolher={id=>{
              setPeculiaridadeId(id); if(id) setEspecieId("humano");
            }}/>
          </CadernoEscolhas>
          {peculiaridade ? <><h3>{peculiaridade.nome}</h3><p>{peculiaridade.requisitos}</p><p>{peculiaridade.descricao}</p></> : <><h3>Sem Peculiaridade</h3><p>O personagem segue as regras comuns do sistema.</p></>}
          {peculiaridadesJujutsu.filter(o=>o.indisponivel).map(o=><p key={o.id}><small>{o.nome}: {o.indisponivel}</small></p>)}
          <button type="button" onClick={() => setEtapa("identidade")}>Voltar</button>
          <button type="button" onClick={() => setEtapa("atributos")}>Continuar</button>
        </CadernoEtapa>
      )}

      {etapa === "atributos" && (
        <CadernoEtapa ativo={!edicao} resumo={<><h3>Atributos do feiticeiro</h3><div className="vtt-caderno-ficha-atributos">{atributosJujutsu.map(({id,nome})=><div key={id}><strong>{atributos[id] ? exibirBonus(Number(atributos[id])):"—"}</strong><span>{nome}</span></div>)}</div>{resumoCaderno}</>}>
          <h2 className="text-xl font-bold">{tituloEtapa("Atributos")}</h2>
          <p>Distribua os valores +3, +2, 0 e −1. Use cada valor uma vez.</p>

          <div className="grid gap-3 sm:grid-cols-2">
            {atributosJujutsu.map(({ id, nome: nomeAtributo }) => (
              <div key={id} data-atributo={id} className="vtt-criacao-atributo flex flex-col gap-1">
                <label htmlFor={`atributo-${id}`}>{nomeAtributo}</label>
                <select
                  id={`atributo-${id}`}
                  value={atributos[id]}
                  onChange={(evento) => {
                    const valor = evento.target.value;
                    setAtributos((atuais) => ({ ...atuais, [id]: valor }));
                  }}
                  className={classeCampo}
                >
                  <option value="">Escolha um valor</option>
                  {bonusIniciais.map((bonus) => {
                    const valor = String(bonus);
                    const usadoEmOutroAtributo = atributosJujutsu.some(
                      ({ id: outroId }) =>
                        outroId !== id && atributos[outroId] === valor,
                    );

                    return (
                      <option key={bonus} value={valor} disabled={usadoEmOutroAtributo}>
                        {exibirBonus(bonus)}
                      </option>
                    );
                  })}
                </select>
              </div>
            ))}
          </div>

          {restricaoCelestial && (
            <fieldset className="grid gap-2">
              <legend className="mb-2">Restrição Celestial · +1 em três atributos ({atributosRestricao.length}/3)</legend>
              {atributosJujutsu.map(({ id, nome }) => (
                <label key={id} className="flex items-center gap-2">
                  <input type="checkbox" checked={atributosRestricao.includes(id)}
                    disabled={!atributosRestricao.includes(id) && atributosRestricao.length >= 3}
                    onChange={(evento) => setAtributosRestricao((atuais) => evento.target.checked
                      ? [...atuais, id]
                      : atuais.filter((item) => item !== id))} />
                  {nome}
                </label>
              ))}
            </fieldset>
          )}
          <button type="button" onClick={() => setEtapa(edicao ? "identidade" : "peculiaridade")}>Voltar</button>
          <button
            type="button"
            disabled={!atributosPreenchidos}
            onClick={() => setEtapa("especie")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "especie" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Espécie")}</h2>
          <CadernoEscolhas>
          <CartoesEspecie sistema="jujutsu" titulo="Escolha uma espécie" valor={especieId}
            aoEscolher={setEspecieId}
            opcoes={especies.map(opcao => ({
              id: opcao.id, valor: opcao.id, nome: opcao.nome,
              desabilitada: Boolean(peculiaridade) && opcao.id !== "humano",
            }))} />
          </CadernoEscolhas>

          {especie ? <DetalhesEspecie especie={especie} /> : <p>Selecione uma espécie para ver suas características.</p>}
          {!edicao && especie?.id === especieComNucleos && (
            <p className="text-sm">Depois de criar o personagem, abra as abas Núcleo 2 e Núcleo 3 para nomear e ajustar cada forma.</p>
          )}

          <button type="button" onClick={() => setEtapa("atributos")}>Voltar</button>
          <button
            type="button"
            disabled={!especie}
            onClick={() => setEtapa("origem")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "origem" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Origem")}</h2>
          <CadernoEscolhas><CartoesCaderno rotulo="Escolha uma origem" valor={origemId} opcoes={origensJujutsu} escolher={id=>{ setOrigemId(id); setEscolhasOrigem({}); }}/></CadernoEscolhas>


          {camposOrigem.map(({ id, rotulo, opcoes }) => (
            <div key={id} className="flex flex-col gap-1">
              <label htmlFor={`origem-${id}`}>{rotulo}</label>

              {opcoes ? (
                <select
                  id={`origem-${id}`}
                  value={escolhasOrigem[id] ?? ""}
                  onChange={(evento) => atualizarEscolhaOrigem(id, evento.target.value)}
                  className={classeCampo}
                >
                  <option value="">Selecione uma opção</option>
                  {opcoes.map(({ valor, nome: nomeOpcao }) => (
                    <option key={valor} value={valor}>{nomeOpcao}</option>
                  ))}
                </select>
              ) : (
                <input
                  id={`origem-${id}`}
                  type="text"
                  value={escolhasOrigem[id] ?? ""}
                  maxLength={120}
                  onChange={(evento) => atualizarEscolhaOrigem(id, evento.target.value)}
                  className={classeCampo}
                />
              )}
            </div>
          ))}

          {detalhesOrigem || <p>Selecione uma origem para ver seus benefícios.</p>}

          <button type="button" onClick={() => setEtapa("especie")}>Voltar</button>
          <button
            type="button"
            disabled={!origem || !escolhasValidas}
            onClick={() => setEtapa("estilo")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "estilo" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Estilo e perícias")}</h2>
          <CadernoEscolhas><CartoesCaderno rotulo="Escolha um estilo" valor={estiloId} opcoes={estilosJujutsu} escolher={id=>{ setEstiloId(id); setPericiaPrincipal(""); setPericiasExtras([]); }}/></CadernoEscolhas>


          {!estilo && <p>Selecione um estilo para consultar as perícias e características.</p>}
          {estilo && treinoEstilo && (
            <>
              <h3>{estilo.nome}</h3>
              <p>{estilo.descricao}</p>
              <p>Armas: {estilo.armas} · Armaduras: {estilo.armaduras}</p>
              <p className="w-fit rounded-md bg-blue-900 px-3 py-2 text-sm font-bold text-white">
                Escolha o valor de Intelecto{estilo.bonusPericiasExtras > 0 && ` + ${estilo.bonusPericiasExtras}`} em perícias para ser treinado.
              </p>
              <p>Perícias fixas do estilo: {estilo.periciasFixas.join(", ")}</p>

              {estilo.escolhaDePericia.length > 0 && (
                <>
                  <label htmlFor="pericia-principal">Perícia principal</label>
                  <select
                    id="pericia-principal"
                    value={periciaPrincipal}
                    onChange={(evento) => {
                      setPericiaPrincipal(evento.target.value);
                      setPericiasExtras([]);
                    }}
                    className={classeCampo}
                  >
                    <option value="">Selecione uma opção</option>
                    {estilo.escolhaDePericia.map((pericia) => (
                      <option key={pericia} value={pericia}>{pericia}</option>
                    ))}
                  </select>
                </>
              )}

              {periciaPrincipalValida && (
                <fieldset className="grid gap-2 sm:grid-cols-2">
                  <legend className="mb-2 font-semibold">
                    Perícias extras ({extrasSelecionadas.length}/
                    {treinoEstilo.quantidadeExtras})
                  </legend>

                  {atributosFinais.intelecto <= 0 && (
                    <p className="text-sm sm:col-span-2">Intelecto {exibirBonus(atributosFinais.intelecto)} garante 1 perícia extra.</p>
                  )}

                  {treinoEstilo.disponiveis.map((pericia) => {
                    const selecionada = extrasSelecionadas.includes(pericia);

                    return (
                      <label key={pericia} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selecionada}
                          disabled={
                            !selecionada &&
                            extrasSelecionadas.length >= treinoEstilo.quantidadeExtras
                          }
                          onChange={(evento) => {
                            setPericiasExtras(
                              evento.target.checked
                                ? [...extrasSelecionadas, pericia]
                                : extrasSelecionadas.filter((item) => item !== pericia),
                            );
                          }}
                        />
                        {pericia}
                      </label>
                    );
                  })}
                </fieldset>
              )}
            </>
          )}

          <button type="button" onClick={() => setEtapa("origem")}>Voltar</button>
          <button
            type="button"
            disabled={!estiloCompleto}
            onClick={() => setEtapa("conceito-tecnica")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "conceito-tecnica" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa(restricaoCelestial ? "Nome e conceito da arte marcial" : "Nome e conceito da técnica")}</h2>

          <CadernoEscolhas>
          <label htmlFor="tecnica-nome">{restricaoCelestial ? "Nome da arte marcial" : "Nome da técnica"}</label>
          <input
            id="tecnica-nome"
            className={classeCampo}
            value={tecnica.nome}
            onChange={(evento) => {
              const nome = evento.target.value;
              setTecnica((atual) => ({ ...atual, nome }));
            }}
          />

          <label htmlFor="tecnica-conceito">Conceito</label>
          <p id="tecnica-conceito-ajuda">
            {restricaoCelestial
              ? "Descreva a especialidade da sua arte marcial, como ela funciona e os limites dela."
              : "Descreva a regra central, o que ativa a técnica e os limites dela. Você também pode registrar a origem da ideia e a assinatura sensorial."}
          </p>
          <textarea
            id="tecnica-conceito"
            aria-describedby="tecnica-conceito-ajuda"
            className={classeCampo}
            rows={9}
            value={tecnica.conceito}
            onChange={(evento) => {
              const conceito = evento.target.value;
              setTecnica((atual) => ({ ...atual, conceito }));
            }}
          />

          </CadernoEscolhas>
          <MarcaCaderno sistema="jujutsu"/>
          <p>{restricaoCelestial ? "Arte marcial" : "Técnica inata"} · {nome}</p>
          <button type="button" onClick={() => setEtapa("estilo")}>Voltar</button>
          <button
            type="button"
            disabled={!estiloCompleto || !tecnica.nome.trim() || !tecnica.conceito.trim()}
            onClick={() => setEtapa(restricaoCelestial ? "habilidades-tecnica" : "atributos-tecnica")}
          >
            Continuar
          </button>
          {!estiloCompleto && (
            <p className="text-sm text-amber-300">
              Volte para completar a ficha do feiticeiro antes de salvar a técnica.
            </p>
          )}
        </CadernoEtapa>
      )}

      {etapa === "atributos-tecnica" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Atributos e talentos da técnica")}</h2>
          <CadernoEscolhas>
          <p>Distribua 5 pontos base. Cada atributo final deve ficar entre 0 e +3.</p>
          <p aria-live="polite">
            {pontosRestantes >= 0
              ? `Pontos restantes: ${pontosRestantes}`
              : `Remova ${-pontosRestantes} ponto(s) para completar a distribuição.`}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {atributosTecnicaJujutsu.map(({ id, nome }) => {
              const bonus = bonusDaOrigemNaTecnica(origemId, id, escolhasValidas);

              return (
                <div key={id} className="grid gap-1">
                  <label htmlFor={`tecnica-atributo-${id}`}>{nome}</label>
                  <select
                    id={`tecnica-atributo-${id}`}
                    className={classeCampo}
                    value={tecnica.atributosBase[id]}
                    onChange={(evento) => {
                      const valor = Number(evento.target.value);
                      setTecnica((atual) => ({
                        ...atual,
                        atributosBase: { ...atual.atributosBase, [id]: valor },
                      }));
                    }}
                  >
                    {[0, 1, 2, 3].map((valor) => (
                      <option key={valor} value={valor}>{exibirBonus(valor)}</option>
                    ))}
                  </select>
                  <p className="text-sm">
                    Final: {exibirBonus(atributosTecnicaFinais[id])}
                    {bonus !== 0 && ` (${exibirBonus(bonus)} de origem)`}
                  </p>
                </div>
              );
            })}
          </div>

          </CadernoEscolhas>
          <TalentosDaTecnica valores={atributosTecnicaFinais} />
          {erroTecnica && <p className="text-sm text-amber-300">{erroTecnica}</p>}

          <button type="button" onClick={() => setEtapa("conceito-tecnica")}>Voltar</button>
          <button
            type="button"
            disabled={erroTecnica !== null}
            onClick={() => setEtapa("habilidades-tecnica")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "habilidades-tecnica" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa(restricaoCelestial ? "Habilidades da arte marcial" : "Habilidades da técnica")}</h2>
          {restricaoCelestial ? (
            <p>Descreva as habilidades da sua arte marcial. Use PE nos custos e os atributos do feiticeiro nos testes.</p>
          ) : (
            <GuiaHabilidades
              limite={limiteHabilidades}
              energiaPositiva={atributosTecnicaFinais["energia-positiva"]}
            />
          )}
          <CadernoEscolhas>
          <label htmlFor="tecnica-habilidades">Descreva suas habilidades</label>
          <textarea
            id="tecnica-habilidades"
            className={classeCampo}
            rows={10}
            value={tecnica.habilidades}
            onChange={(evento) => {
              const habilidades = evento.target.value;
              setTecnica((atual) => ({ ...atual, habilidades }));
            }}
          />
          </CadernoEscolhas>
          <button type="button" onClick={() => setEtapa(restricaoCelestial ? "conceito-tecnica" : "atributos-tecnica")}>Voltar</button>
          <button
            type="button"
            disabled={!tecnica.habilidades.trim()}
            onClick={() => setEtapa("votos-tecnica")}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "votos-tecnica" && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Votos Vinculativos")}</h2>
          <GuiaVotos limite={limiteVotos} />
          <CadernoEscolhas>
          <label htmlFor="tecnica-votos">Descreva seus votos (opcional)</label>
          <textarea
            id="tecnica-votos"
            className={classeCampo}
            rows={8}
            value={tecnica.votos}
            onChange={(evento) => {
              const votos = evento.target.value;
              setTecnica((atual) => ({ ...atual, votos }));
            }}
          />
          </CadernoEscolhas>
          <button type="button" onClick={() => setEtapa("habilidades-tecnica")}>Voltar</button>
          <button
            type="button"
            disabled={!tecnicaCompleta}
            onClick={() => {
              if (!talentoInicial) setTalentoInicialId("");
              setEtapa("talento");
            }}
          >
            Continuar
          </button>
        </CadernoEtapa>
      )}

      {etapa === "talento" && estiloCompleto && tecnicaCompleta && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa(especieId === especieComNucleos ? "Talento Coringa do Núcleo 1" : "Talento inicial")}</h2>
          {editandoCoringaExistente ? (
            <p>{talentoInicial?.nome}. Para trocar, use Escolher Talento no Núcleo 1.</p>
          ) : (
            <p>{especieId === especieComNucleos
              ? "Escolha um Talento Inicial de qualquer Estilo ou um Talento Geral."
              : "Escolha um talento do seu estilo ou um Talento Geral."}</p>
          )}

          <CadernoEscolhas>
          {!editandoCoringaExistente && gruposTalentos.map((grupo) => (
            <fieldset key={grupo.nome} className="grid gap-2">
              <legend className="mb-2 font-semibold">{grupo.nome}</legend>

              {grupo.opcoes.map(({ talento, motivo }) => (
                <label
                  key={talento.id}
                  className="flex items-start gap-3 rounded-lg bg-zinc-900/90 p-3"
                >
                  <input
                    type="radio"
                    name="talento-inicial-opcao"
                    value={talento.id}
                    checked={talentoInicial?.id === talento.id}
                    disabled={motivo !== null}
                    onChange={() => setTalentoInicialId(talento.id)}
                    className="mt-1"
                  />
                  <span>
                    <span className="block font-semibold">{talento.nome}</span>
                    {edicao && <span className="block">{talento.descricao}</span>}
                    
                    {motivo ? (
                      <span className="mt-1 block text-sm text-amber-300">{motivo}</span>
                    ) : talento.requisito ? (
                      <span className="mt-1 block text-sm text-emerald-300">
                        Requisito cumprido ·{" "}
                        {descreverRequisitoTalento(talento.requisito)}
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </fieldset>
          ))}

          </CadernoEscolhas>
          {talentoInicial && <><h3>{talentoInicial.nome}</h3><p>{talentoInicial.descricao}</p></>}
          <button type="button" onClick={() => setEtapa("votos-tecnica")}>Voltar</button>
          <button
            type="button"
            disabled={!talentoInicial}
            onClick={() => setEtapa(edicao ? "revisao" : "detalhes")}
          >
            {edicao ? "Revisar personagem" : "Continuar"}
          </button>
        </CadernoEtapa>
      )}

      {etapa === "detalhes" && !edicao && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Detalhes do personagem")}</h2>

          {camposDetalhes.map(({ id, nome }) => (
            <div key={id} className="grid gap-1">
              <label htmlFor={`detalhe-${id}`}>{nome} (opcional)</label>
              <textarea
                id={`detalhe-${id}`}
                className={classeCampo}
                rows={5}
                value={detalhes[id]}
                onChange={(evento) => {
                  const texto = evento.target.value;
                  setDetalhes((atuais) => ({ ...atuais, [id]: texto }));
                }}
              />
            </div>
          ))}

          <button type="button" onClick={() => setEtapa("talento")}>Voltar</button>
          <button type="button" onClick={() => setEtapa("equipamentos")}>Continuar</button>
        </CadernoEtapa>
      )}

      {etapa === "equipamentos" && !edicao && (
        <CadernoEtapa ativo={!edicao} resumo={resumoCaderno}>
          <h2 className="text-xl font-bold">{tituloEtapa("Equipamentos iniciais")}</h2>
          <CadernoEscolhas><CartoesCaderno rotulo="Escolha seu pacote de equipamento" valor={pacoteId} opcoes={pacotesEquipamentoJujutsu} escolher={id=>{ setPacoteId(id); }}/></CadernoEscolhas>


          {pacote && (
            <div className="grid gap-2 rounded-lg bg-zinc-900/90 p-4 text-white">
              <p>
                {pesoDoPacote.toLocaleString("pt-BR")} / {capacidade.toLocaleString("pt-BR")} espaços
              </p>
              {pesoDoPacote > capacidade && (
                <p className="text-sm text-amber-300">Você começará com a condição Pesado.</p>
              )}
              {equipamentoSemTreino.length > 0 && (
                <p role="status" className="rounded-md border border-amber-500/40 bg-amber-950/40 p-3 text-sm text-amber-200">
                  Seu personagem não tem treino para usar {equipamentoSemTreino.map(({ nome }) => nome).join(", ")}.
                  Você pode escolher o pacote mesmo assim. Ao usar esses itens, recebe metade dos benefícios.
                </p>
              )}
              {pacote.observacao && <p className="text-sm">{pacote.observacao}</p>}
              <ul className="grid gap-2">
                {pacote.itens.map((item) => (
                  <li key={item.nome}>
                    <p className="font-semibold">{item.quantidade} × {item.nome}</p>
                    <p className="text-sm">{item.notas}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button type="button" onClick={() => setEtapa("detalhes")}>Voltar</button>
          <button type="button" disabled={!pacote} onClick={() => setEtapa("revisao")}>
            Revisar personagem
          </button>
        </CadernoEtapa>
      )}

      {etapa === "revisao" &&
        especie &&
        origem &&
        escolhasValidas &&
        estilo &&
        estiloCompleto &&
        tecnicaCompleta &&
        (edicao || pacote) &&
        talentoInicial && (
          <CadernoEtapa ativo={!edicao}>
            <h2 className="text-xl font-bold">{tituloEtapa("Revisão")}</h2>
            <p>Nome: {nome.trim()}</p>
            {peculiaridade && <p>Peculiaridade · {peculiaridade.nome}</p>}

            <div>
              <h3 className="font-bold">Atributos</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {atributosJujutsu.map(({ id, nome: nomeAtributo }) => {
                  const base = Number(atributos[id]);
                  const bonus = bonusDaOrigem(origem.id, id, escolhasValidas);
                  const bonusRestricao = restricaoCelestial && atributosRestricao.includes(id);

                  return (
                    <li key={id}>
                      {nomeAtributo}: {exibirBonus(atributosFinais[id])}
                      {(bonus !== 0 || bonusRestricao) && (
                        <span className="text-sm text-zinc-300">
                          {" "}({exibirBonus(base)} base
                          {bonus !== 0 && `, ${exibirBonus(bonus)} de origem`}
                          {bonusRestricao && ", +1 de Restrição Celestial"})
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 font-bold">Espécie</h3>
              <DetalhesEspecie especie={especie} />
            </div>

            <div>
              <h3 className="mb-2 font-bold">Origem</h3>
              {detalhesOrigem}
            </div>

            <div>
              <h3 className="font-bold">Estilo</h3>
              <p>{estilo.nome}</p>
              <p>Perícias treinadas: {periciasTreinadas.join(", ")}</p>
            </div>

            <div>
              <h3 className="font-bold">Talento inicial</h3>
              <p className="mt-1 font-semibold">{talentoInicial.nome}</p>
              <p>{talentoInicial.descricao}</p>
            </div>

            <div className="grid gap-2">
              <h3 className="font-bold">{restricaoCelestial ? "Arte Marcial" : "Ficha da Técnica"}</h3>
              <p className="font-semibold">{tecnica.nome.trim()}</p>
              <p className="whitespace-pre-wrap break-words">{tecnica.conceito.trim()}</p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {atributosTecnicaJujutsu.map(({ id, nome }) => (
                  <li key={id}>{nome}: {exibirBonus(atributosTecnicaFinais[id])}</li>
                ))}
              </ul>
              <TalentosDaTecnica valores={atributosTecnicaFinais} />
              <h3 className="font-semibold">Habilidades</h3>
              <p className="whitespace-pre-wrap break-words">{tecnica.habilidades.trim()}</p>
              {tecnica.votos.trim() && (
                <>
                  <h3 className="font-semibold">Votos Vinculativos</h3>
                  <p className="whitespace-pre-wrap break-words">{tecnica.votos.trim()}</p>
                </>
              )}
            </div>

            {!edicao && camposDetalhes.some(({ id }) => detalhes[id].trim()) && (
              <div className="grid gap-2">
                <h3 className="font-bold">Detalhes do personagem</h3>
                {camposDetalhes.map(({ id, nome }) => detalhes[id].trim() && (
                  <div key={id}>
                    <h4 className="font-semibold">{nome}</h4>
                    <p className="whitespace-pre-wrap break-words">{detalhes[id].trim()}</p>
                  </div>
                ))}
              </div>
            )}

            {!edicao && pacote && (
              <div>
                <h3 className="font-bold">Equipamentos iniciais</h3>
                <p>Pacote {pacote.nome}</p>
                <ul className="mt-1 list-disc pl-5">
                  {pacote.itens.map((item) => (
                    <li key={item.nome}>{item.quantidade} × {item.nome}</li>
                  ))}
                </ul>
              </div>
            )}

            <form action={finalizarPersonagem} className="flex flex-col gap-3">
              <fieldset className="grid gap-3 rounded-lg border border-[#665139] bg-[#231b13] p-4">
                <legend className="px-2 font-semibold text-[#ffe0a1]">Retrato do personagem</legend>
                <div className="flex flex-wrap items-center gap-4">
                  {fonteRetrato && (
                    <Image
                      key={fonteRetrato}
                      src={fonteRetrato}
                      alt="Prévia do retrato"
                      width={96}
                      height={96}
                      unoptimized
                      className="aspect-square rounded-lg object-cover"
                    />
                  )}
                  <div className="grid min-w-0 flex-1 gap-2">
                    <label htmlFor="retrato-personagem">
                      {fonteRetrato ? "Trocar imagem" : "Escolher imagem (opcional)"}
                    </label>
                    <CampoImagem id="retrato-personagem" disabled={preparandoRetrato || salvando} onFile={arquivo => void escolherRetrato(arquivo)} />
                    <p id="retrato-ajuda" className="text-sm text-zinc-300">
                      Escolha o enquadramento. JPG, PNG ou WebP.
                    </p>
                  </div>
                </div>
                {preparandoRetrato && <p role="status" className="text-sm">Preparando retrato…</p>}
                {erroRetrato && <p role="alert" className="text-sm text-amber-300">{erroRetrato}</p>}
                {retrato && (
                  <button
                    type="button"
                    disabled={preparandoRetrato || salvando}
                    className="justify-self-start text-sm text-[#ffe0a1] underline"
                    onClick={() => { setRetrato(null); setErroRetrato(""); }}
                  >
                    Descartar seleção
                  </button>
                )}
              </fieldset>
              <input type="hidden" name="nome" value={nome.trim()} />
              <input type="hidden" name="peculiaridadeId" value={peculiaridadeId} />
              {restricaoCelestial && atributosRestricao.map((id) => (
                <input key={id} type="hidden" name="atributosRestricao" value={id} />
              ))}
              <input type="hidden" name="especieId" value={especie.id} />
              <input type="hidden" name="origemId" value={origem.id} />
              <input type="hidden" name="estiloId" value={estilo.id} />
              <input type="hidden" name="periciaPrincipal" value={periciaPrincipal} />
              <input type="hidden" name="talentoInicialId" value={talentoInicial.id} />

              {edicao ? (
                <>
                  <input type="hidden" name="versaoFichaFeiticeiro" value={edicao.versao} />
                  <input type="hidden" name="abaRetorno" value={edicao.aba} />
                </>
              ) : camposDetalhes.map(({ id }) => (
                <textarea key={id} hidden readOnly name={`detalhe-${id}`} value={detalhes[id]} />
              ))}

              {!edicao && pacote && (
                <input type="hidden" name="pacoteEquipamentoId" value={pacote.id} />
              )}

              <input type="hidden" name="tecnicaNome" value={tecnica.nome} />
              <textarea hidden readOnly name="tecnicaConceito" value={tecnica.conceito} />
              <textarea hidden readOnly name="tecnicaHabilidades" value={tecnica.habilidades} />
              <textarea hidden readOnly name="tecnicaVotos" value={tecnica.votos} />

              {atributosTecnicaJujutsu.map(({ id }) => (
                <input
                  key={id}
                  type="hidden"
                  name={`tecnica-atributo-${id}`}
                  value={restricaoCelestial ? 0 : tecnica.atributosBase[id]}
                />
              ))}

              {camposOrigem.map(({ id }) => (
                <input
                  key={id}
                  type="hidden"
                  name={`origem-${id}`}
                  value={escolhasValidas[id]}
                />
              ))}

              {atributosJujutsu.map(({ id }) => (
                <input
                  key={id}
                  type="hidden"
                  name={`atributo-${id}`}
                  value={atributos[id]}
                />
              ))}

              {extrasSelecionadas.map((pericia) => (
                <input key={pericia} type="hidden" name="periciasExtras" value={pericia} />
              ))}

              {erro && <p role="alert">{erro}</p>}

              <button
                type="button"
                disabled={preparandoRetrato || salvando}
                onClick={() => setEtapa(edicao ? "talento" : "equipamentos")}
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={preparandoRetrato || salvando}
                className="rounded-md bg-white p-2 text-black disabled:opacity-50"
              >
                {salvando ? "Salvando..." : edicao ? "Salvar alterações" : "Finalizar personagem"}
              </button>
            </form>
          </CadernoEtapa>
        )}
    </section>
  );
}
