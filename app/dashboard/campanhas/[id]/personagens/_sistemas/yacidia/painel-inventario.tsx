"use client";
import SimboloItem from "../../_compartilhado/simbolo-item";
import AlcaItem from "../../_compartilhado/alca-item";
import { moverVisivel } from "../../_compartilhado/ordem-itens";
import { startTransition, useOptimistic, useActionState, useEffect, useId, useRef, useState } from "react";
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
const abasItem = ["Do catálogo", "Personalizado"];

function NovoItem({ campanhaId, personagemId, versao, fechar }: {
  campanhaId: string; personagemId: string; versao: string; fechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [aba, selecionar] = useState(0);
  const [nome, escolher] = useState("");
  const modelo = modelosItens.find(item => item.nome === nome);
  const [erro, adicionar, pendente] = useActionState(async (_: string | null, dados: FormData) => {
    const resultado = await salvarFichaYacidia(campanhaId, personagemId, null, dados);
    if (!resultado) fechar();
    return resultado;
  }, null);

  useEffect(() => {
    const dialogo = ref.current!;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  return <dialog ref={ref} className={styles.recursoDialogo+" "+styles.dialogoItem} aria-labelledby={id}
    onCancel={e=>{ e.preventDefault(); if (!pendente) fechar(); }}>
    <header className={styles.recursoDialogoTitulo}>
      <h2 id={id}>Novo item</h2>
      <button type="button" disabled={pendente} aria-label="Fechar" onClick={fechar}>×</button>
    </header>
    <div role="tablist" aria-label="Origem do item" className={styles.abasItem}>
      {abasItem.map((titulo,i)=><button type="button" role="tab" key={titulo} id={id+"-aba"+i}
        aria-controls={id+"-painel"+i} aria-selected={aba===i} tabIndex={aba===i ? 0 : -1}
        disabled={pendente} onClick={()=>selecionar(i)}
        onKeyDown={e=>{
          if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
          e.preventDefault();
          const proxima = e.key==="Home" ? 0 : e.key==="End" ? 1 : 1-i;
          selecionar(proxima);
          document.getElementById(id+"-aba"+proxima)?.focus();
        }}>{titulo}</button>)}
    </div>
    <form action={adicionar}>
      <input type="hidden" name="edicao" value="inventario"/>
      <input type="hidden" name="versao" value={versao}/>
      <input type="hidden" name="operacao" value={aba===0 ? "catalogo" : "adicionar"}/>
      <fieldset role="tabpanel" id={id+"-painel0"} aria-labelledby={id+"-aba0"} hidden={aba!==0} disabled={aba!==0}>
        <label>Item do catálogo
          <select name="modelo" required value={nome} onChange={e=>escolher(e.target.value)}>
            <option value="">Escolha um item</option>
            {categoriasItens.map(categoria=>{
              const opcoes = modelosItens.filter(item=>item.categoria===categoria);
              return opcoes.length > 0 && <optgroup key={categoria} label={categoria}>
                {opcoes.map(item=><option key={item.nome}>{item.nome}</option>)}
              </optgroup>;
            })}
          </select>
        </label>
        {modelo && <div className={styles.previaItem}>
          <strong><SimboloItem categoria={modelo.categoria}/>{modelo.nome}</strong>
          {modelo.descricao && <p>{modelo.descricao}</p>}
        </div>}
      </fieldset>
      <fieldset role="tabpanel" id={id+"-painel1"} aria-labelledby={id+"-aba1"} hidden={aba!==1} disabled={aba!==1}>
        <CamposItem/>
      </fieldset>
      {erro && <p role="alert" className={styles.erro}>{erro}</p>}
      <div className={styles.dialogoRodape}>
        <button type="button" disabled={pendente} onClick={fechar}>Cancelar</button>
        <button className={styles.primario} disabled={pendente || (aba===0 && !modelo)}>{pendente ? "Adicionando…" : "Adicionar"}</button>
      </div>
    </form>
  </dialog>;
}

export default function PainelInventario({campanhaId,personagemId,ficha,versao,editavel}:{campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;editavel:boolean}){
  const [erro,acao,pendente]=useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const [novoAberto, abrirNovo] = useState(false);
  const [itens, ordenar] = useOptimistic(lerInventario(ficha), (atuais, ordem: string[]) => {
    const posicao = new Map(ordem.map((id,i) => [id,i]));
    return [...atuais].sort((a,b)=>(posicao.get(a.id) ?? Infinity) - (posicao.get(b.id) ?? Infinity));
  });
  function mover(de: number, para: number) {
    const ordem = moverVisivel(itens, itens, de, para).map(item=>item.id);
    const dados = new FormData();
    dados.set("edicao", "inventario");
    dados.set("operacao", "ordenar");
    dados.set("versao", versao);
    dados.set("anterior", JSON.stringify(itens.map(item=>item.id)));
    dados.set("ordem", JSON.stringify(ordem));
    startTransition(()=>{
      ordenar(ordem);
      acao(dados);
    });
  }
  const [saldoAberto,definirSaldoAberto]=useState<{versao:string;saldo:string}|null>(null);
  const campos=<><input type="hidden" name="edicao" value="inventario"/><input type="hidden" name="versao" value={versao}/></>;
  return <div className={styles.inventarioPainel}>
    <div className={styles.patacas}><SimboloYacidia nome="patacas"/><div><small>Patacas</small><strong>{Number(ficha.Patacas||0).toLocaleString("pt-BR")}</strong></div>
      {editavel&&<button type="button" className={styles.botaoPatacas} aria-label="Ajustar saldo de Patacas" title="Ajustar saldo" onClick={()=>definirSaldoAberto({versao,saldo:ficha.Patacas||"0"})}><svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button>}
    </div>
    {saldoAberto&&editavel&&<DialogoPatacas campanhaId={campanhaId} personagemId={personagemId} versao={saldoAberto.versao} saldo={saldoAberto.saldo} fechar={()=>definirSaldoAberto(null)}/>}
    {!itens.length&&<p>Nenhum item registrado.</p>}
    {itens.map((item,indice)=><details data-card-item data-categoria-item={item.categoria} key={item.id} className={styles.painelInterno}><summary>
      {editavel && <AlcaItem nome={item.nome} indice={indice} total={itens.length} mover={mover}/>}
      <SimboloItem categoria={item.categoria}/>{item.nome} × {item.quantidade}{item.equipado?" · Equipado":""}</summary>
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
      <button type="button" className={styles.primario+" "+styles.novoItem} disabled={pendente}
        aria-haspopup="dialog" onClick={()=>abrirNovo(true)}>+ Novo item</button>
      {novoAberto && <NovoItem campanhaId={campanhaId} personagemId={personagemId} versao={versao} fechar={()=>abrirNovo(false)}/>}
    </>}
    {erro&&<p className={styles.erro} role="alert">{erro}</p>}
  </div>;
}
