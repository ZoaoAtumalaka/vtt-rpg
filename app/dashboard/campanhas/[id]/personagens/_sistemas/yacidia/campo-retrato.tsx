"use client";
import { useEffect, useId, useState } from "react";
import styles from "./yacidia.module.css";

export default function CampoRetrato({ obrigatorio = false, onChange }: { obrigatorio?: boolean; onChange?: (selecionado: boolean) => void }) {
  const id = useId();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState("");
  useEffect(() => {
    if (!arquivo) { setPrevia(""); return; }
    const url = URL.createObjectURL(arquivo);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [arquivo]);
  return <div className={styles.campoRetrato}>
    <div className={styles.previaRetrato}>{previa ? <img src={previa} alt="Prévia do retrato" /> : <span aria-hidden="true">＋</span>}</div>
    <div className={styles.dadosRetrato}>
      <label htmlFor={id}>Retrato do personagem</label>
      <input id={id} name="retrato" type="file" accept="image/jpeg,image/png,image/webp" required={obrigatorio}
        onChange={e => { const file = e.target.files?.[0] ?? null; setArquivo(file); onChange?.(!!file); }} />
      <small>JPG, PNG ou WebP · até 12 MB. Recorte quadrado automático.</small>
    </div>
  </div>;
}
