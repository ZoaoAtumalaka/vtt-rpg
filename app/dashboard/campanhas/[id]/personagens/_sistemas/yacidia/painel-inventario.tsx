"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { CampoDano, RolarDano } from "../../_compartilhado/dano-arma";
import { salvarFichaYacidia } from "./actions";
import { ataquesArma, categoriasItens, lerInventario, modelosItens, type Item } from "./inventario";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

function CamposItem({item}:{item?:Item}) {
  const [categoria, escolher] = useState<string>(item?.categoria || "Equipamento");
  const [dano, mudar] = useState(item?.dano || "");
  return <>
    <label>Nome<input name="nome" required maxLength={100} defaultValue={item?.nome}/></label>
    <label>Categoria<select name="categoria" value={categoria} onChange={e=>escolher(e.target.value)}>{categoriasItens.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Quantidade<input name="quantidade" type="number" min={1} max={9999} defaultValue={item?.quantidade||1}/></label>
    <label>Descrição<textarea name="descricao" rows={2} maxLength={1000} defaultValue={item?.descricao}/></label>
    {categoria === "Arma" ? <CampoDano valor={dano} mudar={mudar}/> :
      <label>Dano / dado<input name="dado" maxLength={100} value={dano} onChange={e=>mudar(e.target.value)}/></label>}
    <div className={styles.grade}>
    {([["armadura","Armadura"],["resistencia","Res. mágica"],["danoFisico","Bônus físico"],["danoMagico","Bônus mágico"],["durabilidade","Durabilidade"],["durabilidadeMax","Durabilidade máx."]] as const).map(([k,l])=><label key={k}>{l}<input name={k} type="number" min={0} max={k.startsWith("durabilidade")?999:9999} defaultValue={item?.[k]||0}/></label>)}
    </div>
  </>;
}
function DialogoPatacas({campanhaId,personagemId,versao,saldo,fechar}:{campanhaId:string;personagemId:string;versao:string;saldo:string;fechar:()=>void}){
  const ref=useRef<HTMLDialogElement>(null);
  const [erro,acao,pendente]=useActionState(async (_:string|null,dados:FormData)=>{
    const resultado=await salvarFichaYacidia(campanhaId,personagemId,null,dados);
    if(!resultado)fechar();
    return resultado;
  },null);
  useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>el?.close();},[]);
  return <dialog ref={ref} className={styles.recursoDialogo+" "+styles.saldoDialogo} aria-label="Ajustar Patacas" onCancel={e=>{e.preventDefault();if(!pendente)fechar();}}>
    <header className={styles.recursoDialogoTitulo}><div><SimboloYacidia nome="patacas"/><h2>Ajustar Patacas</h2></div></header>
    <form action={acao} className={styles.saldoForm}>
      <input type="hidden" name="edicao" value="inventario"/><input type="hidden" name="versao" value={versao}/><input type="hidden" name="operacao" value="patacas"/>
      <label>Saldo total<input type="number" name="patacas" min={0} max={999999} required defaultValue={saldo||"0"} autoFocus/></label>
      {erro&&<p className={styles.erro} role="alert">{erro}</p>}
      <div className={styles.dialogoRodape}><button type="button" className={styles.secundario} disabled={pendente} onClick={fechar}>Cancelar</button><button type="submit" className={styles.primario} disabled={pendente}>{pendente?"Salvando…":"Salvar saldo"}</button></div>
    </form>
  </dialog>;
}
export default function PainelInventario({campanhaId,personagemId,ficha,versao,editavel}:{campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;editavel:boolean}){
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const itens=lerInventario(ficha);
  const [saldoAberto,definirSaldoAberto]=useState<{versao:string;saldo:string}|null>(null);
  const campos=<><input type="hidden" name="edicao" value="inventario"/><input type="hidden" name="versao" value={versao}/></>;
  return <div className={styles.inventarioPainel}>
    <div className={styles.patacas}><SimboloYacidia nome="patacas"/><div><small>Patacas</small><strong>{Number(ficha.Patacas||0).toLocaleString("pt-BR")}</strong></div>
      {editavel&&<button type="button" className={styles.botaoPatacas} aria-label="Ajustar saldo de Patacas" title="Ajustar saldo" onClick={()=>definirSaldoAberto({versao,saldo:ficha.Patacas||"0"})}><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>}
    </div>
    {saldoAberto&&editavel&&<DialogoPatacas campanhaId={campanhaId} personagemId={personagemId} versao={saldoAberto.versao} saldo={saldoAberto.saldo} fechar={()=>definirSaldoAberto(null)}/>}
    {!itens.length&&<p>Nenhum item registrado.</p>}
    {itens.map(item=><details key={item.id} className={styles.painelInterno}><summary>{item.nome} × {item.quantidade}{item.equipado?" · Equipado":""}</summary>
      <p>{item.categoria}{item.dano?" · "+item.dano:""}</p>
      {item.categoria==="Arma" && <RolarDano nome={item.nome} modos={ataquesArma(item)}/>}
      {item.descricao&&<p>{item.descricao}</p>}
      {item.durabilidadeMax>0&&<p>Durabilidade {item.durabilidade} / {item.durabilidadeMax}</p>}
      {editavel&&<>
      <form action={acao} className={styles.linhaAcoes}>{campos}<input type="hidden" name="item" value={item.id}/>
        {item.categoria==="Consumível"||item.categoria==="Munição"?<button name="operacao" value="usar" disabled={pendente}>Usar 1</button>:<button name="operacao" value="equipar" disabled={pendente||item.durabilidadeMax>0&&item.durabilidade===0}>{item.equipado?"Desequipar":"Equipar"}</button>}
        {item.durabilidadeMax>0&&<><button name="operacao" value="gastarDurabilidade" disabled={pendente||item.durabilidade===0}>− Durabilidade</button><button name="operacao" value="reparar" disabled={pendente||item.durabilidade===item.durabilidadeMax}>+ Durabilidade</button></>}
        <button name="operacao" value="remover" disabled={pendente}>Remover</button>
      </form>
      <details><summary>Editar item</summary><form action={acao} className={styles.painelInterno}>{campos}<input type="hidden" name="item" value={item.id}/><CamposItem item={item}/><button name="operacao" value="editar" disabled={pendente}>Salvar item</button></form></details>
      </>}
    </details>)}
    {editavel&&<>
    <details className={styles.painelInterno}><summary>+ Catálogo</summary><form action={acao}>{campos}<label>Item<select name="modelo" required><option value="">Escolha um item</option>{modelosItens.map(m=><option key={m.nome}>{m.nome}</option>)}</select></label><button name="operacao" value="catalogo" disabled={pendente}>Adicionar</button></form></details>
    <details className={styles.painelInterno}><summary>+ Item personalizado</summary><form action={acao} className={styles.painelInterno}>{campos}<CamposItem/><button name="operacao" value="adicionar" disabled={pendente}>Adicionar item</button></form></details>
    </>}
    {erro&&<p className={styles.erro} role="alert">{erro}</p>}
  </div>;
}
