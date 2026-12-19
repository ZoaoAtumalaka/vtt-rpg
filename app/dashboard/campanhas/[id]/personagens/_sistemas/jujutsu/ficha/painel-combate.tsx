"use client";

import { useActionState, useState } from "react";
import JanelaFicha from "../../../_compartilhado/janela-ficha";
import { useTesteDaFicha } from "../../../_compartilhado/mesa-testes";

import { editarCombatePersonagem } from "../criacao/actions";
import { salvarNucleo } from "./nucleos-actions";
import { type calcularCombate } from "./combate-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  versao: number;
  nucleo?: 2 | 3;
  valores: ReturnType<typeof calcularCombate>;
};

function exibir(numero: number) {
  return numero > 0 ? `+${numero}` : String(numero);
}

export default function PainelCombate({ campanhaId, personagemId, versao, valores, nucleo }: Props) {
  const testar = useTesteDaFicha();
  const [flanqueado, definirFlanqueado] = useState(false);
  const [resposta, salvar, salvando] = useActionState<string | null, FormData>(
    nucleo
      ? salvarNucleo.bind(null, campanhaId, personagemId, nucleo, "combate")
      : editarCombatePersonagem.bind(null, campanhaId, personagemId),
    null,
  );

  return (
    <section className="mt-6" aria-labelledby="dano-e-defesa">
      <h2 id="dano-e-defesa" className="text-xl font-bold">Dano e defesa</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {valores.map(({ id, nome, total }) => (
          <div key={id} className="rounded-lg border border-zinc-700 bg-zinc-900/90 p-3">
            <dt className="text-sm text-zinc-300">{nome}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums">{exibir(total)}</dd>
          </div>
        ))}
      </dl>

      <div className="vtt-ficha-acoes-combate">
        <JanelaFicha titulo="Ações e defesa">
          <p className="vtt-ficha-formula">
            Dano final = dano do golpe + ataque − defesa − redução do Bloqueio.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Atacar custa 1 Ação. Use Luta com Vigor no corpo a corpo ou Pontaria com Agilidade à distância. O segundo ataque tem −5 no teste e o terceiro, −10.</li>
            <li>Defender é gratuito. Use Reflexos para desviar ou Fortitude para bloquear. Num Bloqueio bem-sucedido, reduza em 3 o dano que sobrou após a Defesa, até o mínimo de 0. Alguns ataques pedem Vontade.</li>
            <li>Preparar custa 1 Ação e concede +1d6 no próximo teste. Conversar e largar um item são ações simples, gratuitas.</li>
          </ul>
          {testar && <div className="mt-3 grid gap-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={flanqueado} onChange={evento => definirFlanqueado(evento.target.checked)} />
              O alvo está flanqueado
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="vtt-ficha-botao-modal"
                onClick={() => void testar("vigor", "Luta", { contexto: "ataque", alvoFlanqueado: flanqueado })}>Atacar em Luta</button>
              <button type="button" className="vtt-ficha-botao-modal"
                onClick={() => void testar("agilidade", "Pontaria", { contexto: "ataque", alvoFlanqueado: flanqueado })}>Atacar em Pontaria</button>
              <button type="button" className="vtt-ficha-botao-modal"
                onClick={() => void testar("agilidade", "Reflexos", { contexto: "desviar" })}>Desviar</button>
            </div>
          </div>}
          </JanelaFicha>
          <JanelaFicha titulo="Ajustar valores">
            <form action={salvar} className="mt-3 grid gap-3">
              <input type="hidden" name="versaoFichaFeiticeiro" value={versao} />
              <p className="text-sm text-zinc-300">
                Use os ajustes para armaduras ou outros bônus e penalidades da mesa.
                Origem e progressão entram automaticamente.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {valores.map(({ id, nome, ajuste, origem, progressao }) => (
                  <label key={id} className="grid gap-1 text-sm">
                    Ajuste de {nome.toLocaleLowerCase("pt-BR")}
                    <input
                      key={`${versao}-${ajuste}`}
                      name={id}
                      type="number"
                      step={1}
                      required
                      defaultValue={ajuste}
                      className="rounded-md border border-zinc-600 bg-zinc-950 p-2 text-white"
                    />
                    <span className="text-zinc-300">
                      Origem {exibir(origem)} · Progressão {exibir(progressao)}
                    </span>
                  </label>
                ))}
              </div>
              {resposta === "" && <p role="status" className="text-sm">Valores salvos.</p>}
              {resposta && <p role="alert" className="text-sm text-amber-300">{resposta}</p>}
              <button
                type="submit"
                disabled={salvando}
                className="justify-self-start rounded-md bg-white px-3 py-2 text-sm font-semibold text-black disabled:opacity-50"
              >
                {salvando ? "Salvando…" : "Salvar ajustes"}
              </button>
            </form>
          </JanelaFicha>
      </div>
    </section>
  );
}
