"use client";

import { useState } from "react";
import { camposTecnica, legendaTecnica, tecnicaLegada, tiposTecnica } from "./dados";
import { categoriasMagia } from "./magia";
import styles from "./yacidia.module.css";

export default function CamposTecnica({
  ficha = {}, elfoNegro, criacao = false, requerTecnica = false,
}: {
  ficha?: Record<string, string>;
  elfoNegro: boolean;
  criacao?: boolean;
  requerTecnica?: boolean;
}) {
  const [tipo, definirTipo] = useState(ficha["Tipo de técnica"] ?? "");
  const tiposPermitidos = tiposTecnica.filter(opcao =>
    (!elfoNegro || opcao !== "Técnica de assinatura") && (!requerTecnica || opcao === "Técnica de assinatura"));
  const tipoValido = tiposPermitidos.find(opcao => opcao === tipo) ?? "";
  const temTecnica = tipoValido === "Técnica de assinatura";
  const temDetalhes = temTecnica || tipoValido === "Item encantado";

  return (
    <fieldset id="tecnica" className={styles.campos}>
      <legend>Técnica de assinatura</legend>
      <label>
        Tipo
        <select name="Tipo de técnica" value={tipoValido} required={criacao} onChange={evento => definirTipo(evento.target.value)}>
          <option value="">{ficha[tecnicaLegada] ? "Manter descrição anterior" : "Escolha uma opção"}</option>
          {tiposPermitidos.map(opcao => <option key={opcao}>{opcao}</option>)}
        </select>
      </label>
      <div className={styles.camposTecnica} hidden={!temDetalhes}>
        <label>
          {temTecnica ? "Nome da técnica" : "Nome do item"}
          <input name={legendaTecnica} maxLength={100} defaultValue={ficha[legendaTecnica]} required={temDetalhes} disabled={!temDetalhes} />
        </label>
        <label hidden={!temTecnica}>Categoria da técnica
          <select name="Categoria da técnica" disabled={!temTecnica} defaultValue={ficha["Categoria da técnica"] || ""}>
            <option value="">Escolha com o mestre</option>
            {categoriasMagia.map(c=><option key={c}>{c}</option>)}
          </select>
        </label>
        {camposTecnica.map(campo => (
          <label key={campo}>
            {campo === "Limites" ? "Limites e condições" : campo}
            <textarea name={campo} rows={3} maxLength={4000} required={temDetalhes && campo === "Conceito"}
              disabled={!temDetalhes} defaultValue={ficha[campo] || (campo === "Conceito" ? ficha[tecnicaLegada] : "")} />
          </label>
        ))}
        <label hidden={!temTecnica}>
          Custo base em Brasa
          <input type="number" name="Custo em Brasa" min={0} max={999999}
            disabled={!temTecnica} defaultValue={ficha["Custo em Brasa"]} />
        </label>
      </div>
      {criacao && (
        <label hidden={!temTecnica}>
          Brasa máxima acordada com o mestre
          <input name="Brasa máxima" type="number" min={1} max={6400} required={temTecnica} disabled={!temTecnica} />
        </label>
      )}
      {!!ficha[tecnicaLegada] && <input type="hidden" name={tecnicaLegada} value={ficha[tecnicaLegada]} />}
    </fieldset>
  );
}
