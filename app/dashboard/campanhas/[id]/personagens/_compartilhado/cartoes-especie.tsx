"use client";

import Image from "next/image";
import { useId, useState } from "react";
import styles from "./cartoes-especie.module.css";

type Opcao = { id: string; valor: string; nome: string; desabilitada?: boolean };

// Adicione aqui os IDs com uma imagem em public/imgs/especies/<sistema>/<id>.webp.
const imagensDisponiveis: Record<"jujutsu" | "yacidia", readonly string[]> = {
  jujutsu: [],
  yacidia: [],
};

// Adicione os IDs de classes com imagem em public/imgs/classes/yacidia/<id>.webp.
const imagensClassesDisponiveis: readonly string[] = [];

function ArteEspecie({ caminho, posicao }: { caminho?: string; posicao: number }) {
  const [falhou, definirFalha] = useState(false);
  return (
    <span className={styles.arte} data-posicao={posicao % 5} aria-hidden="true">
      {!caminho || falhou ? <span className={styles.simbolo}>✦</span> : (
        <Image src={caminho} alt="" fill sizes="12rem" unoptimized onError={() => definirFalha(true)} />
      )}
    </span>
  );
}

export default function CartoesEspecie({
  sistema, titulo, opcoes, valor, aoEscolher, categoria = "especies",
}: { sistema: "jujutsu" | "yacidia"; titulo: string; categoria?: "especies" | "classes"; opcoes: readonly Opcao[]; valor: string; aoEscolher: (valor: string) => void }) {
  const grupo = useId();
  return (
    <fieldset className={styles.grupo}>
      <legend>{titulo}</legend>
      <div className={styles.grade}>
        {opcoes.map((opcao, posicao) => (
          <label className={styles.cartao} key={opcao.id}>
            <input type="radio" name={grupo} value={opcao.valor} checked={valor === opcao.valor}
              disabled={opcao.desabilitada} onChange={() => aoEscolher(opcao.valor)} />
            <ArteEspecie caminho={(categoria === "classes" ? imagensClassesDisponiveis : imagensDisponiveis[sistema]).includes(opcao.id)
              ? `/imgs/${categoria}/${sistema}/${opcao.id}.webp`
              : undefined} posicao={posicao} />
            <span className={styles.nome}>{opcao.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
