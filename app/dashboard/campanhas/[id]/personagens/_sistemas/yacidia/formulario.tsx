"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import {
  atributos, bonusFormatado, camposCombate, camposNarrativos, camposRecursos, classes,
  dadosMaestria, funcoes, modificador, pericias, racas, recursosComLimite,
} from "./dados";
import styles from "./yacidia.module.css";

type Props = {
  campanhaId: string;
  personagemId?: string;
  nome?: string;
  ficha?: Record<string, string>;
  versao?: string;
};

export default function FormularioYacidia({
  campanhaId, personagemId, nome, ficha = {}, versao = "",
}: Props) {
  const id = useId();
  const [erro, salvar, pendente] = useActionState(
    salvarFichaYacidia.bind(null, campanhaId, personagemId ?? null), null,
  );
  const [valores, definirValores] = useState<Record<string, string>>(ficha);
  const [raca, definirRaca] = useState(ficha["Raça"] ?? "");
  const elfoNegro = raca === "Elfo negro";

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = new FormData(evento.currentTarget);
    startTransition(() => salvar(formulario));
  }

  function rolarAtributos() {
    const rolados = atributos.map(atributo => {
      const dados = Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6));
      const soma = dados.reduce((total, dado) => total + dado, 0) - Math.min(...dados);
      return [atributo, String(soma)];
    });
    definirValores(anteriores => ({ ...anteriores, ...Object.fromEntries(rolados) }));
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
      {personagemId && <input type="hidden" name="versao" value={versao} />}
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
          {seletor("Função", funcoes, "Sem função")}
          {seletor("Classe", classes, "Sem classe")}
          <label>Antecedente<input name="Antecedente" defaultValue={ficha.Antecedente} maxLength={100} /></label>
          <label>Nível<input type="number" name="Nível" min={1} max={99} defaultValue={ficha["Nível"] ?? 1} required /></label>
        </div>
      </fieldset>

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Atributos</legend>
        <p>Role 4d6 para cada atributo, descarte o menor dado e ajuste o valor final com os bônus da ficha.</p>
        {!personagemId && (
          <button type="button" className={styles.botaoRolar} onClick={rolarAtributos}>Rolar os cinco atributos</button>
        )}
        <div className={styles.gradeNumeros}>
          {atributos.map(atributo => {
            const valor = valores[atributo] ?? "";
            return (
              <label key={atributo}>
                {atributo}
                <input type="number" name={atributo} min={1} max={30} required value={valor}
                  onChange={evento => definirValores({ ...valores, [atributo]: evento.target.value })} />
                {valor && <small>Modificador {bonusFormatado(modificador(Number(valor)))}</small>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Recursos e combate</legend>
        <p>Preencha os valores acertados com o mestre. Campos em branco podem ser completados depois.</p>
        <div className={styles.gradeNumeros}>
          {camposRecursos.map(campo => (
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
          {recursosComLimite.map(({ nome, atual }) => personagemId ? (
            <label key={atual}>
              {atual}
              {nome === "Brasa" && elfoNegro ? (
                <input type="number" name={atual} value="0" readOnly />
              ) : (
                <input type="number" name={atual} min={0} max={999999} placeholder="Valor máximo"
                  defaultValue={ficha[atual] ?? ""} />
              )}
            </label>
          ) : <input key={atual} type="hidden" name={atual} value="" />)}
          {camposCombate.map(campo => (
            <label key={campo}>
              {campo}
              <input type="number" name={campo} min={campo.startsWith("Dano") ? -999999 : 0}
                max={999999} defaultValue={ficha[campo]} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Maestria em perícias</legend>
        <p>Use 1d4 para o primeiro nível de maestria. Cada fonte adicional sobe um passo, até 1d12.</p>
        <div className={styles.grade}>
          {pericias.map(([pericia]) => (
            <label key={pericia}>
              {pericia}
              <select name={pericia} defaultValue={ficha[pericia] ?? "0"}>
                {dadosMaestria.map(faces => (
                  <option key={faces} value={faces}>{faces ? `1d${faces}` : "Sem maestria"}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.campos} disabled={pendente}>
        <legend>Detalhes</legend>
        {camposNarrativos.map(campo => (
          <label key={campo}>
            {campo}
            <textarea name={campo} rows={3} maxLength={4000} defaultValue={ficha[campo]} />
          </label>
        ))}
      </fieldset>

      {erro && <p id={id} role="alert" className={styles.erro}>{erro}</p>}
      <button type="submit" disabled={pendente}>
        {pendente ? "Salvando…" : personagemId ? "Salvar alterações" : "Criar personagem"}
      </button>
    </form>
  );
}
