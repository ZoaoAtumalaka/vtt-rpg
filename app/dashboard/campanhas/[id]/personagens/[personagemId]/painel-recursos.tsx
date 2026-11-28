"use client";

import { useActionState } from "react";

import { ajustarRecursoPersonagem } from "./recursos-actions";
import { limiteAtualDoRecurso, recursosJujutsu, type EstadoDosRecursos } from "./recursos-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  recursos: EstadoDosRecursos;
};

const classeBotao = "vtt-ficha-recurso-botao";

export default function PainelRecursos({ campanhaId, personagemId, recursos }: Props) {
  const [erro, ajustar, salvando] = useActionState(
    ajustarRecursoPersonagem.bind(null, campanhaId, personagemId),
    "",
  );

  return (
    <form action={ajustar} aria-busy={salvando} aria-labelledby="titulo-recursos">
      <h2 id="titulo-recursos" className="text-xl font-bold">Recursos</h2>

      <div className="vtt-ficha-recursos">
        {recursosJujutsu.map(({ id, nome, descricao }) => {
          const { atual, maximo } = recursos[id];
          const acima = Math.max(0, atual - maximo);
          const preenchimento = maximo > 0
            ? (Math.min(atual, maximo) / maximo) * 100
            : acima > 0 ? 100 : 0;

          return (
            <div key={id} data-recurso={id} className="vtt-ficha-recurso">
              <h3 className="vtt-ficha-recurso-titulo">
                <strong>{nome}</strong> <span>{descricao}</span>
              </h3>
              <div className="vtt-ficha-recurso-controles">
                <span
                  aria-hidden="true"
                  data-excedente={acima > 0}
                  className="vtt-ficha-recurso-preenchimento"
                  style={{ width: `${preenchimento}%` }}
                />
                <button
                  type="submit"
                  name="ajuste"
                  value={`${id}-gastar`}
                  aria-label={`Reduzir ${nome} em 1`}
                  className={classeBotao}
                  disabled={salvando || atual === 0}
                >
                  −
                </button>

                <p aria-live="polite" className="vtt-ficha-recurso-valor">
                  <span className="sr-only">{nome}: </span>
                  {atual} / {maximo}
                  {acima > 0 && <small>+{acima} acima do máximo</small>}
                </p>

                <button
                  type="submit"
                  name="ajuste"
                  value={`${id}-recuperar`}
                  aria-label={`Recuperar 1 ${nome}`}
                  className={classeBotao}
                  disabled={salvando || atual >= limiteAtualDoRecurso(id, maximo)}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {erro && <p role="alert" className="mt-2 text-sm text-amber-300">{erro}</p>}
    </form>
  );
}