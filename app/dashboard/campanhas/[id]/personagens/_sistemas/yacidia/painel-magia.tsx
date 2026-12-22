"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import { categoriasMagia, custoMagia, dtConjuracao, lerMagias, periciasConjuracao, type Magia } from "./magia";
import { custoBrasa } from "./status";
import styles from "./yacidia.module.css";

function CamposMagia({ magia, inicial, ficha }: { magia?: Magia; inicial: number; ficha: Record<string,string> }) {
  const [custo, setCusto] = useState(String(magia?.custo ?? 0));
  const [modo, setModo] = useState<"fixo" | "percentual">("fixo");
  const [percentual, setPercentual] = useState("");
  const valor = modo === "fixo" ? Number(custo) : Math.ceil(inicial * Number(percentual) / 100);
  const [atributo, setAtributo] = useState<Magia["atributo"]>(magia?.atributo || "Mente");
  const [pericia, setPericia] = useState<Magia["pericia"]>(magia?.pericia || "Arcanismo");
  return <>
    <fieldset className={styles.magiaGrupo}>
      <legend>Identificação</legend>
      <div className={styles.gradeDupla}>
        <label>Nome<input name="nome" maxLength={100} required defaultValue={magia?.nome} placeholder="Nome da habilidade" /></label>
        <label>Categoria<select name="categoria" defaultValue={magia?.categoria || "Outro"}>{categoriasMagia.map(c => <option key={c}>{c}</option>)}</select></label>
      </div>
      <label>Efeito e condições<textarea name="descricao" maxLength={3000} rows={4} defaultValue={magia?.descricao} placeholder="Descreva o que a habilidade faz e suas condições." /></label>
    </fieldset>
    <fieldset className={styles.magiaGrupo}>
      <legend>Conjuração</legend>
      <div className={styles.gradeDupla}>
        <label>Atributo<select name="atributo" value={atributo} onChange={e => setAtributo(e.target.value as Magia["atributo"])}><option>Mente</option><option>Poder</option></select></label>
        <label>Maestria<select name="pericia" value={pericia} onChange={e => setPericia(e.target.value as Magia["pericia"])}>{periciasConjuracao.map(p => <option key={p}>{p}</option>)}</select></label>
      </div>
      <div className={styles.gradeQuatro}>{(["alcance","duracao","acao","dado"] as const).map((k,i) => <label key={k}>{["Alcance","Duração","Ação","Dados"][i]}<input name={k} maxLength={100} defaultValue={magia?.[k]} placeholder={["Ex.: 8 m","Ex.: 2 rodadas","Ex.: 1 ação","Ex.: 2d6"][i]} /></label>)}</div>
      <p className={styles.indicador}>DT de conjuração <strong>{dtConjuracao(ficha, { atributo, pericia })}</strong></p>
    </fieldset>
    <fieldset className={styles.magiaGrupo}>
      <legend>Custo em Brasa</legend>
      {inicial > 0 && <div role="group" aria-label="Forma de calcular o custo" className={styles.segmentos}>
        <button type="button" aria-pressed={modo === "fixo"} onClick={() => setModo("fixo")}>Valor fixo</button>
        <button type="button" aria-pressed={modo === "percentual"} onClick={() => setModo("percentual")}>% da Brasa inicial</button>
      </div>}
      <div className={styles.gradeDupla}>
        {modo === "fixo"
          ? <label>Custo base<input name="custo" type="number" min={0} max={999999} required value={custo} onChange={e => setCusto(e.target.value)} /></label>
          : <label>Percentual de {inicial}<input type="number" min={0} max={100} step="any" required value={percentual} onChange={e => setPercentual(e.target.value)} /><input type="hidden" name="custo" value={valor} /></label>}
        <div className={styles.custoPreview}><small>Custo por uso</small><strong>{Number.isFinite(valor) && valor >= 0 ? custoBrasa(ficha, valor) : "—"} <span>Brasa</span></strong></div>
      </div>
      {ficha.Raça === "Elfo branco" && <small>Redução racial de 50% aplicada automaticamente.</small>}
    </fieldset>
  </>;
}

type Props = { campanhaId: string; personagemId: string; ficha: Record<string,string>; versao: string; editavel: boolean };
function EditorMagia({ campanhaId, personagemId, ficha, versao, magia, fechar }: Omit<Props,"editavel"> & { magia?: Magia; fechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [erro, acao, pendente] = useActionState(async (_estado: string | null, dados: FormData) => {
    const falha = await salvarFichaYacidia(campanhaId, personagemId, null, dados);
    if (!falha) fechar();
    return falha;
  }, null);
  useEffect(() => { const el = dialogo.current; if (el && !el.open) el.showModal(); return () => { if (el?.open) el.close(); }; }, []);
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    startTransition(() => acao(dados));
  }
  return <dialog ref={dialogo} className={styles.magiaDialogo} aria-labelledby="titulo-editor-magia" onCancel={e => { e.preventDefault(); if (!pendente) fechar(); }}>
    <div className={styles.dialogoCabecalho}>
      <h2 id="titulo-editor-magia">{magia ? "Editar habilidade" : "Nova habilidade"}</h2>
      <button type="button" className={styles.secundario} aria-label="Fechar editor" disabled={pendente} onClick={fechar}>✕</button>
    </div>
    <form action={acao} onSubmit={enviar} className={styles.uiForm}>
      <input type="hidden" name="edicao" value="magia" /><input type="hidden" name="versao" value={versao} />
      <input type="hidden" name="operacao" value={magia ? "editar" : "adicionar"} />
      {magia && <input type="hidden" name="magia" value={magia.id} />}
      <CamposMagia magia={magia} ficha={ficha} inicial={Number(ficha["Brasa inicial"] || ficha["Brasa máxima"] || 0)} />
      {erro && <p role="alert" className={styles.erro}>{erro}</p>}
      <div className={styles.dialogoRodape}>
        <button type="button" className={styles.secundario} onClick={fechar} disabled={pendente}>Cancelar</button>
        <button type="submit" className={styles.primario} disabled={pendente}>{pendente ? "Salvando…" : magia ? "Salvar alterações" : "Criar habilidade"}</button>
      </div>
    </form>
  </dialog>;
}

export default function PainelMagia(props: Props) {
  const { campanhaId, personagemId, ficha, versao, editavel } = props;
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const [editor, setEditor] = useState<Magia | "nova" | null>(null);
  const magias = lerMagias(ficha);
  const brasa = Number(ficha["Brasa atual"] || ficha["Brasa máxima"] || 0);
  if (ficha.Raça === "Elfo negro") return <section className="vtt-ficha-painel"><h2>Espírito indomável</h2><p>Sem acesso à Brasa. Uma vez por dia, pode repetir um teste físico falho.</p></section>;
  return <section className={`vtt-ficha-painel ${styles.magiasPainel}`}>
    <header className={styles.magiaCabecalho}>
      <h2>Magias e habilidades</h2>
      {editavel && <button type="button" className={styles.primario} disabled={pendente} onClick={() => setEditor("nova")}>+ Nova habilidade</button>}
    </header>
    <div className={styles.magiaEstatisticas}>
      <div><small>Brasa disponível</small><strong>{brasa.toLocaleString("pt-BR")}</strong></div>
    </div>
    {ficha.Raça === "Elfo branco" && <p className={styles.notaMagia}>Custo de Brasa reduzido pela metade.</p>}
    {!magias.length && <div className={styles.magiaVazio}><strong>Nenhuma habilidade registrada</strong>{editavel && <p>Use “Nova habilidade” para criar magias e definir seus custos.</p>}</div>}
    <div className={styles.listaMagias}>{magias.map(m => {
      const custo = custoMagia(ficha,m);
      return <details className={styles.magiaCard} key={m.id}>
        <summary><div><strong>{m.nome}</strong><small>{m.categoria} · DT {dtConjuracao(ficha,m)}</small></div><span className={styles.magiaCusto}>{custo.toLocaleString("pt-BR")} Brasa</span><span className={styles.chevron} aria-hidden="true">⌄</span></summary>
        <div className={styles.magiaConteudo}>
          {m.descricao && <p className={styles.texto}>{m.descricao}</p>}
          <dl className={styles.magiaProps}>{[["Teste",m.atributo+" / "+m.pericia],["Ação",m.acao],["Alcance",m.alcance],["Duração",m.duracao],["Dados",m.dado]].filter(([,v])=>v).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {editavel && <form action={acao} className={styles.linhaAcoes}>
            <input type="hidden" name="edicao" value="magia" /><input type="hidden" name="versao" value={versao}/><input type="hidden" name="magia" value={m.id}/>
            <button className={styles.primario} name="operacao" value="usar" disabled={pendente || custo > brasa}>{custo > brasa ? "Brasa insuficiente" : `Usar · −${custo} Brasa`}</button>
            <button type="button" className={styles.secundario} disabled={pendente} onClick={() => setEditor(m)}>Editar</button>
            <button className={styles.secundario} name="operacao" value="remover" disabled={pendente} onClick={e => { if (!window.confirm(`Remover “${m.nome}”?`)) e.preventDefault(); }}>Remover</button>
          </form>}
        </div>
      </details>;
    })}</div>
    {erro && <p className={styles.erro} role="alert">{erro}</p>}
    {editor && <EditorMagia {...props} magia={editor === "nova" ? undefined : editor} fechar={() => setEditor(null)} />}
  </section>;
}
