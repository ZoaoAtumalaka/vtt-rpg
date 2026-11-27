"use client";

import { useActionState, useState } from "react";

import DetalhesEspecie from "../detalhes-especie";
import { criarPersonagem } from "./actions";
import {
  atributosJujutsu,
  bonusIniciais,
  type AtributoJujutsu,
} from "./atributos-jujutsu";
import { especies } from "./especies-jujutsu";
import { estilosJujutsu, prepararPericiasDoEstilo } from "./estilos-jujutsu";
import {
  bonusDaOrigem,
  camposDaOrigem,
  lerEscolhasOrigem,
  origensJujutsu,
  periciasDaOrigem,
  resumoEscolhasOrigem,
} from "./origens-jujutsu";

type Etapa =
  | "identidade"
  | "atributos"
  | "especie"
  | "origem"
  | "estilo"
  | "revisao";

type Props = {
  campanhaId: string;
};

const classeCampo = "rounded-md bg-white p-2 text-black";

function exibirBonus(valor: number) {
  return valor > 0 ? `+${valor}` : String(valor);
}

export default function FormularioPersonagem({ campanhaId }: Props) {
  const [etapa, setEtapa] = useState<Etapa>("identidade");
  const [nome, setNome] = useState("");
  const [atributos, setAtributos] = useState<Record<AtributoJujutsu, string>>({
    vigor: "",
    agilidade: "",
    intelecto: "",
    emocao: "",
  });
  const [especieId, setEspecieId] = useState("");
  const [origemId, setOrigemId] = useState("");
  const [escolhasOrigem, setEscolhasOrigem] = useState<Record<string, string>>({});
  const [estiloId, setEstiloId] = useState("");
  const [periciaPrincipal, setPericiaPrincipal] = useState("");
  const [periciasExtras, setPericiasExtras] = useState<string[]>([]);

  const [erro, finalizarPersonagem, salvando] = useActionState(
    criarPersonagem.bind(null, campanhaId),
    "",
  );

  const especie = especies.find((opcao) => opcao.id === especieId);
  const origem = origensJujutsu.find((opcao) => opcao.id === origemId);
  const estilo = estilosJujutsu.find((opcao) => opcao.id === estiloId);

  const camposOrigem = camposDaOrigem(origemId);
  const escolhasValidas = lerEscolhasOrigem(
    origemId,
    (id) => escolhasOrigem[id],
  );

  const atributosPreenchidos = atributosJujutsu.every(
    ({ id }) => atributos[id] !== "",
  );

  const intelecto =
    Number(atributos.intelecto) +
    bonusDaOrigem(origemId, "intelecto", escolhasValidas);

  const treinoEstilo =
    estilo && origem && escolhasValidas
      ? prepararPericiasDoEstilo(
          estilo,
          periciasDaOrigem(origem, escolhasValidas),
          intelecto,
          periciaPrincipal,
        )
      : null;

  const extrasSelecionadas = treinoEstilo
    ? periciasExtras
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
          <p key={id} className="mt-2">
            {rotulo}: {escolha}
          </p>
        ),
      )}
    </div>
  ) : null;

  return (
    <section className="mt-6 flex flex-col gap-3">
      {etapa === "identidade" && (
        <>
          <h2 className="text-xl font-bold">1. Identidade</h2>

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
            onClick={() => setEtapa("atributos")}
          >
            Continuar
          </button>
        </>
      )}

      {etapa === "atributos" && (
        <>
          <h2 className="text-xl font-bold">2. Atributos</h2>
          <p>Distribua os valores +3, +2, 0 e −1. Use cada valor uma vez.</p>

          <div className="grid gap-3 sm:grid-cols-2">
            {atributosJujutsu.map(({ id, nome: nomeAtributo }) => (
              <div key={id} className="flex flex-col gap-1">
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
                      <option
                        key={bonus}
                        value={valor}
                        disabled={usadoEmOutroAtributo}
                      >
                        {exibirBonus(bonus)}
                      </option>
                    );
                  })}
                </select>
              </div>
            ))}
          </div>

          <button type="button" onClick={() => setEtapa("identidade")}>
            Voltar
          </button>
          <button
            type="button"
            disabled={!atributosPreenchidos}
            onClick={() => setEtapa("especie")}
          >
            Continuar
          </button>
        </>
      )}

      {etapa === "especie" && (
        <>
          <h2 className="text-xl font-bold">3. Espécie</h2>

          <label htmlFor="especie">Escolha uma espécie</label>
          <select
            id="especie"
            value={especieId}
            onChange={(evento) => setEspecieId(evento.target.value)}
            className={classeCampo}
          >
            <option value="">Selecione uma opção</option>
            {especies.map((opcao) => (
              <option key={opcao.id} value={opcao.id}>
                {opcao.nome}
              </option>
            ))}
          </select>

          {especie && <DetalhesEspecie especie={especie} />}

          <button type="button" onClick={() => setEtapa("atributos")}>
            Voltar
          </button>
          <button
            type="button"
            disabled={!especie}
            onClick={() => setEtapa("origem")}
          >
            Continuar
          </button>
        </>
      )}

      {etapa === "origem" && (
        <>
          <h2 className="text-xl font-bold">4. Origem</h2>

          <label htmlFor="origem">Escolha uma origem</label>
          <select
            id="origem"
            value={origemId}
            onChange={(evento) => {
              setOrigemId(evento.target.value);
              setEscolhasOrigem({});
            }}
            className={classeCampo}
          >
            <option value="">Selecione uma opção</option>
            {origensJujutsu.map((opcao) => (
              <option key={opcao.id} value={opcao.id}>
                {opcao.nome}
              </option>
            ))}
          </select>

          {camposOrigem.map(({ id, rotulo, opcoes }) => (
            <div key={id} className="flex flex-col gap-1">
              <label htmlFor={`origem-${id}`}>{rotulo}</label>

              {opcoes ? (
                <select
                  id={`origem-${id}`}
                  value={escolhasOrigem[id] ?? ""}
                  onChange={(evento) =>
                    atualizarEscolhaOrigem(id, evento.target.value)
                  }
                  className={classeCampo}
                >
                  <option value="">Selecione uma opção</option>
                  {opcoes.map(({ valor, nome: nomeOpcao }) => (
                    <option key={valor} value={valor}>
                      {nomeOpcao}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={`origem-${id}`}
                  type="text"
                  value={escolhasOrigem[id] ?? ""}
                  maxLength={120}
                  onChange={(evento) =>
                    atualizarEscolhaOrigem(id, evento.target.value)
                  }
                  className={classeCampo}
                />
              )}
            </div>
          ))}

          {detalhesOrigem}

          <button type="button" onClick={() => setEtapa("especie")}>
            Voltar
          </button>
          <button
            type="button"
            disabled={!origem || !escolhasValidas}
            onClick={() => setEtapa("estilo")}
          >
            Continuar
          </button>
        </>
      )}

      {etapa === "estilo" && (
        <>
          <h2 className="text-xl font-bold">5. Estilo e perícias</h2>

          <label htmlFor="estilo">Escolha um estilo</label>
          <select
            id="estilo"
            value={estiloId}
            onChange={(evento) => {
              setEstiloId(evento.target.value);
              setPericiaPrincipal("");
              setPericiasExtras([]);
            }}
            className={classeCampo}
          >
            <option value="">Selecione uma opção</option>
            {estilosJujutsu.map((opcao) => (
              <option key={opcao.id} value={opcao.id}>
                {opcao.nome}
              </option>
            ))}
          </select>

          {estilo && treinoEstilo && (
            <>
              <p>{estilo.descricao}</p>
              <p>Armas: {estilo.armas} · Armaduras: {estilo.armaduras}</p>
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
                      <option key={pericia} value={pericia}>
                        {pericia}
                      </option>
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
                                : extrasSelecionadas.filter(
                                    (item) => item !== pericia,
                                  ),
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

          <button type="button" onClick={() => setEtapa("origem")}>
            Voltar
          </button>
          <button
            type="button"
            disabled={!estiloCompleto}
            onClick={() => setEtapa("revisao")}
          >
            Revisar personagem
          </button>
        </>
      )}

      {etapa === "revisao" &&
        especie &&
        origem &&
        escolhasValidas &&
        estilo &&
        treinoEstilo &&
        estiloCompleto && (
          <>
            <h2 className="text-xl font-bold">6. Revisão</h2>
            <p>Nome: {nome.trim()}</p>

            <div>
              <h3 className="font-bold">Atributos</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {atributosJujutsu.map(({ id, nome: nomeAtributo }) => {
                  const base = Number(atributos[id]);
                  const bonus = bonusDaOrigem(origem.id, id, escolhasValidas);

                  return (
                    <li key={id}>
                      {nomeAtributo}: {exibirBonus(base + bonus)}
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
              <p>
                Perícias treinadas:{" "}
                {[...treinoEstilo.treinadas, ...extrasSelecionadas].join(", ")}
              </p>
            </div>

            <form action={finalizarPersonagem} className="flex flex-col gap-3">
              <input type="hidden" name="nome" value={nome.trim()} />
              <input type="hidden" name="especieId" value={especie.id} />
              <input type="hidden" name="origemId" value={origem.id} />
              <input type="hidden" name="estiloId" value={estilo.id} />
              <input
                type="hidden"
                name="periciaPrincipal"
                value={periciaPrincipal}
              />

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
                <input
                  key={pericia}
                  type="hidden"
                  name="periciasExtras"
                  value={pericia}
                />
              ))}

              {erro && <p role="alert">{erro}</p>}

              <button
                type="button"
                disabled={salvando}
                onClick={() => setEtapa("estilo")}
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="rounded-md bg-white p-2 text-black disabled:opacity-50"
              >
                {salvando ? "Salvando..." : "Finalizar personagem"}
              </button>
            </form>
          </>
        )}
    </section>
  );
}