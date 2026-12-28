"use client";

import { CadernoEtapa, CadernoEscolhas } from "../../_compartilhado/caderno-criacao";
import { useState } from "react";
import Image from "next/image";
import SimboloYacidia from "./simbolo-yacidia";
import { antecedentes, legados, resumoMaestrias } from "./catalogo";
import { classes, pericias } from "./dados";
import { escolhasEquipamento } from "./inventario";
import styles from "./yacidia.module.css";
import { antecedentesExtras, maximoDeAntecedentes } from "./multiclasse";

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
  // Criação: a ordem de seleção define o principal. O próprio, se houver, é sempre o principal.
  const [marcados, definirMarcados] = useState<string[]>([]);
  const [extrasSalvos, definirExtrasSalvos] = useState(() => antecedentesExtras(ficha));
  const proprio = criacao ? marcados.includes(personalizado) : escolha === personalizado;
  const prontosMarcados = marcados.filter(nome => nome !== personalizado);
  const principal = criacao ? (proprio ? "" : prontosMarcados[0] ?? "") : escolha === escolhaAnterior ? atual : escolha;
  const extras = criacao ? prontosMarcados.slice(proprio ? 0 : 1) : extrasSalvos.filter(nome => nome !== principal);
  const escolhidos = antecedentes.filter(opcao => opcao.nome === principal && !proprio || extras.includes(opcao.nome));
  const total = extras.length + Number(!!principal || proprio);
  function marcar(nome: string) {
    definirMarcados(lista => lista.includes(nome) ? lista.filter(n => n !== nome)
      : lista.length < maximoDeAntecedentes ? [...lista, nome] : lista);
  }
  return (
    <fieldset className={styles.campos}>
      <legend>Antecedente</legend>
      <CadernoEtapa ativo={criacao}>
      <CadernoEscolhas>{criacao ? <><p>Escolha de 1 a {maximoDeAntecedentes} ({marcados.length} selecionados).</p><div role="group" aria-label="Escolha de um a cinco antecedentes" className={styles.cartoesAntecedentes}>
        {antecedentes.map(opcao=><CartaoAntecedente key={opcao.nome} nome={opcao.nome} ativo={marcados.includes(opcao.nome)} escolher={()=>marcar(opcao.nome)}/>)}
        <CartaoAntecedente nome="Criar meu antecedente" ativo={proprio} escolher={()=>marcar(personalizado)} imagem={false}/>
      </div></> : <><label>
        Antecedente principal
        <select value={escolha} onChange={evento => definir(evento.target.value)}>
          <option value="">Selecione uma opção</option>
          {atual && !antecedentes.some(opcao => opcao.nome === atual) && ficha["Tipo de antecedente"] !== personalizado && <option value={escolhaAnterior}>{atual}</option>}
          {antecedentes.map(opcao => <option key={opcao.nome}>{opcao.nome}</option>)}
          <option value={personalizado}>Criar meu antecedente</option>
        </select>
      </label>
      <details><summary>Outros antecedentes ({extras.length}) · até {maximoDeAntecedentes} no total</summary>
        {antecedentes.filter(opcao => opcao.nome !== principal).map(opcao => <label key={opcao.nome}>
          <input type="checkbox" checked={extras.includes(opcao.nome)} disabled={!extras.includes(opcao.nome) && total >= maximoDeAntecedentes}
            onChange={evento => definirExtrasSalvos(lista => evento.target.checked ? [...lista, opcao.nome] : lista.filter(n => n !== opcao.nome))}/> {opcao.nome}
        </label>)}
      </details></>}</CadernoEscolhas>
      {extras.map(nome => <input key={nome} type="hidden" name="antecedenteExtra" value={nome} />)}
      {!total && <p>Selecione um antecedente para ver seus benefícios.</p>}
      {escolhidos.map(pronto => (
        <div key={pronto.nome} className={styles.beneficios}><h3>{pronto.nome}</h3>
          {Object.keys(pronto.pericias).length > 0 && <p><strong>Perícias:</strong> {resumoMaestrias(pronto.pericias)}</p>}
          {pronto.classes.length > 0 && <p><strong>Classes compatíveis:</strong> {pronto.classes.join(", ")}</p>}
          {pronto.legado && <p><strong>Legado:</strong> {pronto.legado}</p>}
          {pronto.itens && <p><strong>Itens:</strong> {pronto.itens}</p>}
          {pronto.nota && <p>{pronto.nota}</p>}
        </div>
      ))}
      {criacao && escolhidos.filter(pronto => escolhasEquipamento[pronto.nome]).map(pronto => <label key={pronto.nome}>Equipamento inicial · {pronto.nome}
        <select name={`Equipamento inicial · ${pronto.nome}`} required>
          <option value="">Escolha o equipamento</option>
          {escolhasEquipamento[pronto.nome].map(item=><option key={item.nome} value={item.nome}>{item.quantidade ? item.quantidade+"× " : ""}{item.nome}</option>)}
        </select>
      </label>)}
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
          <input type="hidden" name="Antecedente" value={principal} />
          {!criacao && (
            <label>Legado<textarea name="Legado" maxLength={4000} rows={3} defaultValue={ficha.Legado} /></label>
          )}
        </>
      )}
      </CadernoEtapa>
    </fieldset>
  );
}
