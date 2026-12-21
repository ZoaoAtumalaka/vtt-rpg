"use client";
import { useActionState, useState } from "react";
import { salvarFichaYacidia } from "./actions";
import { categoriasMagia, custoMagia, dtConjuracao, lerMagias, periciasConjuracao, type Magia } from "./magia";
import { ranqueBrasa } from "./status";
import styles from "./yacidia.module.css";

function CamposMagia({magia,inicial}:{magia?:Magia;inicial:number}) {
  const [custo,setCusto]=useState(String(magia?.custo||0));
  return <>
    <label>Nome<input name="nome" maxLength={100} required defaultValue={magia?.nome}/></label>
    <label>Categoria<select name="categoria" defaultValue={magia?.categoria||"Outro"}>{categoriasMagia.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Efeito e condições<textarea name="descricao" maxLength={3000} rows={3} defaultValue={magia?.descricao}/></label>
    <div className={styles.grade}><label>Atributo<select name="atributo" defaultValue={magia?.atributo||"Mente"}><option>Mente</option><option>Poder</option></select></label><label>Maestria<select name="pericia" defaultValue={magia?.pericia||"Arcanismo"}>{periciasConjuracao.map(p=><option key={p}>{p}</option>)}</select></label></div>
    <div className={styles.grade}>{(["alcance","duracao","acao","dado"] as const).map((k,i)=><label key={k}>{["Alcance","Duração","Ação","Dados"][i]}<input name={k} maxLength={100} defaultValue={magia?.[k]}/></label>)}</div>
    <label>Custo fixo em Brasa<input name="custo" type="number" min={0} max={999999} value={custo} onChange={e=>setCusto(e.target.value)}/></label>
    {inicial>0&&<label>Calcular custo pela Brasa inicial ({inicial})<input type="number" min={0} max={100} step="any" placeholder="% do total" onChange={e=>{if(e.target.value)setCusto(String(Math.ceil(inicial*Math.min(100,Math.max(0,Number(e.target.value)))/100)));}}/></label>}
  </>;
}
export default function PainelMagia({campanhaId,personagemId,ficha,versao,editavel}:{campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;editavel:boolean}){
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const campos=<><input type="hidden" name="edicao" value="magia"/><input type="hidden" name="versao" value={versao}/></>;
  const rank=ranqueBrasa(ficha), inicial=Number(ficha["Brasa inicial"]||ficha["Brasa máxima"]||0);
  if(ficha.Raça==="Elfo negro")return <section className="vtt-ficha-painel"><h2>Espírito indomável</h2><p>Sem acesso à Brasa. Uma vez por dia, pode repetir um teste físico falho.</p></section>;
  return <section className="vtt-ficha-painel">
    <h2>Magias e habilidades</h2><p>Potencial místico: <strong>{rank.nome}</strong>{rank.bonus>0&&" · +"+rank.bonus+" em conjuração"}{rank.vantagem&&" · Vantagem"}</p>
    {ficha.Raça==="Elfo branco"&&<p>Custo de Brasa reduzido pela metade.</p>}
    {lerMagias(ficha).map(m=><details className={styles.painelInterno} key={m.id}><summary>{m.nome} · {custoMagia(ficha,m)} Brasa</summary>
      <p>{m.categoria} · DT {dtConjuracao(ficha,m)} · {m.atributo} / {m.pericia}</p>
      <p className={styles.texto}>{m.descricao}</p><p>{[m.acao,m.alcance,m.duracao,m.dado].filter(Boolean).join(" · ")}</p>
      {editavel&&<>
      <form action={acao} className={styles.linhaAcoes}>{campos}<input type="hidden" name="magia" value={m.id}/><button name="operacao" value="usar" disabled={pendente||custoMagia(ficha,m)>Number(ficha["Brasa atual"]||ficha["Brasa máxima"]||0)}>Usar · −{custoMagia(ficha,m)} Brasa</button><button name="operacao" value="remover" disabled={pendente}>Remover</button></form>
      <details><summary>Editar habilidade</summary><form action={acao} className={styles.painelInterno}>{campos}<input type="hidden" name="magia" value={m.id}/><CamposMagia magia={m} inicial={inicial}/><button name="operacao" value="editar" disabled={pendente}>Salvar</button></form></details>
      </>}
    </details>)}
    {editavel&&<details className={styles.painelInterno}><summary>+ Criar habilidade</summary><form action={acao} className={styles.painelInterno}>{campos}<CamposMagia inicial={inicial}/><button name="operacao" value="adicionar" disabled={pendente}>Criar habilidade</button></form></details>}
    {erro&&<p className={styles.erro} role="alert">{erro}</p>}
  </section>;
}
