"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { ajustarResiliencia } from "./resiliencia-actions";
import { aplicarResiliencia, maximoDeResiliencia } from "./resiliencia-jujutsu";

type Props = {
  campanhaId: string;
  personagemId: string;
  valor: number;
};

export default function BarraResiliencia({ campanhaId, personagemId, valor }: Props) {
  const router = useRouter();
  const fila = useRef<number[]>([]);
  const [erro, setErro] = useState("");
  const [previa, mostrar] = useState<{ origem: number; atual: number; salvando: boolean } | null>(null);
  if (previa && !previa.salvando && previa.origem !== valor) mostrar(null);
  const visivel = previa?.atual ?? valor;

  async function ajustar(passo: number) {
    fila.current.push(passo);
    mostrar({ origem: valor, atual: aplicarResiliencia(visivel, [passo]), salvando: true });
    if (fila.current.length > 1) return;
    setErro("");
    try {
      while (fila.current.length) {
        const lote = fila.current.slice(0, 50);
        const salvo = await ajustarResiliencia(campanhaId, personagemId, lote);
        if (typeof salvo === "string") {
          setErro(salvo);
          break;
        }
        fila.current.splice(0, lote.length);
        mostrar({ origem: valor, atual: aplicarResiliencia(salvo, fila.current), salvando: fila.current.length > 0 });
      }
    } catch {
      setErro("Não foi possível confirmar a Resiliência. Confira o valor antes de repetir.");
    } finally {
      if (fila.current.length) {
        fila.current = [];
        mostrar(null);
        router.refresh();
      }
    }
  }

  return (
    <section data-recurso="resiliencia" className="vtt-ficha-recurso" aria-busy={previa?.salvando}>
      <h3 className="vtt-ficha-recurso-titulo">
        <strong>Resiliência</strong>
      </h3>
      <div className="vtt-ficha-recurso-barra">
        <div className="vtt-ficha-recurso-controles">
          <button type="button" onClick={() => void ajustar(-1)} className="vtt-ficha-recurso-botao"
            aria-label="Gastar 1 espaço de Resiliência" disabled={visivel === 0}>
            −
          </button>
          <span className="vtt-ficha-resiliencia-espacos" role="img"
            aria-label={`${visivel} de ${maximoDeResiliencia} espaços preenchidos`}>
            {Array.from({ length: maximoDeResiliencia }, (_, indice) => (
              <span key={indice} data-cheio={indice < visivel} />
            ))}
          </span>
          <button type="button" onClick={() => void ajustar(1)} className="vtt-ficha-recurso-botao"
            aria-label="Preencher 1 espaço de Resiliência" disabled={visivel === maximoDeResiliencia}>
            +
          </button>
        </div>
      </div>
      <p className="vtt-ficha-resiliencia-regra">
        Ganha 1 ao falhar em um teste. Gaste 1: +4 no teste · 3: +8 em uma perícia até o fim da cena.
      </p>
      {erro && <p role="alert" className="text-xs text-amber-300">{erro}</p>}
    </section>
  );
}
