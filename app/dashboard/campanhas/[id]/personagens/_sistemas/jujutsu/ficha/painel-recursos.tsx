"use client";

import { useRouter } from "next/navigation";
import { useActionState, useRef, useState, type ReactNode } from "react";

import JanelaFicha from "../../../_compartilhado/janela-ficha";
import { ajustarRecursoPersonagem, ajustarRecursosEmLote } from "./recursos-actions";
import {
  aplicarAjusteDeRecurso,
  limiteAtualDoRecurso,
  maiorMaximoDeRecurso,
  maximoDeAjustesPorEnvio,
  recursosJujutsu,
  type AjusteDeRecurso,
  type EstadoDosRecursos,
} from "./recursos-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  recursos: EstadoDosRecursos;
  restricaoCelestial?: boolean;
  children?: ReactNode;
};

const classeBotao = "vtt-ficha-recurso-botao";

export default function PainelRecursos({ campanhaId, personagemId, recursos, restricaoCelestial, children }: Props) {
  const router = useRouter();
  const fila = useRef<AjusteDeRecurso[]>([]);
  const [erro, setErro] = useState("");
  const [previa, setPrevia] = useState<{
    recursosDeOrigem: EstadoDosRecursos;
    recursos: EstadoDosRecursos;
    salvando: boolean;
  } | null>(null);

  const [erroMaximos, ajustarMaximos, salvandoMaximos] = useActionState(
    ajustarRecursoPersonagem.bind(null, campanhaId, personagemId),
    "",
  );
  const salvando = previa?.salvando ?? false;
  const ocupado = salvando || salvandoMaximos;
  // Enquanto a fila está em andamento, a resposta de cada lote é a base dos próximos cliques.
  const recursosVisiveis = previa && (salvando || previa.recursosDeOrigem === recursos)
    ? previa.recursos
    : recursos;

  async function ajustar(movimento: AjusteDeRecurso) {
    if (salvandoMaximos) return;
    fila.current.push(movimento);
    setPrevia((anterior) => ({
      recursosDeOrigem: recursos,
      recursos: aplicarAjusteDeRecurso(
        anterior && (anterior.salvando || anterior.recursosDeOrigem === recursos) ? anterior.recursos : recursos,
        movimento,
      ),
      salvando: true,
    }));
    if (fila.current.length > 1) return;

    setErro("");
    try {
      while (fila.current.length > 0) {
        const lote = fila.current.slice(0, maximoDeAjustesPorEnvio);
        const resultado = await ajustarRecursosEmLote(campanhaId, personagemId, lote);
        if ("erro" in resultado) {
          setErro(resultado.erro);
          break;
        }

        fila.current.splice(0, lote.length);
        setPrevia({
          recursosDeOrigem: recursos,
          recursos: fila.current.reduce(aplicarAjusteDeRecurso, resultado.recursos),
          salvando: fila.current.length > 0,
        });
      }
    } catch {
      setErro("A conexão falhou durante o ajuste. Confira o valor atualizado antes de tentar novamente.");
    } finally {
      if (fila.current.length > 0) {
        fila.current = [];
        setPrevia(null);
        router.refresh();
      }
    }
  }
  const definicoes = recursosJujutsu.map((recurso) => restricaoCelestial && recurso.id === "pea"
    ? { ...recurso, nome: "PE", descricao: "Pontos de Energia" }
    : recurso);

  return (
    <>
      <div aria-labelledby="titulo-recursos">
        <h2 id="titulo-recursos" className="text-xl font-bold">Recursos</h2>

        <div className="vtt-ficha-recursos">
          {definicoes.map(({ id, nome, descricao }) => {
            const { atual, maximo } = recursosVisiveis[id];
            const acima = Math.max(0, atual - maximo);
            const preenchimento = maximo > 0
              ? (Math.min(atual, maximo) / maximo) * 100
              : acima > 0 ? 100 : 0;

            return (
              <div key={id} data-recurso={id} className="vtt-ficha-recurso">
                <h3 className="vtt-ficha-recurso-titulo">
                  <strong>{nome}</strong> <span>{descricao}</span>
                </h3>
                <div className="vtt-ficha-recurso-barra">
                  <div className="vtt-ficha-recurso-controles">
                    <span
                      aria-hidden="true"
                      data-excedente={acima > 0}
                      className="vtt-ficha-recurso-preenchimento"
                      style={{ width: `${preenchimento}%` }}
                    />
                    <button
                      type="button"
                      onClick={() => void ajustar({ id, delta: -1 })}
                      aria-label={`Reduzir ${nome} em 1`}
                      className={classeBotao}
                      disabled={salvandoMaximos || atual === 0}
                    >
                      −
                    </button>

                    <p aria-live="polite" className="vtt-ficha-recurso-valor">
                      <span className="sr-only">{nome}: </span>
                      {atual} / {maximo}
                      {acima > 0 && <small>+{acima} acima do máximo</small>}
                    </p>

                    <button
                      type="button"
                      onClick={() => void ajustar({ id, delta: 1 })}
                      aria-label={`Recuperar 1 ${nome}`}
                      className={classeBotao}
                      disabled={salvandoMaximos || atual >= limiteAtualDoRecurso(id, maximo)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {children}
        </div>

        <span className="sr-only" role="status">{salvando ? "Salvando recursos" : ""}</span>
        {erro && <p role="alert" className="mt-2 text-sm text-amber-300">{erro}</p>}
      </div>

      <JanelaFicha titulo="Ajustar máximos">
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
      </JanelaFicha>
    </>
  );
}
