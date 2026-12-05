"use client";

import { useActionState, useState } from "react";

import { salvarShikigami } from "./shikigamis-actions";
import { camposShikigami, type Shikigami } from "./shikigamis-jujutsu";

type FichaProps = { campanhaId: string; personagemId: string };

function FormularioShikigami({ campanhaId, personagemId, shikigami }: FichaProps & { shikigami?: Shikigami }) {
  const alvo = shikigami ? { id: shikigami.id, revisao: shikigami.revisao } : null;
  const [estado, salvar, salvando] = useActionState(
    salvarShikigami.bind(null, campanhaId, personagemId, alvo),
    {},
  );
  const [confirmando, confirmar] = useState(false);

  return (
    <form action={salvar} className="mt-3 space-y-3" aria-busy={salvando}>
      <div className="vtt-ficha-campos">
        {camposShikigami.map(({ id, nome, limite }) => (
          <label key={id} className={limite > 80 ? "vtt-ficha-campo-largo" : undefined}>
            {nome}
            {limite > 80 ? (
              <textarea name={id} rows={id === "habilidades" ? 4 : 2}
                maxLength={limite} defaultValue={shikigami?.[id]} />
            ) : (
              <input name={id} required={id === "nome"} maxLength={limite}
                defaultValue={shikigami?.[id]} placeholder={id === "pv" ? "Ex.: 12 / 15" : undefined} />
            )}
          </label>
        ))}
      </div>

      {confirmando ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="basis-full text-sm">Remover {shikigami?.nome} da ficha?</p>
          <button type="submit" name="operacao" value="remover" formNoValidate disabled={salvando}
            className="vtt-ficha-acao-secundaria text-rose-300">
            Confirmar remoção
          </button>
          <button type="button" onClick={() => confirmar(false)} disabled={salvando}
            className="vtt-ficha-acao-secundaria">
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button disabled={salvando} className="vtt-inicio-botao">
            {shikigami ? "Salvar alterações" : "Adicionar shikigami"}
          </button>
          {shikigami && (
            <button type="button" disabled={salvando} onClick={() => confirmar(true)}
              className="vtt-ficha-acao-secundaria">
              Remover
            </button>
          )}
        </div>
      )}
      {estado.erro && <p role="alert" className="text-sm text-amber-300">{estado.erro}</p>}
      {estado.salvo && <p role="status" className="text-sm">{estado.salvo}</p>}
    </form>
  );
}

export default function PainelShikigamis({
  campanhaId, personagemId, shikigamis, talento,
}: FichaProps & { shikigamis: Shikigami[]; talento: string }) {
  return (
    <section className="vtt-ficha-painel space-y-3" aria-labelledby="titulo-shikigamis">
      <div>
        <h2 id="titulo-shikigamis" className="text-xl font-bold">Shikigamis</h2>
        <p className="text-sm">{talento}</p>
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer underline">Invocar e comandar</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Invocar custa 1 Ação mais PEA igual ao nível do Shikigami. O limite ativo é metade do nível do feiticeiro, arredondada pra cima. Menor ocupa 1 espaço e Maior ocupa 2.</li>
            <li>No seu turno, gaste 1 Ação para comandar 1 ação de um Shikigami. Ações ou PEA adicionais de uma habilidade saem do feiticeiro. Talentos que exigem Reação usam a sua.</li>
            <li>Sem comando, o Shikigami fica no lugar e se defende. Conte os ataques dele junto dos seus para a penalidade de ataques múltiplos do turno.</li>
          </ul>
        </details>
      </div>

      {shikigamis.length === 0 && <p className="text-sm">Nenhum shikigami registrado.</p>}
      {shikigamis.map((shikigami) => (
        <details key={shikigami.id} className="vtt-ficha-item vtt-ficha-ferramenta">
          <summary>{shikigami.nome}{shikigami.pv && <small className="ml-2">{shikigami.pv} PV</small>}</summary>
          <FormularioShikigami key={shikigami.revisao} campanhaId={campanhaId}
            personagemId={personagemId} shikigami={shikigami} />
        </details>
      ))}

      <details className="vtt-ficha-item vtt-ficha-ferramenta" open={shikigamis.length === 0}>
        <summary>Novo shikigami</summary>
        <FormularioShikigami campanhaId={campanhaId} personagemId={personagemId} />
      </details>
    </section>
  );
}
