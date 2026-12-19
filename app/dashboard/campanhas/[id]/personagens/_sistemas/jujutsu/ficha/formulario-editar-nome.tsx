"use client";

import { useActionState, useState } from "react";
import { editarNomePersonagem } from "./actions";

type Props = {
  campanhaId: string;
  personagemId: string;
  nomeAtual: string;
};

export default function FormularioEditarNome({
  campanhaId,
  personagemId,
  nomeAtual,
}: Props) {
  const [nome, setNome] = useState(nomeAtual);
  const [mensagem, enviarFormulario, enviando] = useActionState(
    editarNomePersonagem.bind(null, campanhaId, personagemId),
    "",
  );

  return (
    <form action={enviarFormulario} className="mt-6 flex flex-col gap-2">
      <label htmlFor="nome-personagem">Nome do personagem</label>
      <input
        id="nome-personagem"
        name="nome"
        value={nome}
        onChange={(evento) => setNome(evento.target.value)}
        required
        className="rounded-md bg-white p-2 text-black"
      />

      <button
        type="submit"
        disabled={enviando}
        className="self-start rounded-md bg-white px-4 py-2 text-black"
      >
        {enviando ? "Salvando..." : "Salvar nome"}
      </button>

      <p role="status">{mensagem}</p>
    </form>
  );
}