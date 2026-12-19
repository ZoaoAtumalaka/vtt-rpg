"use client";

import { useActionState } from "react";
import { editarDetalhesPersonagem } from "../criacao/actions";
import PainelRecolhivel from "../../../_compartilhado/painel-recolhivel";
import { camposDetalhes, type DetalhesPersonagem } from "../criacao/detalhes-personagem";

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
    <form action={salvar} className="vtt-ficha-formulario-detalhes" aria-busy={salvando}>
      <input type="hidden" name="versaoFichaFeiticeiro" value={versao} />

      {camposDetalhes.map(({ id, nome }) => (
        <PainelRecolhivel key={id} titulo={nome} className="vtt-ficha-detalhe-bloco">
          <label className="sr-only" htmlFor={`detalhe-${id}`}>{nome} (opcional)</label>
          {id === "aliados" && (
            <details id="regras-aliados" className="text-sm">
              <summary className="cursor-pointer underline">Como funcionam os Aliados</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Registre nome, Apoio, Habilidade e Complicação de cada aliado. Ele atua através do feiticeiro que acompanha e usa o custo descrito na Habilidade.</li>
                <li>Na primeira exposição à Complicação em cada cena, role 1d6. Com 1 ou 2, o aliado fica Incapacitado até o fim da cena e perde Apoio e Habilidade nesse período.</li>
              </ul>
            </details>
          )}
          <textarea
            id={`detalhe-${id}`}
            name={`detalhe-${id}`}
            placeholder={id === "aliados" ? "Nome, Apoio, Habilidade e Complicação" : undefined}
            defaultValue={detalhes[id]}
            rows={6}
            className="vtt-ficha-detalhe-campo"
          />
        </PainelRecolhivel>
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
