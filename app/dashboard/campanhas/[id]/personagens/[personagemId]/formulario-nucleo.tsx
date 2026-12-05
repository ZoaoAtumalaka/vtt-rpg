"use client";

import { useActionState, useState } from "react";
import { atributosJujutsu, bonusIniciais } from "../novo/atributos-jujutsu";
import { salvarNucleo } from "./nucleos-actions";
import { limiteNomeNucleo, type NumeroNucleo } from "./nucleos-jujutsu";

type Identificacao = {
  campanhaId: string;
  personagemId: string;
  numero: NumeroNucleo;
};

import type { calcularTalentoCoringa } from "./talento-coringa";

const campo = "rounded-md border border-zinc-600 bg-zinc-950 p-2 text-white";
const botao = "rounded-md bg-white px-3 py-2 text-sm font-semibold text-black disabled:opacity-50";

function Resultado({ resposta }: { resposta: string | null }) {
  if (resposta === null) return null;
  if (!resposta) return <p role="status" className="text-sm">Salvo.</p>;
  return <p role="alert" className="text-sm text-amber-300">{resposta}</p>;
}

export function NomeDoNucleo({ campanhaId, personagemId, numero, nome }: Identificacao & { nome?: string }) {
  const [resposta, salvar, salvando] = useActionState(
    salvarNucleo.bind(null, campanhaId, personagemId, numero, "nome"), null,
  );
  const padrao = `Núcleo ${numero}`;

  return (
    <section className="vtt-ficha-painel space-y-2" aria-labelledby="titulo-nucleo">
      <h2 id="titulo-nucleo" className="text-xl font-bold break-words">{nome || padrao}</h2>
      <form action={salvar} className="space-y-2">
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid min-w-0 flex-1 basis-48 gap-1 text-sm">
            Nome do núcleo
            <input name="nome" key={nome ?? ""} defaultValue={nome ?? ""} maxLength={limiteNomeNucleo}
              placeholder={padrao} className={campo} />
          </label>
          <button disabled={salvando} className={botao}>Salvar nome</button>
        </div>
        <Resultado resposta={resposta} />
      </form>
    </section>
  );
}

export function AtributosDoNucleo({ campanhaId, personagemId, numero, atributos }:
Identificacao & { atributos: Record<string, unknown> | null }) {
  const [resposta, salvar, salvando] = useActionState(
    salvarNucleo.bind(null, campanhaId, personagemId, numero, "atributos"), null,
  );

  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-sm underline">Editar atributos do núcleo</summary>
      <form action={salvar} className="mt-3 grid gap-3">
        <p className="text-sm">Distribua +3, +2, 0 e −1 uma vez cada. Os bônus de origem e progressão entram automaticamente.</p>
        <div className="grid grid-cols-2 gap-2">
          {atributosJujutsu.map(({ id, nome }) => (
            <label key={id} className="grid min-w-0 gap-1 text-sm">
              {nome}
              <select key={String(atributos?.[id] ?? "")}
                name={id} defaultValue={String(atributos?.[id] ?? "")} className={campo} required>
                <option value="" disabled>Selecione</option>
                {bonusIniciais.map((bonus) => (
                  <option key={bonus} value={bonus}>{bonus > 0 ? `+${bonus}` : bonus}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <Resultado resposta={resposta} />
        <button disabled={salvando} className={`${botao} justify-self-start`}>Salvar atributos</button>
      </form>
    </details>
  );
}


type SelecaoCoringa = Pick<ReturnType<typeof calcularTalentoCoringa>, "grupos" | "atual">;

export function EscolherTalentoCoringa({ campanhaId, personagemId, numero, grupos, atual }:
Identificacao & SelecaoCoringa) {
  const [resposta, salvar, salvando] = useActionState(
    salvarNucleo.bind(null, campanhaId, personagemId, numero, "coringa"), null,
  );
  const [escolha, setEscolha] = useState(atual?.id ?? "");
  const selecionado = grupos.flatMap(({ talentos }) => talentos).find(({ id }) => id === escolha);

  return (
    <section className="vtt-ficha-painel space-y-2" aria-labelledby="titulo-talentocoringa">
      <h2 id="titulo-talentocoringa" className="text-lg font-bold">Talento Coringa</h2>
      <p className="text-sm">{atual?.nome ?? "Escolha o Talento Inicial deste núcleo."}</p>
      {atual?.motivo && <p className="text-sm text-amber-300">{atual.motivo}</p>}
      <details>
        <summary className="w-fit cursor-pointer text-sm font-semibold underline">Escolher Talento</summary>
        <form action={salvar} className="mt-3 grid gap-3">
          <label className="grid min-w-0 gap-1 text-sm">
            Talento inicial do núcleo
            <select name="talentoId" required className={`${campo} w-full`}
              value={escolha} onChange={(evento) => setEscolha(evento.target.value)}>
              <option value="" disabled>Selecione um talento</option>
              {grupos.map(({ nome, talentos }) => (
                <optgroup key={nome} label={nome}>
                  {talentos.map(({ id, nome, motivo }) => (
                    <option key={id} value={id} disabled={Boolean(motivo)}>
                      {motivo ? `${nome} · ${motivo}` : nome}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {selecionado && <p className="text-sm">{selecionado.descricao}</p>}
          <Resultado resposta={resposta} />
          <button disabled={salvando || !selecionado || Boolean(selecionado.motivo)}
            className={`${botao} justify-self-start`}>
            {salvando ? "Salvando…" : "Salvar talento"}
          </button>
        </form>
      </details>
    </section>
  );
}
