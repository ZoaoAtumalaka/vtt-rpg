"use client";

import { useActionState, useState } from "react";
import { criarCampanha } from "./actions";
import { sistemasCampanha } from "./sistemas-campanha";

export default function FormularioCampanha() {
  const [mensagem, enviar, criando] = useActionState(criarCampanha, "");
  const [sistemaId, setSistemaId] = useState<string>(sistemasCampanha[0].id);
  const sistema = sistemasCampanha.find(({ id }) => id === sistemaId);

  return (
    <form action={enviar} className="vtt-auth-formulario">
      <div className="grid gap-2">
        <label htmlFor="nome">Nome da campanha</label>
        <input id="nome" name="nome" type="text" required className="vtt-auth-campo" />
      </div>

      <div className="grid gap-2">
        <label htmlFor="sistema">Sistema</label>
        <select
          id="sistema"
          name="sistema"
          value={sistemaId}
          onChange={(evento) => setSistemaId(evento.target.value)}
          aria-describedby="sistema-campanha-status"
          className="vtt-auth-campo"
          required
        >
          {sistemasCampanha.map(({ id, nome, disponivel }) => (
            <option key={id} value={id}>
              {nome}{disponivel ? "" : " — Em desenvolvimento"}
            </option>
          ))}
        </select>
        <p id="sistema-campanha-status" role="status" className="text-sm text-[#ffe0a1] empty:hidden">
          {sistema && !sistema.disponivel
            ? `${sistema.nome} ainda está em desenvolvimento. Selecione um sistema disponível para criar a campanha.`
            : ""}
        </p>
      </div>

      <div className="grid gap-2">
        <label htmlFor="sinopse">Sinopse</label>
        <textarea
          id="sinopse"
          name="sinopse"
          rows={4}
          className="vtt-auth-campo resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={criando || !sistema?.disponivel}
        className="vtt-auth-botao"
      >
        {criando ? "Criando campanha…" : "Criar campanha"}
      </button>
      {mensagem && <p role="alert" className="text-sm text-rose-200">{mensagem}</p>}
    </form>
  );
}
