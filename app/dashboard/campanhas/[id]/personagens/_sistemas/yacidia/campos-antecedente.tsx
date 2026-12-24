"use client";

import { CadernoEtapa, CadernoEscolhas } from "../../_compartilhado/caderno-criacao";
import { useState } from "react";
import Image from "next/image";
import SimboloYacidia from "./simbolo-yacidia";
import { antecedentes, legados, resumoMaestrias } from "./catalogo";
import { classes, pericias } from "./dados";
import { escolhasEquipamento } from "./inventario";
import styles from "./yacidia.module.css";

const personalizado = "personalizado";
const escolhaAnterior = "anterior";

function slug(nome: string) {
  return nome.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}
function CartaoAntecedente({ nome, ativo, escolher, imagem = true }: {nome:string;ativo:boolean;escolher:()=>void;imagem?:boolean}) {
  const [falhou,definirFalhou]=useState(false);
  return <button className={styles.cartaoAntecedente} type="button" aria-pressed={ativo} onClick={escolher}>
    <span className={styles.arteAntecedente}>
      <SimboloYacidia nome="antecedente"/>
      {imagem&&!falhou&&<Image fill unoptimized src={"/imgs/antecedentes/yacidia/"+slug(nome)+".webp"} sizes="(max-width:600px) 45vw, 200px" alt="" onError={()=>definirFalhou(true)}/>}
      {ativo&&<span className={styles.antecedenteSelecionado}>✓</span>}
    </span>
    <strong>{nome}</strong>
  </button>;
}
export default function CamposAntecedente({ ficha = {}, criacao = false }: { ficha?: Record<string, string>; criacao?: boolean }) {
  const atual = ficha.Antecedente ?? "";
  const [escolha, definir] = useState(ficha["Tipo de antecedente"] === personalizado ? personalizado :
    antecedentes.some(opcao => opcao.nome === atual) ? atual : atual ? escolhaAnterior : "");
  const proprio = escolha === personalizado;
  const pronto = antecedentes.find(opcao => opcao.nome === escolha);
  return (
    <fieldset className={styles.campos}>
      <legend>Antecedente</legend>
      <CadernoEtapa ativo={criacao}>
      <CadernoEscolhas>{criacao ? <div role="group" aria-label="Escolha um antecedente" className={styles.cartoesAntecedentes}>
        {antecedentes.map(opcao=><CartaoAntecedente key={opcao.nome} nome={opcao.nome} ativo={escolha===opcao.nome} escolher={()=>definir(opcao.nome)}/>)}
        <CartaoAntecedente nome="Criar meu antecedente" ativo={proprio} escolher={()=>definir(personalizado)} imagem={false}/>
      </div> : <label>
        Escolha um antecedente
        <select value={escolha} onChange={evento => definir(evento.target.value)}>
          <option value="">Selecione uma opção</option>
          {atual && !antecedentes.some(opcao => opcao.nome === atual) && ficha["Tipo de antecedente"] !== personalizado && <option value={escolhaAnterior}>{atual}</option>}
          {antecedentes.map(opcao => <option key={opcao.nome}>{opcao.nome}</option>)}
          <option value={personalizado}>Criar meu antecedente</option>
        </select>
      </label>}</CadernoEscolhas>
      {!escolha && <p>Selecione um antecedente para ver seus benefícios.</p>}
      {pronto && (
        <div className={styles.beneficios}><h3>{pronto.nome}</h3>
          {Object.keys(pronto.pericias).length > 0 && <p><strong>Perícias:</strong> {resumoMaestrias(pronto.pericias)}</p>}
          {pronto.classes.length > 0 && <p><strong>Classes compatíveis:</strong> {pronto.classes.join(", ")}</p>}
          {pronto.legado && <p><strong>Legado:</strong> {pronto.legado}</p>}
          {pronto.itens && <p><strong>Itens:</strong> {pronto.itens}</p>}
          {pronto.nota && <p>{pronto.nota}</p>}
        </div>
      )}
      {criacao && pronto && escolhasEquipamento[pronto.nome] && <label>Equipamento inicial
        <select key={pronto.nome} name="Equipamento inicial" required>
          <option value="">Escolha o equipamento</option>
          {escolhasEquipamento[pronto.nome].map(item=><option key={item.nome} value={item.nome}>{item.quantidade ? item.quantidade+"× " : ""}{item.nome}</option>)}
        </select>
      </label>}
      {proprio ? (
        <>
          <input type="hidden" name="Tipo de antecedente" value={personalizado} />
          <p>Combine com o mestre um antecedente ligado à história do personagem. Escolha duas perícias, duas classes compatíveis, um legado e um ou dois itens iniciais.</p>
          <label>Nome do antecedente<input name="Antecedente" maxLength={100} required defaultValue={ficha["Tipo de antecedente"] === personalizado ? atual : ""} /></label>
          <div className={styles.grade}>
            {[1, 2].map(numero => (
              <label key={`p${numero}`}>
                Perícia {numero}
                <select name={`Perícia do antecedente ${numero}`} required defaultValue={ficha[`Perícia do antecedente ${numero}`] ?? ""}>
                  <option value="">Escolha uma perícia</option>
                  {pericias.map(([nome]) => <option key={nome}>{nome}</option>)}
                </select>
              </label>
            ))}
            {[1, 2].map(numero => (
              <label key={`c${numero}`}>
                Classe compatível {numero}
                <select name={`Classe do antecedente ${numero}`} required defaultValue={ficha[`Classe do antecedente ${numero}`] ?? ""}>
                  <option value="">Escolha uma classe</option>
                  {classes.map(nome => <option key={nome}>{nome}</option>)}
                </select>
              </label>
            ))}
          </div>
          <label>Legado
            <select name="Legado" required defaultValue={ficha.Legado ?? ""}>
              <option value="">Escolha um legado</option>
              {!criacao && ficha.Legado && !legados.includes(ficha.Legado) && <option>{ficha.Legado}</option>}
              {legados.map(legado => <option key={legado}>{legado}</option>)}
            </select>
          </label>
          {[1, 2].map(numero => (
            <label key={numero}>Item {numero}{numero === 2 ? " (opcional)" : ""}
              <input name={`Item do antecedente ${numero}`} maxLength={200} required={numero === 1}
                defaultValue={ficha[`Item do antecedente ${numero}`]} />
            </label>
          ))}
        </>
      ) : (
        <>
          <input type="hidden" name="Antecedente" value={escolha === escolhaAnterior ? atual : escolha} />
          {!criacao && (
            <label>Legado<textarea name="Legado" maxLength={4000} rows={3} defaultValue={ficha.Legado} /></label>
          )}
        </>
      )}
      </CadernoEtapa>
    </fieldset>
  );
}
