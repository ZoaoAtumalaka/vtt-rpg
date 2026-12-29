import type { ReactNode } from "react";
import type { categoriasInventario } from "./tipos-de-dados";

type Categoria = (typeof categoriasInventario)[number];

export const simbolosItens = {
  Armadura: <><path d="M12 2 21 6v6c0 5-4 8-9 11-5-3-9-6-9-11V6Z"/><path d="m12 5 0 14M6 10h12"/></>,
  Arma: <><path d="M22 2 20 9 11 18 6 13 15 4Z" fill="currentColor" fillOpacity=".32"/><path d="m22 2-13.5 13.5M4 12l8 8" strokeWidth="2"/><path d="m7 16-4 4 1 1 4-4" fill="currentColor"/><circle cx="3" cy="21" r="1.5" fill="currentColor"/></>,
  Consumível: <><path d="M9 2h6M10 2v7L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V2M7 15h10"/><circle cx="11" cy="18" r="1"/></>,
  Escudo: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3.5" fill="currentColor" fillOpacity=".3"/><path d="M12 2v6m0 8v6M2 12h6m8 0h6"/></>,
  Equipamento: <><path d="M8 5V3h8v2M4 5h16l1 14-3 2H6l-3-2Z"/><path d="m4 8 6 4h4l6-4M10 11h4v5h-4z"/></>,
  Munição: <><path d="M4 21V9l3-6 3 6v12Zm10 0V7l3-5 3 5v14ZM4 10h6m4-2h6M3 18h8m2 0h8"/></>,
  Artefato: <><path d="m12 2 8 7-8 13L4 9Z" fill="currentColor" fillOpacity=".2"/><path d="m12 2 3 7-3 13L9 9Zm-8 7h16"/></>,
  Outro: <><path d="M3 4h10l9 9-9 9-10-10Z"/><circle cx="8" cy="9" r="1.6"/></>,
} satisfies Record<Categoria, ReactNode>;

export default function SimboloItem({ categoria }: { categoria: string }) {
  const tipo = Object.hasOwn(simbolosItens, categoria) ? categoria as Categoria : "Outro";
  return <svg role="img" aria-label={categoria} width="19" height="19" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
    style={{ display:"inline-block", verticalAlign:"-0.3em", marginInlineEnd:".45em", flexShrink:0, color:"var(--icone-item, currentColor)" }}>
    <title>{categoria}</title>
    {simbolosItens[tipo]}
  </svg>;
}
