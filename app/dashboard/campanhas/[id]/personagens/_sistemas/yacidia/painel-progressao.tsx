"use client";
import { useActionState, useState } from "react";
import { salvarFichaYacidia } from "./actions";
import { classes } from "./dados";
import { feitosDaFicha, feitosNecessarios, lerProgresso, metaFuncao, podeRegistrarFeito, podeSubir, pontosFeitos } from "./progressao";
import type { RolagemVida } from "./status";
import type { RolagemVidaNivel } from "./progressao";
import DialogoNivel from "./dialogo-nivel";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

type Props = { campanhaId:string; personagemId:string; ficha:Record<string,string>; versao:string; mestre:boolean; editavel:boolean };
const grupos = [{peso:3,nome:"Feitos lendários"},{peso:2,nome:"Feitos maiores"},{peso:1,nome:"Feitos menores"}] as const;

export function BarraProgressao({ ficha }: { ficha: Record<string,string> }) {
  const p = lerProgresso(ficha), nivel = Number(ficha.Nível || 1), meta = feitosNecessarios(ficha), pontos = pontosFeitos(ficha,p);
  const porcentagem = nivel>=10 || meta===0 ? 100 : Math.min(100,pontos/meta*100);
  return <div className={styles.xp}>
    <div className={styles.xpLegenda}><strong>{nivel>=10?"Nível máximo":`Rumo ao nível ${nivel+1}`}</strong><span>{nivel>=10?"10 / 10":meta===0?"Feitos dispensados":`${pontos} / ${meta} XP`}</span></div>
    <div className={styles.xpTrilha} role="progressbar" aria-label="Experiência de legado" aria-valuemin={0} aria-valuemax={meta||1} aria-valuenow={meta?Math.min(meta,pontos):1}><span style={{width:`${porcentagem}%`}}/></div>
  </div>;
}

export function MissoesFixadas({ campanhaId, personagemId, ficha, versao, editavel }: Omit<Props,"mestre">) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const p=lerProgresso(ficha), tabela=feitosDaFicha(ficha);
  const fixados=p.fixados.filter(i=>podeRegistrarFeito(ficha,i,p));
  if(!fixados.length)return null;
  return <section className={styles.missoesFixadas} aria-label="Missões fixadas">
    <header><SimboloYacidia nome="pin"/><strong>Missões em andamento</strong><small>{fixados.length}/2</small></header>
    {fixados.map(i=><div className={styles.missaoFixada} key={i}>
      <span className={styles.pontosMissao} data-peso={tabela[i].peso}>+{tabela[i].peso} XP</span><p>{tabela[i].texto}</p>
      {editavel&&<form action={acao} className={styles.acoesMissao}><input type="hidden" name="edicao" value="progressao"/><input type="hidden" name="versao" value={versao}/><input type="hidden" name="feito" value={i}/>
        <button className={styles.secundario} name="operacao" value="desfixar" disabled={pendente}>Desfixar</button>
        <button className={styles.primario} name="operacao" value="feito" disabled={pendente}>Concluir</button>
      </form>}
    </div>)}
    {erro&&<p role="alert" className={styles.erro}>{erro}</p>}
  </section>;
}

export default function PainelProgressao({ campanhaId, personagemId, ficha, versao, mestre, editavel }: Props) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const [modal,definirModal]=useState<{ficha:Record<string,string>;versao:string}|null>(null);
  const [filtro, definirFiltro] = useState<"todos"|"pendentes"|"concluidos">("todos");
  const p=lerProgresso(ficha), tabela=feitosDaFicha(ficha), meta=feitosNecessarios(ficha), pontos=pontosFeitos(ficha,p);
  const nivel=Number(ficha.Nível || 1);
  const campos=<><input type="hidden" name="edicao" value="progressao"/><input type="hidden" name="versao" value={versao}/></>;
  const disponivel=(i:number)=>podeRegistrarFeito(ficha,i,p);
  const concluido=(i:number)=>p.feitos.some(f=>f.indice===i);
  const contagemPendentes=tabela.filter((_,i)=>disponivel(i)).length;
  const contagemConcluidos=tabela.filter((_,i)=>concluido(i)).length;
  const subir = podeSubir(ficha);
  let ultimaVida: (RolagemVida & Partial<RolagemVidaNivel>) | null = null;
  try { const registro = JSON.parse(ficha["Rolagem de Vida"] || "null"); if (registro && Array.isArray(registro.dados) && Number.isFinite(registro.ganho)) ultimaVida = registro; } catch {}
  return <section className={`vtt-ficha-painel ${styles.progressaoPainel}`}>
    <div className={styles.legadoHero}>
      <div className={styles.nivelSelo}><small>Nível</small><strong>{nivel}</strong></div>
      <div><small>Legado</small><h2>{ficha.Legado || "Sem legado"}</h2><p>Sessão {p.sessao}{ficha["Segunda classe"] ? ` · ${ficha.Classe} ${Math.min(5,nivel)} / ${ficha["Segunda classe"]} ${Math.max(0,nivel-5)}` : ""}</p><BarraProgressao ficha={ficha}/></div>
    </div>
    <div className={styles.requisitosProgressao}>
      <article data-ok={pontos>=meta}><span>✓</span><div><small>Experiência do legado</small><strong>{meta===0?"Dispensada neste nível":`${pontos} / ${meta} XP`}</strong></div></article>
      <article data-ok={p.meta}><SimboloYacidia nome={ficha.Função}/><div><small>Meta · {ficha.Função || "Função"}</small><strong>{p.meta?"Cumprida":"Aguardando confirmação"}</strong><p>{metaFuncao(ficha)}</p></div></article>
    </div>
    {mestre && editavel && <form action={acao} className={styles.linhaAcoes}>{campos}
      {nivel===1 && !Number(ficha["Vida máxima"]) && <button name="operacao" value="vidaInicial" disabled={pendente}>Rolar Vida inicial (ficha antiga)</button>}
      <button name="operacao" value="meta" disabled={pendente||nivel>=10}>{p.meta?"Desmarcar meta":"Confirmar meta da função"}</button>
      <button name="operacao" value="sessao" disabled={pendente}>Iniciar próxima sessão</button>
    </form>}
    {nivel>=10 ? <div className={styles.avisoNivel} data-pronto="true">Nível máximo atingido!</div> : subir && editavel ? <div className={styles.subidaNivel}>
      <h3><SimboloYacidia nome="trofeu"/> Nível {nivel+1} desbloqueado!</h3>
      <p>Resgate suas recompensas, melhore as maestrias e role os dados de Vida.</p>
      <button type="button" className={styles.vidaRolar} disabled={pendente} onClick={()=>definirModal({ficha:{...ficha},versao})}>Subir de nível</button>
    </div> : <div className={styles.avisoNivel} data-pronto={subir}>{p.ultimaSubida===p.sessao?"Você já subiu um nível nesta sessão.":subir?"Nível desbloqueado.":!Number(ficha["Vida máxima"])?"Aguardando a Vida inicial.":"Complete a experiência e a meta da função para subir de nível."}</div>}
    {modal&&<DialogoNivel campanhaId={campanhaId} personagemId={personagemId} ficha={modal.ficha} versao={modal.versao} fechar={()=>definirModal(null)}/>}
    {mestre && editavel && nivel===3 && !ficha["Segunda classe"] && ficha.Classe && <form action={acao} className={styles.painelInterno}>{campos}
      <label>Multiclasse (opcional; 5 níveis por classe)
        <select name="segunda" required><option value="">Escolher classe</option>{classes.filter(c=>c!==ficha.Classe && (c!=="Mestre de feitiços"||ficha["Tipo de técnica"]==="Técnica de assinatura")).map(c=><option key={c}>{c}</option>)}</select>
      </label>
      <button name="operacao" value="multiclasse" disabled={pendente}>Confirmar segunda classe</button>
    </form>}
    {ultimaVida && <details className={styles.painelInterno}><summary>Última rolagem de Vida · +{ultimaVida.ganho}</summary>
      <p className={styles.notaMagia}>{[...ultimaVida.dados,...(ultimaVida.dadosExtras||[])].map(d => `d${d.faces}: ${d.valor}`).join(" · ")} · Resiliência {ultimaVida.resiliencia >= 0 ? "+" : ""}{ultimaVida.resiliencia} · Classe +{ultimaVida.classe}{!!ultimaVida.extra && <> · Extra fixo +{ultimaVida.extra-(ultimaVida.dadosExtras||[]).reduce((n,d)=>n+d.valor,0)}</>}</p>
    </details>}
    {erro && <p className={styles.erro} role="alert">{erro}</p>}
    <header className={styles.missoesCabecalho}><h2>Missões do legado</h2><small>Fixe até 2 missões para acompanhá-las na ficha.</small></header>
    {tabela.length ? <>
      <div className={styles.filtrosMissao} role="group" aria-label="Filtrar missões">
        {([{id:"todos",label:"Todas",n:tabela.length},{id:"pendentes",label:"Disponíveis",n:contagemPendentes},{id:"concluidos",label:"Concluídas",n:contagemConcluidos}] as const).map(f=><button key={f.id} type="button" aria-pressed={filtro===f.id} onClick={()=>definirFiltro(f.id)}>{f.label} <span>{f.n}</span></button>)}
      </div>
      {grupos.map(({peso,nome})=>{
        const grupo=tabela.map((feito,i)=>({feito,i})).filter(({feito,i})=>feito.peso===peso&&(filtro==="todos"||filtro==="pendentes"&&disponivel(i)||filtro==="concluidos"&&concluido(i)));
        if(!grupo.length)return null;
        return <div key={peso} className={styles.grupoMissoes}><h3>{nome} <span>+{peso} XP por missão · {peso===1?"Uma vez por sessão":"Uma vez por nível"}</span></h3>
          {grupo.map(({feito,i})=>{
            const realizados=p.feitos.filter(f=>f.indice===i), feita=realizados.length>0, livre=disponivel(i), fixada=p.fixados.includes(i);
            return <article key={i} className={styles.missaoCard} data-peso={peso} data-concluida={!livre&&feita} data-fixada={fixada} data-disponivel={livre}>
              <div className={styles.missaoIcone}><SimboloYacidia nome={!livre&&feita?"concluido":peso===3?"trofeu":peso===2?"recompensa":"missao"}/><strong>+{peso}<small> XP</small></strong></div>
              <div className={styles.missaoTexto}><p>{feito.texto}</p><div><small>{fixada?"Fixada":livre?"Disponível":feita?"Concluída":"Indisponível nesta sessão"}{realizados.length>0&&` · ${realizados.length}× realizada`}</small></div></div>
              {editavel&&<form action={acao} className={styles.acoesMissao}>{campos}<input type="hidden" name="feito" value={i}/>
                {livre&&<><button className={styles.secundario} name="operacao" value={fixada?"desfixar":"fixar"} disabled={pendente||!fixada&&p.fixados.length>=2}>{fixada?"Desfixar":"Fixar"}</button><button className={styles.primario} name="operacao" value="feito" disabled={pendente}>Concluir</button></>}
                {realizados.some(f=>f.sessao===p.sessao)&&<button className={styles.secundario} name="operacao" value="desfazer" disabled={pendente}>Desfazer</button>}
              </form>}
            </article>;
          })}
        </div>;
      })}
      {(filtro==="pendentes"&&!contagemPendentes||filtro==="concluidos"&&!contagemConcluidos)&&<p className={styles.magiaVazio}>Nenhuma missão nesta categoria.</p>}
    </> : <p className={styles.magiaVazio}>Este legado ainda não possui missões cadastradas.</p>}
  </section>;
}
