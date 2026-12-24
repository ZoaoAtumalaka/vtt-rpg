"use client";

import { CadernoEtapa, CadernoEscolhas } from "../../_compartilhado/caderno-criacao";
import { useState } from "react";
import { camposTecnica, legendaTecnica, tecnicaLegada, tiposTecnica } from "./dados";
import { categoriasMagia } from "./magia";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

export default function CamposTecnica({
  ficha = {}, elfoNegro, criacao = false, aoAlterarTipo,
}: {
  ficha?: Record<string, string>;
  elfoNegro: boolean;
  criacao?: boolean;
  aoAlterarTipo?: (tipo: string) => void;
}) {
  const [categoria, definirCategoria] = useState(ficha["Categoria da técnica"] || "");
  const [tipo, definirTipo] = useState(ficha["Tipo de técnica"] ?? "");
  const tiposPermitidos = tiposTecnica.filter(opcao =>
    !elfoNegro || opcao !== "Técnica de assinatura");
  const tipoValido = tiposPermitidos.find(opcao => opcao === tipo) ?? "";
  const temTecnica = tipoValido === "Técnica de assinatura";
  const temDetalhes = temTecnica || tipoValido === "Item encantado";

  return (
    <fieldset id="tecnica" className={styles.campos}>
      <legend>Técnica de assinatura</legend>
      <input type="hidden" name="Tipo de técnica" value={tipoValido}/>
      <CadernoEtapa ativo={criacao}>
      <CadernoEscolhas>
      <div role="group" aria-label="Tipo de técnica" className={styles.cartoesFuncao}>
        {tiposPermitidos.map(opcao => <button key={opcao} type="button" className={styles.cartaoEscolha} aria-pressed={tipoValido === opcao} onClick={() => { definirTipo(opcao); aoAlterarTipo?.(opcao); }}>
          <SimboloYacidia nome={opcao === "Técnica de assinatura" ? "Encantamento" : opcao}/><strong>{opcao}</strong>
        </button>)}
      </div>
        <div hidden={!temTecnica} className={styles.escolhaBloco}>
          <strong>Categoria da técnica</strong>
          <input type="hidden" name="Categoria da técnica" disabled={!temTecnica} value={categoria}/>
          <div role="group" aria-label="Categoria da técnica" className={styles.cartoesTecnica}>
            {categoriasMagia.map(c => <button key={c} type="button" className={styles.cartaoEscolha} aria-pressed={categoria === c} onClick={() => definirCategoria(categoria === c ? "" : c)}>
              <SimboloYacidia nome={c}/><strong>{c}</strong>
            </button>)}
          </div>
          {!categoria && <small>Categoria a definir com o mestre.</small>}
        </div>
      </CadernoEscolhas>
      {criacao && (tipoValido ? <h3>{tipoValido}{temTecnica && categoria ? " · "+categoria : ""}</h3> : <p>Selecione o tipo de técnica para continuar.</p>)}
      {criacao && temTecnica && categoria === "Condição passiva" && <p className={styles.beneficios}>Bônus de conjuração adicional igual à metade do nível, arredondada para baixo.</p>}
      {tipoValido === "Sem técnica" && <p className={styles.beneficios}>Personagem sem técnica de assinatura. Usa os fatores de motivação e desespero e recebe os benefícios previstos para essa escolha.</p>}
      <div className={styles.camposTecnica} hidden={!temDetalhes}>
        <label>
          {temTecnica ? "Nome da técnica" : "Nome do item"}
          <input name={legendaTecnica} maxLength={100} defaultValue={ficha[legendaTecnica]} required={temDetalhes} disabled={!temDetalhes} />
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
      </CadernoEtapa>
    </fieldset>
  );
}
