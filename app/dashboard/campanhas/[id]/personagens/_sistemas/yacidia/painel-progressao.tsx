"use client";
import { useActionState, useState, type ReactNode } from "react";
import { salvarFichaYacidia } from "./actions";
import { niveisDeClasse, textoClasses } from "./multiclasse";
import { feitosDaFicha, feitosNecessarios, lerProgresso, metaFuncao, podeRegistrarFeito, podeSubir, pontosFeitos, fichaDaTrilha, trilhaPadrao, type Trilha } from "./progressao";
import type { RolagemVida } from "./status";
import type { RolagemVidaNivel } from "./progressao";
import DialogoNivel from "./dialogo-nivel";
import SimboloYacidia from "./simbolo-yacidia";
import styles from "./yacidia.module.css";

type Props = { campanhaId:string; personagemId:string; ficha:Record<string,string>; versao:string; mestre:boolean; editavel:boolean };
const grupos = [{peso:3,nome:"Feitos lendários"},{peso:2,nome:"Feitos maiores"},{peso:1,nome:"Feitos menores"}] as const;

export function BarraProgressao({ ficha }: { ficha: Record<string,string> }) {
  const visao = fichaDaTrilha(ficha, trilhaPadrao(ficha));
  const p = lerProgresso(visao), nivel = Number(ficha.Nível || 1), meta = feitosNecessarios(visao), pontos = pontosFeitos(visao,p);
  const porcentagem = nivel>=10 || meta===0 ? 100 : Math.min(100,pontos/meta*100);
  return <div className={styles.xp}>
    <div className={styles.xpLegenda}><strong>{nivel>=10?"Nível máximo":`Rumo ao nível ${nivel+1}`}</strong><span>{nivel>=10?"10 / 10":meta===0?"Feitos dispensados":`${pontos} / ${meta} XP`}</span></div>
    <div className={styles.xpTrilha} role="progressbar" aria-label="Experiência de legado" aria-valuemin={0} aria-valuemax={meta||1} aria-valuenow={meta?Math.min(meta,pontos):1}><span style={{width:`${porcentagem}%`}}/></div>
  </div>;
}

export function MissoesFixadas({ campanhaId, personagemId, ficha, versao, editavel }: Omit<Props,"mestre">) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const trilhas: Trilha[] = niveisDeClasse(ficha).nivel2 ? [1,2] : [1];
  const fixados = trilhas.flatMap(trilha => {
    const visao=fichaDaTrilha(ficha,trilha), p=lerProgresso(visao), tabela=feitosDaFicha(visao);
    return p.fixados.filter(i=>podeRegistrarFeito(visao,i,p)).map(i=>({trilha,i,feito:tabela[i]}));
  });
  if(!fixados.length)return null;
  return <section className={styles.missoesFixadas} aria-label="Missões fixadas">
    <header><SimboloYacidia nome="pin"/><strong>Missões em andamento</strong><small>{fixados.length}</small></header>
    {fixados.map(({trilha,i,feito})=><div className={styles.missaoFixada} key={trilha+"-"+i}>
      <span className={styles.pontosMissao} data-peso={feito.peso}>+{feito.peso} XP</span><p>{feito.texto}</p>
      {editavel&&<form action={acao} className={styles.acoesMissao}><input type="hidden" name="edicao" value="progressao"/><input type="hidden" name="versao" value={versao}/><input type="hidden" name="feito" value={i}/><input type="hidden" name="trilha" value={trilha}/>
        <button className={styles.secundario} name="operacao" value="desfixar" disabled={pendente}>Desfixar</button>
        <button className={styles.primario} name="operacao" value="feito" disabled={pendente}>Concluir</button>
      </form>}
    </div>)}
    {erro&&<p role="alert" className={styles.erro}>{erro}</p>}
  </section>;
}

export default function PainelProgressao({ campanhaId, personagemId, ficha, versao, mestre, editavel }: Props) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const [modal,definirModal]=useState<{ficha:Record<string,string>;versao:string;trilha:Trilha}|null>(null);
  const p=lerProgresso(ficha);
  const nivel=Number(ficha.Nível || 1);
  const {nivel1,nivel2}=niveisDeClasse(ficha);
  const multiclasse=!!ficha["Segunda classe"];
  const campos=<><input type="hidden" name="edicao" value="progressao"/><input type="hidden" name="versao" value={versao}/></>;
  const trilhas: Trilha[] = multiclasse ? [1,2] : [1];
  let ultimaVida: (RolagemVida & Partial<RolagemVidaNivel>) | null = null;
  try { const registro = JSON.parse(ficha["Rolagem de Vida"] || "null"); if (registro && Array.isArray(registro.dados) && Number.isFinite(registro.ganho)) ultimaVida = registro; } catch {}
  return <section className={`vtt-ficha-painel ${styles.progressaoPainel}`}>
    <div className={styles.legadoHero}>
      <div className={styles.nivelSelo}><small>Nível</small><strong>{nivel}</strong></div>
      <div><small>{textoClasses(ficha) || "Sem classe"}</small><h2>{ficha.Legado || "Sem legado"}</h2><p>Sessão {p.sessao}</p></div>
    </div>
    <div className={styles.requisitosProgressao}>
      <article data-ok={p.meta}><SimboloYacidia nome={ficha.Função}/><div><small>Meta · {ficha.Função || "Função"}</small><strong>{p.meta?"Cumprida":"Aguardando confirmação"}</strong><p>{metaFuncao(ficha)}</p></div></article>
    </div>
    {mestre && editavel && <form action={acao} className={styles.linhaAcoes}>{campos}
      {nivel===1 && !Number(ficha["Vida máxima"]) && <button name="operacao" value="vidaInicial" disabled={pendente}>Rolar Vida inicial (ficha antiga)</button>}
      <button name="operacao" value="meta" disabled={pendente||nivel>=10}>{p.meta?"Desmarcar meta":"Confirmar meta da função"}</button>
      <button name="operacao" value="sessao" disabled={pendente}>Iniciar próxima sessão</button>
    </form>}
    {nivel>=10 ? <div className={styles.avisoNivel} data-pronto="true">Nível máximo atingido!</div> : p.ultimaSubida===p.sessao && <div className={styles.avisoNivel}>Você já subiu um nível nesta sessão.</div>}
    {nivel===3 && !multiclasse && ficha.Classe && <p className={styles.notaMagia}>No nível 3, ao subir de nível você escolhe entre continuar em {ficha.Classe} ou começar uma segunda classe (máximo de 5 níveis em cada).</p>}
    {modal&&<DialogoNivel campanhaId={campanhaId} personagemId={personagemId} ficha={modal.ficha} versao={modal.versao} trilha={modal.trilha} fechar={()=>definirModal(null)}/>}
    {ultimaVida && <details className={styles.painelInterno}><summary>Última rolagem de Vida · +{ultimaVida.ganho}</summary>
      <p className={styles.notaMagia}>{[...ultimaVida.dados,...(ultimaVida.dadosExtras||[])].map(d => `d${d.faces}: ${d.valor}`).join(" · ")} · Resiliência {ultimaVida.resiliencia >= 0 ? "+" : ""}{ultimaVida.resiliencia} · Classe +{ultimaVida.classe}{!!ultimaVida.extra && <> · Extra fixo +{ultimaVida.extra-(ultimaVida.dadosExtras||[]).reduce((n,d)=>n+d.valor,0)}</>}</p>
    </details>}
    {erro && <p className={styles.erro} role="alert">{erro}</p>}
    {trilhas.map(trilha => {
      const classe = trilha===2 ? ficha["Segunda classe"] : ficha.Classe;
      const nivelClasse = trilha===2 ? nivel2 : nivel1;
      return <Missoes key={trilha} trilha={trilha} ficha={ficha} titulo={multiclasse ? `Legado de ${classe} · Nível ${nivelClasse} / 5` : "Missões do legado"}
        acao={acao} pendente={pendente} campos={campos} editavel={editavel}
        subir={editavel && podeSubir(ficha,trilha) ? ()=>definirModal({ficha:{...ficha},versao,trilha}) : undefined}/>;
    })}
  </section>;
}

function Missoes({ trilha, ficha, titulo, acao, pendente, campos, editavel, subir }: {
  trilha: Trilha; ficha: Record<string,string>; titulo: string; acao: (dados: FormData) => void; pendente: boolean;
  campos: ReactNode; editavel: boolean; subir?: () => void;
}) {
  const [filtro, definirFiltro] = useState<"todos"|"pendentes"|"concluidos">("todos");
  // Antes de começar a segunda classe, a trilha 2 ainda não existe: mostramos o que já está salvo.
  const visao=fichaDaTrilha(ficha,trilha);
  const p=lerProgresso(visao), tabela=feitosDaFicha(visao), meta=feitosNecessarios(visao), pontos=pontosFeitos(visao,p);
  const ativa = trilha===1 || niveisDeClasse(ficha).nivel2 > 0;
  const disponivel=(i:number)=>ativa && podeRegistrarFeito(visao,i,p);
  const concluido=(i:number)=>p.feitos.some(f=>f.indice===i);
  const contagemPendentes=tabela.filter((_,i)=>disponivel(i)).length;
  const contagemConcluidos=tabela.filter((_,i)=>concluido(i)).length;
  return <>
    <header className={styles.missoesCabecalho}><h2>{titulo}</h2><small>{visao.Legado || "Sem legado"} · {meta===0?"Feitos dispensados neste nível":`${pontos} / ${meta} XP`}</small></header>
    {subir && <button type="button" className={styles.vidaRolar} disabled={pendente} onClick={subir}>Subir de nível</button>}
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
              {editavel&&<form action={acao} className={styles.acoesMissao}>{campos}<input type="hidden" name="feito" value={i}/><input type="hidden" name="trilha" value={trilha}/>
                {livre&&<><button className={styles.secundario} name="operacao" value={fixada?"desfixar":"fixar"} disabled={pendente||!fixada&&p.fixados.length>=2}>{fixada?"Desfixar":"Fixar"}</button><button className={styles.primario} name="operacao" value="feito" disabled={pendente}>Concluir</button></>}
                {realizados.some(f=>f.sessao===p.sessao)&&<button className={styles.secundario} name="operacao" value="desfazer" disabled={pendente}>Desfazer</button>}
              </form>}
            </article>;
          })}
        </div>;
      })}
      {(filtro==="pendentes"&&!contagemPendentes||filtro==="concluidos"&&!contagemConcluidos)&&<p className={styles.magiaVazio}>Nenhuma missão nesta categoria.</p>}
    </> : <p className={styles.magiaVazio}>Este legado ainda não possui missões cadastradas.</p>}
  </>;
}
