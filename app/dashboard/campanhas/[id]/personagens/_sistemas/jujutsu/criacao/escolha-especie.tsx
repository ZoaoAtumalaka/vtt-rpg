"use client";

import { useState } from "react";

const especiesJujutsu = [
  { id: "humano", nome: "Humano", talento: "Talento X (provisório)" },
  { id: "maldicao", nome: "Maldição", talento: "Talento Z (provisório)" },
];

export default function EscolhaEspecie() {
  const [especieId, setEspecieId] = useState("");
  const especie = especiesJujutsu.find((opcao) => opcao.id === especieId);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="especie">Espécie</label>

      <select
        id="especie"
        value={especieId}
        onChange={(evento) => setEspecieId(evento.target.value)}
        className="rounded-md bg-white p-2 text-black"
      >
        <option value="">Escolha uma espécie</option>
        {especiesJujutsu.map((opcao) => (
          <option key={opcao.id} value={opcao.id}>
            {opcao.nome}
          </option>
        ))}
      </select>

      {especie && <p>Talento concedido: {especie.talento}</p>}
    </div>
  );
}