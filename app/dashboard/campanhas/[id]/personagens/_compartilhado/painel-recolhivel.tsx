import type { ReactNode } from "react";

type Props = {
  titulo: string;
  className?: string;
  children: ReactNode;
};

export default function PainelRecolhivel({ titulo, className, children }: Props) {
  return (
    <details className={`vtt-ficha-painel vtt-ficha-recolhivel${className ? ` ${className}` : ""}`}>
      <summary className="vtt-ficha-recolhivel-resumo">
        <span>{titulo}</span>
        <span aria-hidden="true" className="vtt-ficha-recolhivel-abrir">Abrir</span>
        <span aria-hidden="true" className="vtt-ficha-recolhivel-recolher">Recolher</span>
      </summary>
      <div className="vtt-ficha-recolhivel-conteudo">{children}</div>
    </details>
  );
}
