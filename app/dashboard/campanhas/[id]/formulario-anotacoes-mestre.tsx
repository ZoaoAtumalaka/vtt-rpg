"use client";

import { useActionState, useState } from "react";
import { salvarAnotacoesMestre } from "./anotacoes-mestre-actions";

export default function FormularioAnotacoesMestre({ campanhaId, texto, versao }: {
  campanhaId: string; texto: string; versao: number;
}) {
  const [anotacoes, alterarAnotacoes] = useState(texto);
  const [estado, salvar, salvando] = useActionState(
    salvarAnotacoesMestre.bind(null, campanhaId), { versao, sucesso: false, mensagem: "" },
  );

  return (
    <form className="vtt-mundo-form" action={salvar} aria-busy={salvando}>
      <textarea name="anotacoes" aria-label="Anotações rápidas" aria-describedby="anotacoes-mestre-privacidade"
        rows={7} maxLength={20_000} value={anotacoes} readOnly={salvando}
        onChange={evento => alterarAnotacoes(evento.target.value)} placeholder="Ideias, lembretes e pistas para a sessão…" />
      <div className="vtt-campanha-acoes">
        <button type="submit" className="vtt-campanha-primario" disabled={salvando || anotacoes === texto}>
          {salvando ? "Salvando…" : "Salvar anotações"}
        </button>
        {estado.mensagem && (
          <p className="vtt-campanha-status" role={estado.sucesso ? "status" : "alert"}>{estado.mensagem}</p>
        )}
      </div>
    </form>
  );
}
