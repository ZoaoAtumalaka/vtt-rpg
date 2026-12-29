"use client";
import Image from "next/image";
import { useEffect, useId, useState } from "react";
import CampoImagem from "@/app/_compartilhado/recorte-imagem";
import styles from "./yacidia.module.css";

export default function CampoRetrato({ obrigatorio = false, onChange }: { obrigatorio?: boolean; onChange?: (selecionado: boolean) => void }) {
  const id = useId();
  const [previa, setPrevia] = useState("");
  useEffect(() => () => {
    if (previa) URL.revokeObjectURL(previa);
  }, [previa]);
  return <div className={styles.campoRetrato}>
    <div className={styles.previaRetrato}>{previa ? <Image width={192} height={192} unoptimized src={previa} alt="Prévia do retrato" /> : <span aria-hidden="true">＋</span>}</div>
    <div className={styles.dadosRetrato}>
      <label htmlFor={id}>Retrato do personagem</label>
      <CampoImagem id={id} name="retrato" required={obrigatorio} onFile={file => { setPrevia(URL.createObjectURL(file)); onChange?.(true); }} />
      <small>JPG, PNG ou WebP · até 12 MB. Escolha o enquadramento.</small>
    </div>
  </div>;
}
