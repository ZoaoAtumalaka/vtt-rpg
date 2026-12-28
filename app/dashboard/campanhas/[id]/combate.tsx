"use client";

import { useState, type ReactNode } from "react";

// As duas sub-abas ficam montadas: a troca é instantânea, sem nova consulta.
export default function Combate({ npcs, iniciativa }: { npcs: ReactNode; iniciativa: ReactNode }) {
  const [aba, definirAba] = useState<"iniciativa" | "npcs">("iniciativa");
  return <div>
    <div className="vtt-combate-abas" role="group" aria-label="Combate">
      <button type="button" aria-pressed={aba === "iniciativa"} onClick={() => definirAba("iniciativa")}>Iniciativa</button>
      <button type="button" aria-pressed={aba === "npcs"} onClick={() => definirAba("npcs")}>NPCs e aliados</button>
    </div>
    <div hidden={aba !== "iniciativa"}>{iniciativa}</div>
    <div hidden={aba !== "npcs"}>{npcs}</div>
  </div>;
}
