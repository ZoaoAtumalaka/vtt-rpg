"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import CamposAntecedente from "./campos-antecedente";
import CamposRaca from "./campos-raca";
import CamposTecnica from "./campos-tecnica";
import CamposFuncao from "./campos-funcao";
import { MaestriaEditavel } from "./pericia";
import {
  atributos, bonusFormatado, camposCombate, camposRecursos, classes,
  modificador, pericias, racas, recursosComLimite,
} from "./dados";
import { usaFatores } from "./status";
import styles from "./yacidia.module.css";

type Props = {
  campanhaId: string;
  personagemId: string;
  nome?: string;
  ficha?: Record<string, string>;
  versao?: string;
  abaTecnica?: boolean;
  abaRetorno?: "tecnica" | "habilidades" | "progressao";
};

export default function FormularioYacidia({
  campanhaId, personagemId, nome, ficha = {}, versao = "", abaTecnica = false, abaRetorno,
}: Props) {
  const id = useId();
  const [erro, salvar, pendente] = useActionState(
    salvarFichaYacidia.bind(null, campanhaId, personagemId), null,
  );
  const [valores, definirValores] = useState<Record<string, string>>(ficha);
  const [raca, definirRaca] = useState(ficha["Raça"] ?? "");
  const [funcao, definirFuncao] = useState(ficha["Função"] ?? "");
  const [tipo, definirTipo] = useState(ficha["Tipo de técnica"] ?? "");
  const fatores = usaFatores({ Raça: raca, "Tipo de técnica": tipo });
  const elfoNegro = raca === "Elfo negro";

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = new FormData(evento.currentTarget);
    startTransition(() => salvar(formulario));
  }

  function seletor(campo: string, opcoes: readonly string[], opcaoVazia: string) {
    return (
      <label>
        {campo}
        <select name={campo} defaultValue={ficha[campo] ?? ""}>
          <option value="">{opcaoVazia}</option>
          {opcoes.map(opcao => <option key={opcao}>{opcao}</option>)}
        </select>
      </label>
    );
  }

  return (
    <form action={salvar} onSubmit={enviar} aria-describedby={erro ? id : undefined}>
      <input type="hidden" name="versao" value={versao} />
      {abaRetorno && <input type="hidden" name="abaRetorno" value={abaRetorno} />}
      {abaTecnica && <CamposTecnica ficha={ficha} elfoNegro={elfoNegro} aoAlterarTipo={definirTipo} />}
      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Identidade</legend>
        <div className={styles.grade}>
          <label>Nome<input name="Nome" defaultValue={nome} maxLength={80} required /></label>
          <label>
            Raça
            <select name="Raça" required value={raca} onChange={evento => definirRaca(evento.target.value)}>
              <option value="">Escolha a raça</option>
              {racas.map(opcao => <option key={opcao}>{opcao}</option>)}
            </select>
          </label>
          {seletor("Classe", classes, "Sem classe")}
          <label>Nível<input type="number" name="Nível" min={1} max={10} defaultValue={ficha["Nível"] ?? 1} readOnly required /></label>
        </div>
        <strong>Função do personagem</strong>
        <CamposFuncao valor={funcao} aoEscolher={definirFuncao}/>
      </fieldset>

      <CamposRaca key={raca} raca={raca} ficha={ficha} />

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Atributos</legend>
        <p>Registre os valores base já ajustados com os bônus da ficha. Limites raciais e de classe validados ao salvar.</p>
        <div className={styles.gradeNumeros}>
          {atributos.map(atributo => {
            const valor = valores[atributo] ?? "";
            return (
              <label key={atributo}>
                {atributo}
                <input type="number" name={atributo} min={1} max={40} required value={valor}
                  onChange={evento => definirValores({ ...valores, [atributo]: evento.target.value })} />
                {valor && <small>Modificador {bonusFormatado(modificador(Number(valor)))}</small>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset id="recursos" className={styles.campos} disabled={pendente}>
        <legend>Recursos e combate</legend>
        <p>Dano e movimento são ajustáveis. Armadura e resistência abaixo são valores base, sem os bônus dos itens equipados.</p>
        <div className={styles.gradeNumeros}>
          {camposRecursos.filter(campo => fatores || !campo.startsWith("Fator")).map(campo => (
            <label key={campo}>
              {campo}
              {campo === "Brasa máxima" ? (
                <input type="number" name={campo} min={0} max={999999} readOnly={elfoNegro}
                  value={elfoNegro ? "0" : valores[campo] ?? ""}
                  onChange={evento => definirValores({ ...valores, [campo]: evento.target.value })} />
              ) : (
                <input type="number" name={campo} min={campo === "Vida máxima" ? 1 : 0} max={999999}
                  defaultValue={ficha[campo] ?? (campo.startsWith("Fator") ? "0" : "")} />
              )}
            </label>
          ))}
          {recursosComLimite.map(({ nome, atual }) => (
            <label key={atual}>
              {atual}
              {nome === "Brasa" && elfoNegro ? (
                <input type="number" name={atual} value="0" readOnly />
              ) : (
                <input type="number" name={atual} min={0} max={999999} placeholder="Valor máximo"
                  defaultValue={ficha[atual] ?? ""} />
              )}
            </label>
          ))}
          {camposCombate.map(campo => (
            <label key={campo}>
              {campo}
              <input type="number" name={campo} min={campo.startsWith("Dano") ? -999999 : 0}
                max={999999} defaultValue={ficha[campo]} />
              {ficha["Bônus pendente · "+campo] && <small>Bônus de nível a incorporar: +{ficha["Bônus pendente · "+campo]}</small>}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Maestria em perícias</legend>
        <p>Use 1d4 para o primeiro nível de maestria. Cada fonte adicional sobe um passo, até 1d12.</p>
        <div className={styles.listaPericias}>
          {pericias.map(([pericia]) => <MaestriaEditavel key={pericia} nome={pericia} inicial={Number(ficha[pericia] || 0)}/>)}
        </div>
      </fieldset>

      <CamposAntecedente ficha={ficha} />
      {ficha["Itens estruturados"]===undefined && <label id="inventario">
        Inventário
        <textarea name="Inventário" rows={5} maxLength={4000} defaultValue={ficha["Inventário"]}
          placeholder={"Corda × 1\nChá de louro × 5"} />
        <small>Coloque um item por linha, com a quantidade ao lado do nome.</small>
      </label>}
      {ficha["Itens estruturados"]!==undefined && <input type="hidden" name="Inventário" value={ficha.Inventário||""}/>}
      {!abaTecnica && <CamposTecnica ficha={ficha} elfoNegro={elfoNegro} aoAlterarTipo={definirTipo} />}

      {erro && <p id={id} role="alert" className={styles.erro}>{erro}</p>}
      <button type="submit" disabled={pendente}>
        {pendente ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}
