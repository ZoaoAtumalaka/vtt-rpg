"use client";

import { useActionState } from "react";
import { editarDetalhesPersonagem } from "../novo/actions";
import { camposDetalhes, type DetalhesPersonagem } from "../novo/detalhes-personagem";

type Props = {
  campanhaId: string;
  personagemId: string;
  versao: number;
  detalhes: DetalhesPersonagem;
};

export default function FormularioDetalhes({
  campanhaId,
  personagemId,
  versao,
  detalhes,
}: Props) {
  const [erro, salvar, salvando] = useActionState(
    editarDetalhesPersonagem.bind(null, campanhaId, personagemId),
    "",
  );

  return (
    <form action={salvar} className="mt-6 grid gap-4">
      <input type="hidden" name="versaoFichaFeiticeiro" value={versao} />

      {camposDetalhes.map(({ id, nome }) => (
        <div key={id} className="grid gap-1">
          <label htmlFor={`detalhe-${id}`}>{nome} (opcional)</label>
          <textarea
            id={`detalhe-${id}`}
            name={`detalhe-${id}`}
            defaultValue={detalhes[id]}
            rows={6}
            className="rounded-md bg-white p-2 text-black"
          />
        </div>
      ))}

      {erro && <p role="alert">{erro}</p>}

      <button
        type="submit"
        disabled={salvando}
        className="justify-self-start rounded-md bg-white px-4 py-2 text-black disabled:opacity-50"
      >
        {salvando ? "Salvando..." : "Salvar detalhes"}
      </button>
    </form>
  );
}