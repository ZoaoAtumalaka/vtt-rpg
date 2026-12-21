"use client";
import { useState,useActionState } from "react";
import { useTesteDaFicha } from "../../_compartilhado/mesa-testes";
import { atributos,pericias } from "./dados";
import { atributosDaPericia, type ModoYacidia } from "./testes";
import { periciasConjuracao } from "./magia";
import { salvarFichaYacidia } from "./actions";
import styles from "./yacidia.module.css";

export default function PainelTestes({campanhaId,personagemId,ficha,versao,mestre}:{campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;mestre:boolean}){
  const testar=useTesteDaFicha();
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const [atributo,setAtributo]=useState("Poder");
  const [pericia,setPericia]=useState("");
  const [conjuracao,setConjuracao]=useState(false);
  const [dt,setDt]=useState("");
  const [forcar,setForcar]=useState(false);
  const [motivacao,setMotivacao]=useState("0");
  const [extra,setExtra]=useState("");
  const [modo,setModo]=useState<ModoYacidia>("normal");
  const [rolando,setRolando]=useState(false);
  const opcoes=conjuracao?periciasConjuracao:pericias.filter(([p])=>atributosDaPericia(p).some(a=>a===atributo)).map(([p])=>p);
  const periciaValida=opcoes.some(p=>p===pericia)?pericia:conjuracao?"Arcanismo":"";
  const campos=<><input type="hidden" name="edicao" value="fatores"/><input type="hidden" name="versao" value={versao}/></>;
  const maxMotivacao=Math.max(0,Math.min(3, Number(ficha["Fator de motivação"]||0), 4-Number(!!Number(ficha[periciaValida]))-Number(!!extra)));
  return <details className={styles.painelInterno}><summary>Testes especiais e fatores</summary>
    {testar&&<div className={styles.painelInterno}>
      {ficha.Raça!=="Elfo negro"&&<label><input type="checkbox" checked={conjuracao} onChange={e=>{setConjuracao(e.target.checked);setAtributo(e.target.checked?"Mente":"Poder");setForcar(false);setPericia("");}}/> Conjuração</label>}
      <div className={styles.grade}><label>Atributo<select value={atributo} onChange={e=>{setAtributo(e.target.value);setForcar(false);setPericia("");}}>{(conjuracao?["Mente","Poder"]:atributos).map(a=><option key={a}>{a}</option>)}</select></label>
        <label>Perícia<select value={periciaValida} onChange={e=>setPericia(e.target.value)}>{!conjuracao&&<option value="">Sem perícia</option>}{opcoes.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Modo<select value={modo} onChange={e=>setModo(e.target.value as ModoYacidia)}><option value="normal">Normal</option><option value="vantagem">Vantagem</option><option value="desvantagem">Desvantagem</option></select></label>
        <label>DT (opcional)<input type="number" value={dt} min={1} max={999} onChange={e=>setDt(e.target.value)}/></label>
        <label>Motivação (1d8 cada)<select value={String(Math.min(Number(motivacao),maxMotivacao))} onChange={e=>setMotivacao(e.target.value)}>{Array.from({length:maxMotivacao+1},(_,i)=><option key={i}>{i}</option>)}</select></label>
        <label>Dado de bônus acordado<select value={extra} onChange={e=>setExtra(e.target.value)}><option value="">Nenhum</option>{[4,6,8,10,12].map(v=><option value={v} key={v}>d{v}</option>)}</select></label>
      </div>
      {!conjuracao&&["Poder","Agilidade","Resiliência"].includes(atributo)&&<label><input type="checkbox" checked={forcar} disabled={ficha["Teste forçado usado"]==="1"||!dt} onChange={e=>setForcar(e.target.checked)}/> Forçar teste físico (exige DT)</label>}
      <button type="button" disabled={rolando||forcar&&!dt} onClick={async()=>{setRolando(true);try{await testar(atributo,periciaValida||undefined,{yacidia:{conjuracao,motivacao:Math.min(Number(motivacao),maxMotivacao),extra:extra?Number(extra):undefined,dt:dt?Number(dt):undefined,forcar,modo}});}finally{setRolando(false);}}}>Rolar teste</button>
    </div>}
    <form action={acao} className={styles.linhaAcoes}>{campos}
      <button name="operacao" value="redimir" disabled={pendente||Number(ficha["Fator de motivação"]||0)<2||!Number(ficha["Fator de desespero"]||0)}>Gastar 2 motivação para remover 1 desespero</button>
    </form>
    {mestre&&<form action={acao} className={styles.painelInterno}>{campos}
      <label>Desespero no próximo teste<select name="desespero"><option value="1">1 · Desvantagem</option><option value="2">2 · Falha</option><option value="3">3 · Desastre</option></select></label>
      <button name="operacao" value="desespero" disabled={pendente||!!ficha["Desespero próximo teste"]}>Aplicar</button>
      <button name="operacao" value="cena" disabled={pendente}>Nova cena · liberar teste forçado</button>
      {ficha["Desespero próximo teste"]&&<p>Desespero pendente: {ficha["Desespero próximo teste"]}</p>}
    </form>}
    {erro&&<p role="alert" className={styles.erro}>{erro}</p>}
  </details>;
}
