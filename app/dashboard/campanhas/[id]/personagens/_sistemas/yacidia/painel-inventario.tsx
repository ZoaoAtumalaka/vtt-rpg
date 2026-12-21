"use client";
import { useActionState } from "react";
import { salvarFichaYacidia } from "./actions";
import { categoriasItens, lerInventario, modelosItens, proficiencias, type Item } from "./inventario";
import styles from "./yacidia.module.css";

function CamposItem({item}:{item?:Item}) {
  return <>
    <label>Nome<input name="nome" required maxLength={100} defaultValue={item?.nome}/></label>
    <label>Categoria<select name="categoria" defaultValue={item?.categoria||"Equipamento"}>{categoriasItens.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Quantidade<input name="quantidade" type="number" min={1} max={9999} defaultValue={item?.quantidade||1}/></label>
    <label>Descrição<textarea name="descricao" rows={2} maxLength={1000} defaultValue={item?.descricao}/></label>
    <label>Dano / dado<input name="dado" maxLength={100} placeholder="2d6 + 2" defaultValue={item?.dano}/></label>
    <div className={styles.grade}>
    {([["armadura","Armadura"],["resistencia","Res. mágica"],["danoFisico","Bônus físico"],["danoMagico","Bônus mágico"],["durabilidade","Durabilidade"],["durabilidadeMax","Durabilidade máx."]] as const).map(([k,l])=><label key={k}>{l}<input name={k} type="number" min={0} max={k.startsWith("durabilidade")?999:9999} defaultValue={item?.[k]||0}/></label>)}
    </div>
  </>;
}
export default function PainelInventario({campanhaId,personagemId,ficha,versao,editavel}:{campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;editavel:boolean}){
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const itens=lerInventario(ficha);
  const campos=<><input type="hidden" name="edicao" value="inventario"/><input type="hidden" name="versao" value={versao}/></>;
  return <div className={styles.inventarioPainel}>
    <strong>{ficha.Patacas||"0"} Patacas</strong>
    {proficiencias(ficha)&&<p><strong>Proficiências</strong> · {proficiencias(ficha)}</p>}
    {editavel&&<form action={acao} className={styles.linhaAcoes}>{campos}<label>Saldo<input type="number" name="patacas" min={0} max={999999} defaultValue={ficha.Patacas||0}/></label><button name="operacao" value="patacas" disabled={pendente}>Salvar saldo</button></form>}
    {!itens.length&&<p>Nenhum item registrado.</p>}
    {itens.map(item=><details key={item.id} className={styles.painelInterno}><summary>{item.nome} × {item.quantidade}{item.equipado?" · Equipado":""}</summary>
      <p>{item.categoria}{item.dano?" · "+item.dano:""}</p>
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
