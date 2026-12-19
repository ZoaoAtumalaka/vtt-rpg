import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { personagemEstaMorto } from "../../../lib/estado-personagem";
import { lerIdRetrato, urlRetrato } from "../../../lib/retrato-personagem";
import styles from "./cartao-personagem.module.css";

export default function CartaoPersonagem({
  campanhaId, personagem, subtitulo, especie, estilo, nivel, encerrada, titulo = "h3", children,
}: {
  campanhaId: string;
  personagem: { id: string; nome: string; dados: unknown };
  subtitulo?: string;
  especie?: string;
  estilo?: string;
  nivel?: number;
  encerrada?: boolean;
  titulo?: "h2" | "h3" | "h4";
  children?: ReactNode;
}) {
  const { id, nome, dados } = personagem;
  const retrato = lerIdRetrato(dados);
  const detalhes = [especie, estilo].filter(Boolean).join(" · ");
  const Titulo = titulo;

  return (
    <Link href={`/dashboard/campanhas/${campanhaId}/personagens/${id}`} className={styles.cartao}>
      <div className={styles.retrato}>
        {retrato
          ? <Image src={urlRetrato(campanhaId, id, retrato)} alt="" fill unoptimized />
          : <span aria-hidden="true">{Array.from(nome.trim())[0] || "?"}</span>}
      </div>
      <div className={styles.info}>
        <Titulo title={nome}>{nome}</Titulo>
        {detalhes && <p className={styles.detalhes} title={detalhes}>{detalhes}</p>}
        {subtitulo && <p className={styles.subtitulo} title={subtitulo}>{subtitulo}</p>}
        {nivel !== undefined && <p className={styles.nivel}>Nível {nivel}</p>}
        {encerrada && <p className={styles.estado}>Campanha encerrada</p>}
        {personagemEstaMorto(dados) && <p className={styles.estado}>Morto</p>}
      </div>
      {children}
    </Link>
  );
}
