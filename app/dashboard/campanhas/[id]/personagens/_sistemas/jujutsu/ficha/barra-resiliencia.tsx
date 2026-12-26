"use client";

import { useActionState } from "react";

import { ajustarResiliencia } from "./resiliencia-actions";
import { maximoDeResiliencia } from "./resiliencia-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  valor: number;
};

export default function BarraResiliencia({ campanhaId, personagemId, valor }: Props) {
  const [erro, ajustar, salvando] = useActionState(
    ajustarResiliencia.bind(null, campanhaId, personagemId),
    "",
  );

  return (
    <form action={ajustar} data-recurso="resiliencia" className="vtt-ficha-recurso" aria-busy={salvando}>
      <h3 className="vtt-ficha-recurso-titulo">
        <strong>Resiliência</strong>
      </h3>
      <div className="vtt-ficha-recurso-barra">
        <div className="vtt-ficha-recurso-controles">
          <button name="ajuste" value="-1" className="vtt-ficha-recurso-botao"
            aria-label="Gastar 1 espaço de Resiliência" disabled={salvando || valor === 0}>
            −
          </button>
          <span className="vtt-ficha-resiliencia-espacos" role="img"
            aria-label={`${valor} de ${maximoDeResiliencia} espaços preenchidos`}>
            {Array.from({ length: maximoDeResiliencia }, (_, indice) => (
              <span key={indice} data-cheio={indice < valor} />
            ))}
          </span>
          <button name="ajuste" value="1" className="vtt-ficha-recurso-botao"
            aria-label="Preencher 1 espaço de Resiliência" disabled={salvando || valor === maximoDeResiliencia}>
            +
          </button>
        </div>
      </div>
      <p className="vtt-ficha-resiliencia-regra">
        Ganha 1 ao falhar em um teste. Gaste 1: +4 no teste · 3: +8 em uma perícia até o fim da cena.
      </p>
      {erro && <p role="alert" className="text-xs text-amber-300">{erro}</p>}
    </form>
  );
}
