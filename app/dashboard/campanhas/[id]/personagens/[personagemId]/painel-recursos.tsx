"use client";

import { useActionState } from "react";

import { ajustarRecursoPersonagem } from "./recursos-actions";
import { limiteAtualDoRecurso, maiorMaximoDeRecurso, recursosJujutsu, type EstadoDosRecursos } from "./recursos-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  recursos: EstadoDosRecursos;
  restricaoCelestial?: boolean;
};

const classeBotao = "vtt-ficha-recurso-botao";

export default function PainelRecursos({ campanhaId, personagemId, recursos, restricaoCelestial }: Props) {
  const [erro, ajustar, salvando] = useActionState(
    ajustarRecursoPersonagem.bind(null, campanhaId, personagemId),
    "",
  );

  const [erroMaximos, ajustarMaximos, salvandoMaximos] = useActionState(
    ajustarRecursoPersonagem.bind(null, campanhaId, personagemId),
    "",
  );
  const ocupado = salvando || salvandoMaximos;
  const definicoes = recursosJujutsu.map((recurso) => restricaoCelestial && recurso.id === "pea"
    ? { ...recurso, nome: "PE", descricao: "Pontos de Energia" }
    : recurso);

  return (
    <>
      <form action={ajustar} aria-busy={salvando} aria-labelledby="titulo-recursos">
        <h2 id="titulo-recursos" className="text-xl font-bold">Recursos</h2>

        <div className="vtt-ficha-recursos">
          {definicoes.map(({ id, nome, descricao }) => {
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
                    disabled={ocupado || atual === 0}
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
                    disabled={ocupado || atual >= limiteAtualDoRecurso(id, maximo)}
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

      <details className="vtt-ficha-ferramenta mt-3">
        <summary>Ajustar máximos</summary>
        <form action={ajustarMaximos} className="mt-3 space-y-3" aria-busy={salvandoMaximos}>
          <p className="text-sm">Preencha só os máximos que quer mudar. O ajuste acompanha a progressão.</p>
          <div className="vtt-ficha-campos">
            {definicoes.map(({ id, nome }) => (
              <label key={id}>
                {nome} máximo
                <input type="number" name={`maximo-${id}`} min={0} max={maiorMaximoDeRecurso}
                  placeholder={String(recursos[id].maximo)} />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className="vtt-inicio-botao" name="ajuste" value="maximos" disabled={ocupado}>
              Salvar máximos
            </button>
            <button className="vtt-ficha-acao-secundaria" name="ajuste" value="restaurar-maximos"
              disabled={ocupado} formNoValidate>
              Restaurar pela ficha
            </button>
          </div>
          {erroMaximos && <p role="alert" className="text-sm text-amber-300">{erroMaximos}</p>}
        </form>
      </details>
    </>
  );
}
