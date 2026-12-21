"use client";
import { useActionState } from "react";
import { salvarFichaYacidia } from "./actions";
import { classes, pericias } from "./dados";
import { escolhasProximoNivel, feitosDaFicha, feitosNecessarios, lerProgresso, metaFuncao, podeRegistrarFeito, podeSubir, pontosFeitos } from "./progressao";
import styles from "./yacidia.module.css";

export default function PainelProgressao({ campanhaId, personagemId, ficha, versao, mestre }: { campanhaId:string; personagemId:string; ficha:Record<string,string>; versao:string; mestre:boolean }) {
  const [erro, acao, pendente] = useActionState(salvarFichaYacidia.bind(null,campanhaId,personagemId),null);
  const p=lerProgresso(ficha), tabela=feitosDaFicha(ficha), meta=feitosNecessarios(ficha), pontos=pontosFeitos(ficha,p);
  const nivel=Number(ficha.Nível || 1), escolha=escolhasProximoNivel(ficha);
  const disponiveis=pericias.filter(([nome])=>Number(ficha[nome] || 0)<12);
  const campos=<><input type="hidden" name="edicao" value="progressao"/><input type="hidden" name="versao" value={versao}/></>;
  return <section className="vtt-ficha-painel">
    <h2>Progressão e Legado</h2>
    <p>{ficha.Legado || "Sem legado"} · Nível {nivel} / 10 · Sessão {p.sessao}</p>
    {ficha["Segunda classe"] && <p>{ficha.Classe} {Math.min(5,nivel)} / {ficha["Segunda classe"]} {Math.max(0,nivel-5)}</p>}
    <div className={styles.beneficios}><strong>Meta de {ficha.Função || "função"}</strong><p>{metaFuncao(ficha)}</p><p>{p.meta ? "Cumprida" : "Pendente"}</p></div>
    {meta>0 && <><p>Feitos: {pontos} / {meta}</p><progress max={meta} value={Math.min(meta,pontos)} /></>}
    {mestre && <form action={acao} className={styles.linhaAcoes}>{campos}
      {nivel===1 && !Number(ficha["Vida máxima"]) && <button name="operacao" value="vidaInicial" disabled={pendente}>Rolar Vida inicial (ficha antiga)</button>}
      <button name="operacao" value="meta" disabled={pendente}>{p.meta?"Desmarcar meta":"Confirmar meta"}</button>
      <button name="operacao" value="sessao" disabled={pendente}>Iniciar próxima sessão</button>
    </form>}
    {!!tabela.length && <details className={styles.painelInterno}><summary>Tabela de feitos ({tabela.length})</summary>
      {tabela.map((feito,i)=>{
        const realizados=p.feitos.filter(f=>f.indice===i);
        return <div className={styles.feito} key={i}><p>{feito.texto} <strong>· {feito.peso} {feito.peso===1?"feito":"feitos"}</strong>{realizados.length>0&&<small> · Registrado {realizados.length}×</small>}</p>
          {mestre && <form action={acao}>{campos}<input type="hidden" name="feito" value={i}/>
            <button name="operacao" value="feito" disabled={pendente || !podeRegistrarFeito(ficha,i,p)}>Registrar</button>
            {realizados.some(f=>f.sessao===p.sessao)&&<button name="operacao" value="desfazer" disabled={pendente}>Desfazer</button>}
          </form>}
        </div>;
      })}
    </details>}
    {mestre && nivel===3 && !ficha["Segunda classe"] && ficha.Classe && <form action={acao} className={styles.painelInterno}>{campos}
      <label>Multiclasse (opcional; 5 níveis por classe)
        <select name="segunda" required><option value="">Escolher classe</option>{classes.filter(c=>c!==ficha.Classe && (c!=="Mestre de feitiços"||ficha["Tipo de técnica"]==="Técnica de assinatura")).map(c=><option key={c}>{c}</option>)}</select>
      </label>
      <button name="operacao" value="multiclasse" disabled={pendente}>Confirmar segunda classe</button>
    </form>}
    {nivel>=10 ? <p>Nível máximo atingido.</p> : mestre && podeSubir(ficha) ? <form action={acao} className={styles.painelInterno}>{campos}
      <h3>Subir para nível {nivel+1} · {escolha.classe || "Sem classe"} {escolha.nivel}</h3>
      <p>Escolha {Math.min(escolha.pericias,disponiveis.length)} perícias diferentes para aumentar a maestria.</p>
      <div className={styles.grade}>{disponiveis.map(([n])=><label key={n}><input type="checkbox" name="maestria" value={n}/> {n}</label>)}</div>
      {!!escolha.atributosEscolha.length&&<label>Atributo +2<select required name="atributo">{escolha.atributosEscolha.map(n=><option key={n}>{n}</option>)}</select></label>}
      <button name="operacao" value="subir" disabled={pendente}>Aprovar e rolar Vida</button>
    </form> : <p>{p.ultimaSubida===p.sessao?"Já subiu um nível nesta sessão.":podeSubir(ficha)?"Pronto para aprovação do mestre.":"Aguardando Vida inicial, meta e feitos necessários."}</p>}
    {erro && <p className={styles.erro} role="alert">{erro}</p>}
  </section>;
}
