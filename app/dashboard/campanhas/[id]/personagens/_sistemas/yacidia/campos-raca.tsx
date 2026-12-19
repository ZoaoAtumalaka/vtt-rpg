import { pericias } from "./dados";
import { camposPorRaca, opcoesRaciais, prefixoRacial } from "./tracos-raciais";
import styles from "./yacidia.module.css";

export default function CamposRaca({ raca, ficha = {}, criacao = false }: {
  raca: string; ficha?: Record<string, string>; criacao?: boolean;
}) {
  const campos = camposPorRaca[raca];
  if (!campos) return null;
  return (
    <fieldset className={styles.campos}>
      <legend>Traços de {raca}</legend>
      {raca === "Karáwara" && <p>Combine os traços e os dados de Vida com o mestre, de acordo com o animal escolhido. Insetos, aracnídeos e dragões ficam fora dessa raça.</p>}
      {raca === "Construto" && <p>Defina seu coração. Enquanto ele existir, outra pessoa pode reconstruir seu corpo.</p>}
      <div className={styles.grade}>
        {campos.map(campo => {
          const chave = prefixoRacial + campo.nome;
          const opcoes = opcoesRaciais(campo, pericias.map(([nome]) => nome));
          const valor = ficha.Raça === raca ? ficha[chave] : undefined;
          const required = criacao && !campo.opcional;
          return (
            <label key={chave}>
              {campo.nome}{campo.opcional ? " (opcional)" : ""}
              {opcoes ? (
                <select name={chave} defaultValue={valor ?? ""} required={required}>
                  <option value="">Selecione</option>
                  {opcoes.map(opcao => <option key={opcao}>{opcao}</option>)}
                </select>
              ) : campo.longo ? (
                <textarea name={chave} rows={3} maxLength={1500} defaultValue={valor} required={required} />
              ) : (
                <input name={chave} maxLength={100} defaultValue={valor} required={required} />
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
