"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { tiposDeDados, limiteDadosPorRolagem } from "../../_compartilhado/tipos-de-dados";
import { BlocoVisual } from "./blocos";
import { catalogo, criarBloco, criarCampo, type Preset } from "./catalogo";
import { salvarModelo } from "./actions";
import { cores, formulaPadrao, modos, nomesCampo, tiposCampo, todosCampos, validarModelo, valoresFicha, type Bloco, type Campo, type Formula, type Modelo, type TipoCampo } from "./modelo";
import styles from "./generico.module.css";

const nomesModo = { soma: "Somar dados", maior: "Maior resultado", menor: "Menor resultado", sucessos: "Contar sucessos" };
function FormulaEditor({ f, campos, alterar }: { f: Formula; campos: Campo[]; alterar: (f: Formula) => void }) {
  return <div className={styles.formula}>
    <div className={styles.duas}>
      <label>Mecânica<select value={f.modo} onChange={e => {
        const modo = e.target.value as Formula["modo"];
        alterar({ ...f, modo, ...(modo === "sucessos" ? { bonus: 0, campos: [] } : {}) });
      }}>{modos.map(m => <option key={m} value={m}>{nomesModo[m]}</option>)}</select></label>
      {f.modo === "sucessos" ? <label>Sucesso a partir de<input type="number" min={1} max={100} value={f.alvo} onChange={e => alterar({...f, alvo: Number(e.target.value)})}/></label>
        : <label>Bônus fixo<input type="number" min={-100000} max={100000} value={f.bonus} onChange={e => alterar({...f, bonus: Number(e.target.value)})}/></label>}
    </div>
    <label>Dados ({f.dados.length}/{limiteDadosPorRolagem})</label>
    <div className={styles.dados}>
      {f.dados.map((d,i) => <div key={i} className={styles.dadoConfigurado}>
        <select aria-label={`Dado ${i+1}`} value={d} onChange={e => alterar({...f, dados: f.dados.map((n,j)=>j===i ? Number(e.target.value) as Formula["dados"][number] : n)})}>
          {tiposDeDados.map(n => <option key={n} value={n}>d{n}</option>)}
        </select>
        <button type="button" disabled={f.dados.length===1} aria-label={`Remover dado ${i+1}`} onClick={()=>alterar({...f,dados:f.dados.filter((_,j)=>j!==i)})}>×</button>
      </div>)}
      <button type="button" disabled={f.dados.length >= limiteDadosPorRolagem} onClick={()=>alterar({...f,dados:[...f.dados,20]})}>+ Dado</button>
    </div>
    {f.modo !== "sucessos" && <fieldset className={styles.referencias}><legend>Somar modificadores da ficha</legend>
      {campos.length ? campos.map(c => <label key={c.id}><input type="checkbox" checked={f.campos.includes(c.id)} onChange={e=>alterar({...f,campos:e.target.checked?[...f.campos,c.id]:f.campos.filter(id=>id!==c.id)})}/>{c.titulo}{c.tipo==="recurso"?" (atual)":""}</label>) : <small>Crie um campo numérico ou recurso para vinculá-lo.</small>}
    </fieldset>}
    <p className={styles.expressao}>{nomesModo[f.modo]} · {f.dados.map(n=>"d"+n).join(" + ")}{f.modo==="sucessos"?` · ≥ ${f.alvo}`: ` ${f.bonus>=0?"+":"−"} ${Math.abs(f.bonus)}${f.campos.map(id=>" + "+(campos.find(c=>c.id===id)?.titulo??"?")).join("")}`}</p>
  </div>;
}

function ConfigurarBloco({ bloco, modelo, alterar, salvar, voltar, erro }: {
  bloco: Bloco; modelo: Modelo; alterar: (b: Bloco) => void; salvar: () => void; voltar: () => void; erro: string;
}) {
  const campos = [...todosCampos(modelo).filter(c => !modelo.blocos.find(b => b.id===bloco.id)?.campos.some(f=>f.id===c.id)), ...bloco.campos];
  const numeros = campos.filter(c => c.tipo==="numero" || c.tipo==="recurso");
  const [tipo, setTipo] = useState<TipoCampo>("texto");
  function trocarCampo(id: string, c: Partial<Campo>) { alterar({...bloco,campos:bloco.campos.map(f=>f.id===id?{...f,...c}:f)}); }
  return <div className={styles.configuracao}>
    <section className={styles.configCampos}>
      <div className={styles.duas}>
        <label>Título do bloco<input maxLength={100} value={bloco.titulo} onChange={e=>alterar({...bloco,titulo:e.target.value})}/></label>
        <label>Cor<select value={bloco.cor} onChange={e=>alterar({...bloco,cor:e.target.value as Bloco["cor"]})}>{cores.map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}</select></label>
      </div>
      <div className={styles.duas}>
        <label>Colunas internas<select value={bloco.colunas} onChange={e=>alterar({...bloco,colunas:Number(e.target.value)})}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
        <label className={styles.check}><input type="checkbox" checked={bloco.recolhivel || bloco.local==="direita"} disabled={bloco.local==="direita"} onChange={e=>alterar({...bloco,recolhivel:e.target.checked})}/> Bloco recolhível</label>
      </div>
      <h3>Campos do bloco</h3>
      {bloco.campos.map((c,i)=><details className={styles.configCampo} key={c.id} open>
        <summary><strong>{c.titulo || "Campo"}</strong><small>{nomesCampo[c.tipo]}</small></summary>
        <div className={styles.configCampoCorpo}>
          <div className={styles.duas}>
            <label>Rótulo<input maxLength={100} value={c.titulo} onChange={e=>trocarCampo(c.id,{titulo:e.target.value})}/></label>
            <div className={styles.controles}>
              <button type="button" disabled={i===0} aria-label="Subir campo" onClick={()=>{const cs=[...bloco.campos];[cs[i-1],cs[i]]=[cs[i],cs[i-1]];alterar({...bloco,campos:cs});}}>↑</button>
              <button type="button" disabled={i===bloco.campos.length-1} aria-label="Descer campo" onClick={()=>{const cs=[...bloco.campos];[cs[i+1],cs[i]]=[cs[i],cs[i+1]];alterar({...bloco,campos:cs});}}>↓</button>
              <button type="button" disabled={bloco.campos.length===1} onClick={()=>alterar({...bloco,campos:bloco.campos.filter(f=>f.id!==c.id)})}>Excluir</button>
            </div>
          </div>
          {(c.tipo==="numero" || c.tipo==="recurso") && <label>Cor do campo<select value={c.cor ?? ""} onChange={e=>trocarCampo(c.id,{cor:(e.target.value || undefined) as Campo["cor"]})}><option value="">Herdar do bloco</option>{cores.map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}</select></label>}
          {c.tipo==="numero" && <label>Valor inicial<input type="number" min={-100000} max={100000} value={c.numero} onChange={e=>trocarCampo(c.id,{numero:Number(e.target.value)})}/></label>}
          {c.tipo==="recurso" && <div className={styles.duas}><label>Atual<input type="number" min={0} max={c.maximo} value={c.numero} onChange={e=>trocarCampo(c.id,{numero:Number(e.target.value)})}/></label>
            <label>Máximo<input type="number" min={0} max={100000} value={c.maximo} onChange={e=>trocarCampo(c.id,{maximo:Number(e.target.value)})}/></label></div>}
          {c.tipo==="texto" || c.tipo==="longo" ? <label>Texto inicial<textarea rows={c.tipo==="longo"?4:2} maxLength={c.tipo==="longo"?8000:500} value={c.inicial} onChange={e=>trocarCampo(c.id,{inicial:e.target.value})}/></label> : null}
          {c.tipo==="selecao" || c.tipo==="tabela" ? <label>{c.tipo==="selecao"?"Opções (uma por linha)":"Colunas (uma por linha)"}<textarea rows={4} value={c.opcoes.join("\n")} onChange={e=>trocarCampo(c.id,{opcoes:e.target.value.split("\n")})}/></label>:null}
          {c.tipo==="selecao" && <label>Opção inicial<select value={c.inicial} onChange={e=>trocarCampo(c.id,{inicial:e.target.value})}><option value="">Nenhuma</option>{c.opcoes.filter(Boolean).map((o,i)=><option key={i}>{o}</option>)}</select></label>}
          {c.tipo!=="nome" && c.tipo!=="retrato" && <label className={styles.check}><input type="checkbox" disabled={c.tipo==="rolagem"} checked={!!c.formula} onChange={e=>trocarCampo(c.id,{formula:e.target.checked?{...formulaPadrao}:null})}/> Habilitar rolagem de dados</label>}
          {c.formula && <FormulaEditor f={c.formula} campos={numeros} alterar={formula=>trocarCampo(c.id,{formula})}/>}
        </div>
      </details>)}
      <div className={styles.adicionarCampo}>
        <select aria-label="Tipo de novo campo" value={tipo} onChange={e=>setTipo(e.target.value as TipoCampo)}>{tiposCampo.map(t=><option key={t} value={t}>{nomesCampo[t]}</option>)}</select>
        <button type="button" disabled={bloco.campos.length>=30} onClick={()=>alterar({...bloco,campos:[...bloco.campos,criarCampo(tipo,nomesCampo[tipo])]})}>+ Campo</button>
      </div>
    </section>
    <aside className={styles.configPrevia}>
      <h3>Prévia do bloco</h3>
      <BlocoVisual bloco={bloco} props={{valores:{},nome:"Personagem",previa:true}}/>
      <p className={styles.muted}>Os jogadores poderão preencher os valores e usar as rolagens configuradas.</p>
      {erro && <p className={styles.erro} role="alert">{erro}</p>}
      <button type="button" className={styles.primario} onClick={salvar}>Confirmar bloco</button>
      <button type="button" onClick={voltar}>Cancelar</button>
    </aside>
  </div>;
}

function limparReferencias(modelo: Modelo): Modelo {
  const numericos = new Set(todosCampos(modelo).filter(c=>c.tipo==="numero"||c.tipo==="recurso").map(c=>c.id));
  return {...modelo,blocos:modelo.blocos.map(b=>({...b,campos:b.campos.map(c=>({...c,
    ...(c.formula ? {formula:{...c.formula,campos:c.formula.campos.filter(id=>numericos.has(id))}}:{}),
  }))}))};
}
export default function EditorGenerico({ campanhaId, campanhaNome, inicial, revisaoInicial, publicadaInicial }: {
  campanhaId: string; campanhaNome: string; inicial: Modelo; revisaoInicial: number; publicadaInicial: number;
}) {
  const [modelo,setModelo] = useState(inicial);
  const [aba,setAba] = useState(inicial.abas[0].id);
  const [revisao,setRevisao] = useState(revisaoInicial);
  const [publicada,setPublicada] = useState(publicadaInicial);
  const [sujo,setSujo] = useState(false);
  const [mensagem,setMensagem] = useState("");
  const [pendente,iniciar] = useTransition();
  const [local,setLocal] = useState("esquerda");
  const [categoria,setCategoria] = useState("Todos");
  const [busca,setBusca] = useState("");
  const [bloco,setBloco] = useState<Bloco|null>(null);
  const [erroBloco,setErroBloco] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);
  const caminho = `/dashboard/campanhas/${campanhaId}`;
  function modificar(m: Modelo) { setModelo(m);setSujo(true);setMensagem(""); }
  function abrir(l: string, b?: Bloco) {
    setLocal(l);setBloco(b?structuredClone(b):null);setErroBloco("");setBusca("");setCategoria("Todos");
    dialogo.current?.showModal();
  }
  function confirmar() {
    if (!bloco) return;
    const ajustado = {...bloco,campos:bloco.campos.map(c=>({...c,titulo:c.titulo.trim(),opcoes:[...new Set(c.opcoes.map(o=>o.trim()).filter(Boolean))]}))};
    const existe = modelo.blocos.some(b=>b.id===bloco.id);
    const novo = limparReferencias({...modelo,blocos:existe?modelo.blocos.map(b=>b.id===bloco.id?ajustado:b):[...modelo.blocos,ajustado]});
    // O link é validado no salvamento geral, para permitir a configuração de blocos enquanto ele está sendo digitado.
    if (!validarModelo({...novo,link:""},false)) { setErroBloco("Revise os campos, títulos, valores e opções. Só é permitido um nome e um retrato por modelo.");return; }
    modificar(novo);dialogo.current?.close();
  }
  function mover(b: Bloco, direcao: number) {
    const vizinhos=modelo.blocos.filter(x=>x.local===b.local);
    const pos=vizinhos.findIndex(x=>x.id===b.id);
    const outro=vizinhos[pos+direcao];
    if (!outro) return;
    const bs=[...modelo.blocos];
    const i=bs.findIndex(x=>x.id===b.id), j=bs.findIndex(x=>x.id===outro.id);
    [bs[i],bs[j]]=[bs[j],bs[i]];
    modificar({...modelo,blocos:bs});
  }
  function salvar(publicar: boolean) {
    setMensagem("");
    iniciar(async()=>{
      try {
        const r=await salvarModelo(campanhaId,revisao,modelo,publicar);
        if ("erro" in r) {setMensagem(r.erro??"Não foi possível salvar.");return;}
        setRevisao(r.revisao);setModelo(r.modelo);setSujo(false);
        if(publicar)setPublicada(r.modelo.versao);
        setMensagem(publicar?"Modelo publicado. Os convites estão liberados.":"Rascunho salvo.");
      } catch {setMensagem("Não foi possível salvar o modelo. Tente novamente.");}
    });
  }
  const locais = [{id:"esquerda",titulo:"Coluna esquerda"},{id:"direita",titulo:"Coluna direita"},...modelo.abas.map(a=>({id:a.id,titulo:"Aba · "+a.titulo}))];
  const preview = { valores: valoresFicha(modelo,null), nome:"Personagem", previa:true };
  function duplicar(b: Bloco) {
    const campos = b.campos.filter(c => c.tipo !== "nome" && c.tipo !== "retrato");
    if (!campos.length) return;
    const ids = new Map(campos.map(c => [c.id, crypto.randomUUID()]));
    const copia = {...b, id:crypto.randomUUID(), titulo:(b.titulo + " (cópia)").slice(0,100),
      campos:campos.map(c => ({...c,id:ids.get(c.id)!,formula:c.formula ? {...c.formula,campos:c.formula.campos.map(id => ids.get(id) ?? id)} : null}))};
    const novo = {...modelo,blocos:[...modelo.blocos,copia]};
    if (!validarModelo({...novo,link:""},false)) {setMensagem("Limite de campos ou blocos atingido.");return;}
    modificar(novo);
  }
  function deslocarAba(delta: number) {
    const abas = [...modelo.abas], i=abas.findIndex(a=>a.id===aba), j=i+delta;
    if(j<0 || j>=abas.length)return;
    [abas[i],abas[j]]=[abas[j],abas[i]];modificar({...modelo,abas});
  }
  function coluna(l: string) {
    const bs=modelo.blocos.filter(b=>b.local===l);
    return <>
      {bs.map((b,i)=><BlocoVisual key={b.id} bloco={b} props={preview} controles={<div className={styles.blocoControles}>
        <button type="button" onClick={()=>abrir(l,b)}>Configurar</button>
        <button type="button" disabled={modelo.blocos.length>=80 || !b.campos.some(c=>c.tipo!=="nome"&&c.tipo!=="retrato")} title="Duplicar sem nome e retrato" onClick={()=>duplicar(b)}>Duplicar</button>
        <button type="button" disabled={i===0} aria-label="Subir bloco" onClick={()=>mover(b,-1)}>↑</button>
        <button type="button" disabled={i===bs.length-1} aria-label="Descer bloco" onClick={()=>mover(b,1)}>↓</button>
        <select aria-label={`Mover ${b.titulo} para`} value={b.local} onChange={e=>modificar({...modelo,blocos:modelo.blocos.map(x=>x.id===b.id?{...x,local:e.target.value}:x)})}>{locais.map(o=><option key={o.id} value={o.id}>{o.titulo}</option>)}</select>
        <button type="button" onClick={()=>{if(window.confirm(`Excluir "${b.titulo}" do modelo? As referências de rolagem a seus campos serão removidas.`)) modificar(limparReferencias({...modelo,blocos:modelo.blocos.filter(x=>x.id!==b.id)}));}}>Excluir</button>
      </div>}/>)}
      <button className={styles.adicionarBloco} type="button" onClick={()=>abrir(l)} disabled={modelo.blocos.length>=80}><span>+</span> Adicionar bloco</button>
    </>;
  }
  function novaAba() {
    const titulo=window.prompt("Nome da aba");
    if(!titulo?.trim())return;
    const id=crypto.randomUUID();
    modificar({...modelo,abas:[...modelo.abas,{id,titulo:titulo.trim().slice(0,100)}]});setAba(id);
  }
  const atual=modelo.abas.find(a=>a.id===aba)!;
  return <main className={`vtt-ficha vtt-ficha-ampla ${styles.pagina}`}>
    <header className={styles.barraTopo}>
      <Link href={caminho} className="vtt-ficha-voltar" onClick={e=>{if(sujo&&!window.confirm("Sair sem salvar as alterações?"))e.preventDefault();}}>← Voltar à campanha</Link>
      <div className={styles.tituloFicha}><strong>Editor de fichas</strong><small>{campanhaNome} · Sistema Genérico</small></div>
      <span className={styles.status}>{publicada? "Publicado · v"+publicada:"Rascunho · convites bloqueados"}{sujo?" · Alterações pendentes":""}</span>
      <button type="button" disabled={pendente} onClick={()=>salvar(false)}>Salvar rascunho</button>
      <button type="button" className={styles.primario} disabled={pendente} onClick={()=>salvar(true)}>{pendente?"Salvando…":"Salvar modelo e publicar"}</button>
    </header>
    <section inert={pendente} className={styles.editorConfig}>
      <label>Link do sistema (opcional)<input type="url" placeholder="https://..." maxLength={2048} value={modelo.link} onChange={e=>modificar({...modelo,link:e.target.value})}/></label>
      <p>{publicada?"Alterações publicadas entram nas fichas existentes. Os campos com o mesmo identificador preservam seus valores.":"Monte a ficha nos três espaços. Os jogadores só poderão entrar após a publicação."}</p>
    </section>
    {mensagem && <p role="status" className={styles.mensagem} data-sucesso={mensagem.startsWith("Modelo publicado") || mensagem.startsWith("Rascunho salvo")}>{mensagem}</p>}
    <div inert={pendente} className={styles.layout}>
      <aside className={styles.coluna}><h2 className={styles.rotuloColuna}>Esquerda</h2>{coluna("esquerda")}</aside>
      <section className={styles.coluna}>
        <nav className={styles.abas} aria-label="Abas do modelo">
          {modelo.abas.map(a=><button type="button" key={a.id} aria-pressed={aba===a.id} onClick={()=>setAba(a.id)}>{a.titulo}</button>)}
          <button type="button" disabled={modelo.abas.length>=16} onClick={novaAba}>+ Aba</button>
        </nav>
        <div className={styles.controles}>
          <button type="button" onClick={()=>{const nome=window.prompt("Nome da aba",atual.titulo);if(nome?.trim())modificar({...modelo,abas:modelo.abas.map(a=>a.id===aba?{...a,titulo:nome.trim().slice(0,100)}:a)});}}>Renomear aba</button>
          <button type="button" aria-label="Mover aba para a esquerda" disabled={modelo.abas[0].id===aba} onClick={()=>deslocarAba(-1)}>←</button>
          <button type="button" aria-label="Mover aba para a direita" disabled={modelo.abas.at(-1)?.id===aba} onClick={()=>deslocarAba(1)}>→</button>
          <button type="button" disabled={modelo.abas.length===1} onClick={()=>{if(!window.confirm("Excluir esta aba e seus blocos?"))return;const abas=modelo.abas.filter(a=>a.id!==aba);modificar(limparReferencias({...modelo,abas,blocos:modelo.blocos.filter(b=>b.local!==aba)}));setAba(abas[0].id);}}>Excluir aba</button>
        </div>
        {coluna(aba)}
      </section>
      <aside className={styles.coluna}><h2 className={styles.rotuloColuna}>Direita · cards</h2>{coluna("direita")}</aside>
    </div>
    <dialog ref={dialogo} className={styles.dialogo} aria-label={bloco?"Configurar bloco":"Catálogo de blocos"}>
      <header className={styles.modalTopo}><h2>{bloco?"Configurar bloco":"Catálogo de blocos"}</h2><button type="button" onClick={()=>dialogo.current?.close()}>Fechar ×</button></header>
      {bloco ? <ConfigurarBloco key={bloco.id} bloco={bloco} modelo={modelo} alterar={setBloco} salvar={confirmar} voltar={()=>dialogo.current?.close()} erro={erroBloco}/>
      : <div className={styles.catalogo}>
        <input type="search" aria-label="Buscar bloco" placeholder="Buscar por retrato, atributos, recursos..." value={busca} onChange={e=>setBusca(e.target.value)}/>
        <nav className={styles.abas} aria-label="Categorias do catálogo">{["Todos","Identidade","Testes","Recursos","Conteúdo"].map(c=><button key={c} type="button" aria-pressed={categoria===c} onClick={()=>setCategoria(c)}>{c}</button>)}</nav>
        <div className={styles.catalogoGrade}>{catalogo.filter(c=>(categoria==="Todos"||c.categoria===categoria)&&`${c.nome} ${c.descricao}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"))).map(c=><button className={styles.catalogoCard} type="button" key={c.id} onClick={()=>{setErroBloco("");setBloco(criarBloco(c.id as Preset,local));}}>
          <span className={styles.simbolo}>{c.simbolo}</span><strong>{c.nome}</strong><small>{c.descricao}</small></button>)}</div>
      </div>}
    </dialog>
  </main>;
}
