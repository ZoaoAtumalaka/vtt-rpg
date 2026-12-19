"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import CamposDetalhes from "./campos-detalhes";
import { prepararRetrato } from "./preparar-retrato";
import styles from "./yacidia.module.css";

export default function EditarDetalhes({
  campanhaId, personagemId, versao, ficha,
}: {
  campanhaId: string; personagemId: string; versao: string; ficha: Record<string, string>;
}) {
  const [erro, salvar, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, personagemId), null);
  const [preparando, definirPreparando] = useState(false);
  const [erroRetrato, definirErroRetrato] = useState("");

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (preparando || pendente) return;
    const dados = new FormData(evento.currentTarget);
    definirPreparando(true);
    definirErroRetrato("");
    try {
      await prepararRetrato(dados);
      startTransition(() => salvar(dados));
    } catch (falha) {
      definirErroRetrato(falha instanceof Error ? falha.message : "Não foi possível preparar o retrato.");
    } finally {
      definirPreparando(false);
    }
  }

  return (
    <form action={salvar} onSubmit={enviar}>
      <input type="hidden" name="edicao" value="detalhes" />
      <input type="hidden" name="versao" value={versao} />
      <CamposDetalhes ficha={ficha} />
      {(erroRetrato || erro) && <p role="alert" className={styles.erro}>{erroRetrato || erro}</p>}
      <button type="submit" disabled={preparando || pendente}>{preparando || pendente ? "Salvando…" : "Salvar detalhes"}</button>
    </form>
  );
}
