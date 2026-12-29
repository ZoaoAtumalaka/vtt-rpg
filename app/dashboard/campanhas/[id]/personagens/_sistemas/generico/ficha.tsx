"use client";
import Image from "next/image";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useTransition } from "react";
import { comprimirRetrato } from "@/lib/comprimir-retrato";
import { urlRetrato, lerIdRetrato } from "@/lib/retrato-personagem";
import { HistoricoTestes, MesaTestes } from "../../_compartilhado/mesa-testes";
import { CadernoDupla, MarcaCaderno } from "../../_compartilhado/caderno-criacao";
import TemaFicha, { FundoFicha } from "../../_compartilhado/tema-ficha";
import { BlocoVisual, type CamposProps } from "./blocos";
import { ajustarRecursoGenerico, salvarFichaGenerica } from "./actions";
import { calcularCampos, validarValores, lerFichaGenerica, todosCampos, valoresFicha, type Modelo } from "./modelo";
import styles from "./generico.module.css";

type Props = {
  campanhaId: string; campanhaNome: string; modelo: Modelo;
  personagem?: { id: string; nome: string; dados: unknown }; encerrada?: boolean; mestre?: boolean;
};
function CorpoFicha({ campanhaId, campanhaNome, modelo, personagem, encerrada, mestre, aba: abaEscolhida, setAba }: Props & { aba: string; setAba: (id: string) => void }) {
  const router = useRouter();
  const aba = modelo.abas.some(a => a.id === abaEscolhida) ? abaEscolhida : modelo.abas[0].id;
  const [editando, setEditando] = useState(!personagem);
  const [nome, setNome] = useState(personagem?.nome ?? "");
  const [valores, setValores] = useState(() => valoresFicha(modelo, personagem?.dados));
  const [arquivo, guardarArquivo] = useState<File | null>(null);
  const [remover, setRemover] = useState(false);
  const [previa, setPrevia] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const caminho = `/dashboard/campanhas/${campanhaId}`;
  const retratoId = lerIdRetrato(personagem?.dados);
  const retrato = previa ?? (!remover && retratoId && personagem ? urlRetrato(campanhaId, personagem.id, retratoId) : null);
  const temNome = todosCampos(modelo).some(c => c.tipo === "nome");

  function setArquivo(proximo: File | null) {
    guardarArquivo(proximo);
    setPrevia(proximo ? URL.createObjectURL(proximo) : null);
  }
  useEffect(() => () => {
    if (previa) URL.revokeObjectURL(previa);
  }, [previa]);

  function exportar() {
    const arquivo=new Blob([JSON.stringify({formato:"vttetas-ficha-generica",versao:1,nome,modelo,valores:calcularCampos(modelo,valores)},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(arquivo),a=document.createElement("a");a.href=url;a.download="ficha-generica.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importar(file: File) {
    if(file.size>500000){setErro("Arquivo muito grande.");return;}
    try{
      const entrada=JSON.parse(await file.text());
      if(entrada.formato!=="vttetas-ficha-generica"||entrada.versao!==1||typeof entrada.nome!=="string"||!entrada.nome.trim()||entrada.nome.length>100)throw Error();
      const valoresImportados=validarValores(modelo,entrada.valores);
      if(!valoresImportados)throw Error();
      setNome(entrada.nome);setValores(valoresImportados);setEditando(true);setErro("");
    }catch{setErro("Arquivo inválido ou incompatível com o modelo ativo.");}
  }
  function cancelar() {
    setValores(valoresFicha(modelo, personagem?.dados)); setNome(personagem?.nome ?? "");
    setArquivo(null); setRemover(false); setEditando(false); setErro("");
  }
  function salvar() {
    if (!nome.trim()) { setErro("Preencha o nome do personagem."); return; }
    setErro("");
    iniciar(async () => {
      try {
        const form = new FormData();
        form.set("nome", nome); form.set("valores", JSON.stringify(valores)); form.set("modelo", String(modelo.versao));
        form.set("versao", String(lerFichaGenerica(personagem?.dados).versao));
        if (arquivo) form.set("retrato", await comprimirRetrato(arquivo));
        if (remover) form.set("removerRetrato", "1");
        const resposta = await salvarFichaGenerica(campanhaId, personagem?.id ?? null, form);
        if ("erro" in resposta) { setErro(resposta.erro); return; }
        if (!personagem) router.replace(`${caminho}/personagens/${resposta.id}`);
        else { setArquivo(null); setRemover(false); setEditando(false); router.refresh(); }
      } catch { setErro("Não foi possível salvar a ficha. Tente novamente."); }
    });
  }
  function ajustar(id: string, delta: number) {
    if (!personagem) return;
    iniciar(async () => {
      const resposta = await ajustarRecursoGenerico(campanhaId, personagem.id, id, delta);
      if (!resposta) { setErro("Recurso indisponível. Atualize a ficha e tente novamente."); return; }
      setValores(v => ({ ...v, [id]: resposta.recurso }));
      router.refresh();
    });
  }
  const props: CamposProps = { nome, retrato, valores:calcularCampos(modelo,valores), mestre, editando, ocupado,
    alterar: (id, valor) => setValores(v => ({ ...v, [id]: valor })), alterarNome: setNome,
    escolherRetrato: f => { setArquivo(f); setRemover(false); },
    removerRetrato: () => { setArquivo(null); setRemover(true); },
    ajustar: personagem && !encerrada ? ajustar : undefined, podeRolar: Boolean(personagem && !encerrada) };
  const render = (local: string) => modelo.blocos.filter(b => b.local === local).map(b => <BlocoVisual key={b.id} bloco={b} props={props}/>);

  return <main className={`vtt-ficha vtt-ficha-ampla ${styles.pagina} ${!personagem?"vtt-caderno-criacao vtt-caderno-generico":""}`}>
    {personagem && <FundoFicha personagemId={personagem.id}/>}
    <header className={personagem?"vtt-ficha-barra-nova":styles.barraTopo}>
      <Link href={caminho} className="vtt-ficha-logo" aria-label="Voltar à campanha"><Image width={32} height={32} src="/icon.png" alt="VTTETAS"/></Link>
      {personagem && <HistoricoTestes/>}
      {!encerrada && editando && <>
        {personagem && <button type="button" disabled={ocupado} onClick={cancelar}>Cancelar</button>}
        <button type="button" className={styles.primario} disabled={ocupado} onClick={salvar}>{ocupado ? "Salvando…" : "Salvar ficha"}</button>
      </>}
      {personagem && <TemaFicha personagemId={personagem.id}>
        {!encerrada && !editando && <button type="button" disabled={ocupado} onClick={() => setEditando(true)}>Editar ficha</button>}
        <a href={`/dashboard/campanhas/${campanhaId}/personagens/${personagem.id}/exportar`} download>Exportar ficha</a>
        <button type="button" onClick={exportar}>Exportar valores</button>
      </TemaFicha>}
    </header>
    <div className={personagem ? "vtt-ficha-conteudo" : undefined}>
    <div className="vtt-ficha-acoes-secundarias">
      <div className={styles.tituloFicha}><strong>{nome || "Criar personagem"}</strong><small>{campanhaNome} · Sistema Genérico</small></div>
      {modelo.link && <a className={styles.botao} href={modelo.link} target="_blank" rel="noopener noreferrer">Livro do sistema ↗</a>}

      {!encerrada&&editando&&<label className={styles.botao}>Importar ficha<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)void importar(f);}}/></label>}
    </div>
    {erro && <p role="alert" className={styles.erro}>{erro}</p>}
    {editando && !temNome && <label inert={ocupado} className={styles.nomeAvulso}>Nome do personagem<input required maxLength={100} value={nome} onChange={e=>setNome(e.target.value)}/></label>}
    {!personagem ? <div inert={ocupado} className="vtt-caderno-generico-corpo">
      <nav className={styles.abas} aria-label="Abas da ficha">{modelo.abas.map(a => <button key={a.id} type="button" aria-pressed={aba === a.id} onClick={()=>setAba(a.id)}>{a.titulo}</button>)}</nav>
      <CadernoDupla esquerda={<><MarcaCaderno sistema="generico"/>{render("esquerda")}{render("direita")}</>} direita={<><h2>{modelo.abas.find(a=>a.id===aba)?.titulo}</h2>{render(aba)}{!modelo.blocos.some(b=>b.local===aba)&&<p>Nenhum bloco nesta aba.</p>}</>}/>
      <div className="vtt-caderno-navegacao">
        <button type="button" disabled={modelo.abas[0].id===aba} onClick={()=>setAba(modelo.abas[modelo.abas.findIndex(a=>a.id===aba)-1].id)}>← Anterior</button>
        {modelo.abas.at(-1)?.id===aba?<button type="button" disabled={ocupado} onClick={salvar}>Criar personagem</button>:<button type="button" onClick={()=>setAba(modelo.abas[modelo.abas.findIndex(a=>a.id===aba)+1].id)}>Próxima →</button>}
      </div>
    </div> : <div inert={ocupado} className={styles.layout} data-sem-esquerda={!modelo.blocos.some(b => b.local==="esquerda")} data-sem-direita={!modelo.blocos.some(b => b.local==="direita")}>
      {modelo.blocos.some(b => b.local==="esquerda") && <aside className={styles.coluna}>{render("esquerda")}</aside>}
      <section className={styles.coluna}>
        <nav className={styles.abas} aria-label="Abas da ficha">{modelo.abas.map(a => <button key={a.id} type="button" aria-pressed={aba === a.id} onClick={()=>setAba(a.id)}>{a.titulo}</button>)}</nav>
        {render(aba)}
        {!modelo.blocos.some(b => b.local===aba) && <p className={styles.vazio}>Nenhum bloco nesta aba.</p>}
      </section>
      {modelo.blocos.some(b => b.local==="direita") && <aside className={styles.coluna}>{render("direita")}</aside>}
    </div>}
    </div>
  </main>;
}
export default function FichaGenerica(props: Props) {
  const [aba, setAba] = useState(props.modelo.abas[0].id);
  return props.personagem ? <MesaTestes campanhaId={props.campanhaId} personagemId={props.personagem.id}
    temaPersonagemId={props.personagem.id} sistema="Generico" dadosLivres={!props.encerrada} dadosFlutuantes={!props.encerrada}>
    <CorpoFicha key={`${props.personagem.id}-${lerFichaGenerica(props.personagem.dados).versao}-${props.modelo.versao}`} {...props} aba={aba} setAba={setAba}/>
  </MesaTestes> : <CorpoFicha {...props} aba={aba} setAba={setAba}/>;
}
