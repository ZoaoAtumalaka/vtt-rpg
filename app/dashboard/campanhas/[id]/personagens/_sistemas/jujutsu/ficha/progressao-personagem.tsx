"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { atributosJujutsu } from "../criacao/atributos-jujutsu";
import { atributosTecnicaJujutsu } from "../criacao/atributos-tecnica-jujutsu";
import { confirmarEvolucao, ganharExperiencia, removerExperiencia } from "./progressao-actions";
import CelebracaoEvolucao, { type RecompensaEvolucao } from "./celebracao-evolucao";
import styles from "./progressao-visual.module.css";
import {
  expPorNivel, grausDeTreino, modificadoresHorizontais, motivoTalentoDaEvolucao,
  nivelMaximo, pontosPorNivel, quantidadeAprimoramentos, tetoDaHabilidade, tiposDeCombate,
  type ContextoProgressao,
} from "./progressao-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  contexto: ContextoProgressao;
  podeRemoverExp: boolean;
};
const campo = styles.campo;
const botao = styles.botao;

export default function ProgressaoPersonagem(props: Props) {
  // A celebração precisa sobreviver à atualização de nível retornada pelo servidor.
  const [recompensa, setRecompensa] = useState<RecompensaEvolucao | null>(null);
  return <>
    <FormularioProgressao key={props.contexto.nivel} {...props} celebrar={setRecompensa} />
    {recompensa && <CelebracaoEvolucao recompensa={recompensa} fechar={() => setRecompensa(null)} />}
  </>;
}

function FormularioProgressao({ campanhaId, personagemId, contexto, podeRemoverExp, celebrar }: Props & { celebrar: (recompensa: RecompensaEvolucao) => void }) {
  const { nivel, proximo, progressao, pronto } = contexto;
  const exp = progressao.exp;
  const prontoParaEvoluir = exp === expPorNivel && nivel < nivelMaximo;
  const nivelPar = proximo % 2 === 0;
  const evoluiAtributo = !nivelPar || !contexto.restricaoCelestial;
  const energia = contexto.restricaoCelestial ? "PE" : "PEA";
  const janela = useRef<HTMLDialogElement>(null);
  const [pv, setPv] = useState(0);
  const [atributoId, setAtributoId] = useState("");
  const [pericias, setPericias] = useState<string[]>([]);
  const [talentoId, setTalentoId] = useState("");
  const [tipo, setTipo] = useState("vertical");

  const [erroExp, adicionarExp, adicionandoExp] = useActionState(
    ganharExperiencia.bind(null, campanhaId, personagemId), "",
  );
  const [erroRemocao, tirarExp, removendoExp] = useActionState(
    removerExperiencia.bind(null, campanhaId, personagemId), "",
  );
  const [erroEvolucao, evoluir, evoluindo] = useActionState(
    async (_anterior: string, formulario: FormData) => {
      const mensagem = await confirmarEvolucao(campanhaId, personagemId, _anterior, formulario);
      if (mensagem === "") {
        janela.current?.close();
        const pvGanho = Number(formulario.get("pv"));
        celebrar({ nivel: proximo, pv: pvGanho, energia, energiaGanho: pontosPorNivel - pvGanho });
      }
      return mensagem;
    }, "",
  );

  useEffect(() => {
    const dialog = janela.current;
    if (prontoParaEvoluir && dialog && !dialog.open) dialog.showModal();
  }, [prontoParaEvoluir]);

  const limitePericias = quantidadeAprimoramentos(contexto, atributoId);
  const opcoesTalento = contexto.talentos.map((talento) => ({
    talento,
    motivo: motivoTalentoDaEvolucao(contexto, talento, atributoId, pericias),
  }));
  const talentoValido = opcoesTalento.some(({ talento, motivo }) => talento.id === talentoId && !motivo);
  const prontoParaSalvar = (!evoluiAtributo || Boolean(atributoId)) &&
    (nivelPar || (pericias.length === limitePericias && talentoValido));

  const controleRemoverExp = podeRemoverExp && exp > 0 && nivel < nivelMaximo && (
    <form action={tirarExp}>
      <input type="hidden" name="nivelAtual" value={nivel} />
      <input type="hidden" name="expAtual" value={exp} />
      <button type="submit" disabled={removendoExp || adicionandoExp || evoluindo} className={botao}
        aria-label="Remover 1 EXP">
        −1 EXP
      </button>
    </form>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={styles.nivelMini}>Nível {nivel}</span>
        <span className={styles.exp}>
          {nivel === nivelMaximo ? "Nível máximo" : `EXP ${exp} / ${expPorNivel}`}
        </span>
        {nivel < nivelMaximo && (
          prontoParaEvoluir ? (
            <button
              type="button"
              className={`${botao} ${styles.evoluir}`}
              disabled={removendoExp}
              onClick={() => {
                const dialog = janela.current;
                if (dialog && !dialog.open) dialog.showModal();
              }}
            >
              Evoluir
            </button>
          ) : (
            <form action={adicionarExp}>
              <input type="hidden" name="nivelAtual" value={nivel} />
              <input type="hidden" name="expAtual" value={exp} />
              <button type="submit" disabled={adicionandoExp || removendoExp} className={botao}>+1 EXP</button>
            </form>
          )
        )}
        {controleRemoverExp}
      </div>
      {erroRemocao && <p className="mt-1 text-sm text-amber-300" role="alert">{erroRemocao}</p>}
      {erroExp && !prontoParaEvoluir && <p className="mt-1 text-sm text-amber-300" role="alert">{erroExp}</p>}

      {prontoParaEvoluir && (
        <dialog
          ref={janela}
          aria-labelledby="titulo-evolucao"
          className={styles.dialogo}
          onCancel={e => { if (evoluindo) e.preventDefault(); }}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="titulo-evolucao" className={styles.tituloDialogo}>Evoluir para o nível {proximo}</h2>
            <button type="button" className={styles.fechar} disabled={evoluindo} onClick={() => janela.current?.close()}>
              Fechar
            </button>
          </div>

          {controleRemoverExp && <div className="mt-3">{controleRemoverExp}</div>}
          {erroRemocao && <p className="mt-1 text-sm text-amber-300" role="alert">{erroRemocao}</p>}

          {!pronto ? (
            <p className="mt-4">Complete a ficha do feiticeiro e da técnica pelo botão Editar para liberar a evolução.</p>
          ) : (
            <form action={evoluir} className="mt-4 grid gap-4">
              <input type="hidden" name="nivelAtual" value={nivel} />
              <input type="hidden" name="expAtual" value={exp} />

              <fieldset className="rounded-lg border border-zinc-700 p-3">
                <legend className="px-1 font-semibold">Distribua +{pontosPorNivel} entre PV e {energia} máximos</legend>
                <label className="grid gap-1">
                  Pontos em PV
                  <select name="pv" value={pv} className={campo} onChange={(e) => setPv(Number(e.target.value))}>
                    {Array.from({ length: pontosPorNivel + 1 }, (_, pontos) => (
                      <option key={pontos} value={pontos}>{pontos}</option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 text-sm">PV +{pv} · {energia} +{pontosPorNivel - pv}</p>
              </fieldset>

              {evoluiAtributo && (
                <label className="grid gap-1">
                  +1 em um atributo {nivelPar ? "de técnica" : "do feiticeiro"}
                  <select name="atributoId" className={campo} required value={atributoId} onChange={(e) => {
                    setAtributoId(e.target.value);
                    setPericias([]);
                    setTalentoId("");
                  }}>
                    <option value="">Selecione</option>
                    {(nivelPar ? atributosTecnicaJujutsu : atributosJujutsu).map(({ id, nome }) => (
                      <option key={id} value={id}>{nome}</option>
                    ))}
                  </select>
                </label>
              )}

              {nivelPar ? (
                <>
                  <fieldset className="grid gap-2 rounded-lg border border-zinc-700 p-3 sm:grid-cols-2">
                    <legend className="px-1 font-semibold">Evolução Natural</legend>
                    {([
                      { id: "ataque", nome: "Ataque" },
                      { id: "defesa", nome: "Defesa" },
                    ] as const).map(({ id, nome }) => (
                      <label key={id} className="grid gap-1">
                        {nome} +2
                        <select name={id} className={campo} required defaultValue="">
                          <option value="">Selecione</option>
                          {tiposDeCombate.map((opcao) => (
                            <option key={opcao.id} value={opcao.id}>{opcao.nome}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </fieldset>

                  <fieldset className="grid gap-2 rounded-lg border border-zinc-700 p-3">
                    <legend className="px-1 font-semibold">{contexto.restricaoCelestial ? "Desenvolvimento de arte marcial" : "Desenvolvimento de técnica"}</legend>
                    <label className="grid gap-1">
                      Expansão
                      <select name="tipo" className={campo} value={tipo} onChange={(e) => setTipo(e.target.value)}>
                        <option value="vertical">Vertical · nova habilidade</option>
                        <option value="horizontal">Horizontal · melhorar habilidade existente</option>
                      </select>
                    </label>
                    <p className="text-sm">
                      {tipo === "vertical"
                        ? (contexto.restricaoCelestial ? "Crie uma habilidade para a sua arte marcial." : "Crie uma habilidade que venha da regra central da sua técnica.")
                        : "Escolha um modificador que a habilidade ainda não tenha e some ao custo atual."}
                      {" "}Teto neste nível: {tetoDaHabilidade(proximo)} {energia}.
                    </p>
                    <label className="grid gap-1">
                      {tipo === "vertical" ? "Nome da habilidade nova" : "Nome da habilidade existente"}
                      <input name="habilidade" className={campo} required />
                    </label>
                    {tipo === "horizontal" && (
                      <label className="grid gap-1">
                        Modificador adicionado
                        <select name="modificador" className={campo} required defaultValue="">
                          <option value="">Selecione</option>
                          {modificadoresHorizontais.map((opcao) => <option key={opcao}>{opcao}</option>)}
                        </select>
                      </label>
                    )}
                    <label className="grid gap-1">
                      Custo total em {energia}
                      <input name="custo" type="number" min={0} max={tetoDaHabilidade(proximo)} step={1} className={campo} required />
                    </label>
                    <label className="grid gap-1">
                      {tipo === "vertical" ? "Descrição da habilidade" : "O que muda na habilidade"}
                      <textarea name="descricao" rows={4} className={campo} required />
                    </label>
                  </fieldset>
                </>
              ) : (
                <>
                  <fieldset className="grid gap-2 rounded-lg border border-zinc-700 p-3 sm:grid-cols-2">
                    <legend className="px-1 font-semibold">
                      Aprimore perícias ({pericias.length} / {limitePericias})
                    </legend>
                    {contexto.disponiveis.map((pericia) => {
                      const marcado = pericias.includes(pericia);
                      const rank = contexto.ranks[pericia] ?? 0;
                      return (
                        <label key={pericia} className="flex items-start gap-2 text-sm">
                          <input
                            type="checkbox" name="pericias" value={pericia} checked={marcado}
                            disabled={!marcado && pericias.length >= limitePericias}
                            onChange={(e) => {
                              setPericias((atuais) => e.target.checked
                                ? [...atuais, pericia] : atuais.filter((item) => item !== pericia));
                            }}
                          />
                          <span>
                            {pericia}
                            <span className="block text-xs text-zinc-300">
                              {grausDeTreino[rank]} → {grausDeTreino[rank + 1]}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </fieldset>

                  <label className="grid gap-1">
                    Novo talento
                    <select
                      name="talentoId" className={campo} required
                      value={talentoValido ? talentoId : ""}
                      onChange={(e) => setTalentoId(e.target.value)}
                    >
                      <option value="">Selecione</option>
                      {opcoesTalento.map(({ talento, motivo }) => (
                        <option key={talento.id} value={talento.id} disabled={Boolean(motivo)}>
                          {talento.nome}{motivo ? ` — ${motivo}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {talentoValido && (
                    <p className="text-sm">{opcoesTalento.find(({ talento }) => talento.id === talentoId)?.talento.descricao}</p>
                  )}
                </>
              )}

              {erroEvolucao && <p role="alert" className="text-sm text-amber-300">{erroEvolucao}</p>}
              <button type="submit" className={`${botao} ${styles.evoluir}`} disabled={evoluindo || removendoExp || !prontoParaSalvar}>
                {evoluindo ? "Salvando…" : "Confirmar evolução"}
              </button>
            </form>
          )}
        </dialog>
      )}
    </div>
  );
}