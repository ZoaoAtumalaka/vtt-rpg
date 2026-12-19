import { camposDetalhes } from "./dados";
import styles from "./yacidia.module.css";

export default function CamposDetalhes({ ficha = {} }: { ficha?: Record<string, string> }) {
  return (
    <fieldset className={styles.campos}>
      <legend>Detalhes do personagem</legend>
      {camposDetalhes.map(campo => (
        <label key={campo}>
          {campo}
          <textarea name={campo} rows={campo === "História" ? 5 : 3} defaultValue={ficha[campo]}
            maxLength={4000} required={campo === "História"} />
        </label>
      ))}
      <label>
        Retrato do personagem
        <input name="retrato" type="file" accept="image/jpeg,image/png,image/webp" />
        <small>JPG, PNG ou WebP. O retrato é recortado em quadrado.</small>
      </label>
    </fieldset>
  );
}
