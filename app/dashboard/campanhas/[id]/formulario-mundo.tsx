"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { salvarPaginaMundo } from "./mundo-actions";

type Props = { campanhaId: string; pagina?: { id: string; titulo: string; conteudo: string; versao: number } };

export default function FormularioMundo({ campanhaId, pagina }: Props) {
  const [titulo, alterarTitulo] = useState(pagina?.titulo ?? "");
  const [conteudo, alterarConteudo] = useState(pagina?.conteudo ?? "");
  const [erro, salvar, salvando] = useActionState(
    salvarPaginaMundo.bind(null, campanhaId, pagina?.id, pagina?.versao ?? 0), "",
  );
  const cancelar = `/dashboard/campanhas/${campanhaId}?aba=mundo${pagina ? `&pagina=${pagina.id}` : ""}`;
  return (
    <form action={salvar} className="vtt-mundo-form" aria-busy={salvando}>
      <h2>{pagina ? "Editar página" : "Nova página"}</h2>
      <p>O conteúdo salvo fica visível para todos na campanha.</p>
      <label>Título<input name="titulo" maxLength={100} required value={titulo} onChange={evento => alterarTitulo(evento.target.value)} /></label>
      <label>Conteúdo<textarea name="conteudo" rows={12} maxLength={40_000} value={conteudo} onChange={evento => alterarConteudo(evento.target.value)} /></label>
      {erro && <p role="alert">{erro}</p>}
      <div className="vtt-campanha-acoes">
        <button className="vtt-campanha-primario" type="submit" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar página"}
        </button>
        <Link href={cancelar} className="vtt-campanha-acao">Cancelar</Link>
      </div>
    </form>
  );
}
