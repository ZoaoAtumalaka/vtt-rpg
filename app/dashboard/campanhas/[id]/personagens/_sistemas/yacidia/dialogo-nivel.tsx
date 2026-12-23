"use client";

import { useEffect, useRef, useState } from "react";
import { subirNivelYacidia } from "./actions";
import { pericias, atributos } from "./dados";
import { baseProximoNivel, escolhasProximoNivel, ganhosProximoNivel, subirNivel, type RolagemVidaNivel } from "./progressao";
import SeletorMaestrias, { nomesElegiveis } from "./seletor-maestrias";
import AnimacaoVida from "./animacao-vida";
import SimboloYacidia from "./simbolo-yacidia";
import { desbloquearSomRolagem, prepararSomRolagem } from "../../_compartilhado/som-rolagens";
import styles from "./yacidia.module.css";

const nomes = pericias.map(([n])=>n);
const camposBonus = [...atributos,"Armadura","Resistência mágica","Movimento","Dano físico","Dano mágico","Força adaptativa"];
function bonus(ficha: Record<string,string>, nova: Record<string,string>) {
  return camposBonus.flatMap(c=>{
    const valor=Number(nova[c]||0)-Number(ficha[c]||0);
    const pendente=Number(nova["Bônus pendente · "+c]||0)-Number(ficha["Bônus pendente · "+c]||0);
    return valor||pendente ? [{nome:c,valor:valor+pendente,pendente:!!pendente}] : [];
  });
}
function textoDado(valor: string) { return Number(valor) ? "d"+valor : "Sem maestria"; }
export default function DialogoNivel({campanhaId,personagemId,ficha,versao,fechar}:{
  campanhaId:string;personagemId:string;ficha:Record<string,string>;versao:string;fechar:()=>void;
}) {
  const ref=useRef<HTMLDialogElement>(null), enviando=useRef(false);
  const e=escolhasProximoNivel(ficha), base=baseProximoNivel(ficha), elegiveis=nomesElegiveis(base);
  const limite=Math.min(e.pericias,elegiveis.length), nivel=Number(ficha.Nível)+1;
  const [escolhidas,definirEscolhidas]=useState<string[]>([]);
  const [atributo,definirAtributo]=useState(e.atributosEscolha[0]||"");
  const [pendente,definirPendente]=useState(false);
  const [salvo,definirSalvo]=useState<{ficha:Record<string,string>;vida:RolagemVidaNivel}|null>(null);
  const [fim,definirFim]=useState(false);
  const [erro,definirErro]=useState("");
  const ganhos=ganhosProximoNivel(ficha);
  // Prévia não sorteia nada: usa 1 em cada dado, só para obter o plano e ganhos fixos.
  let previa: Record<string,string>|null = null;
  let plano: RolagemVidaNivel|null = null;
  try {
    const escolhas = [...escolhidas,...elegiveis.filter(n=>!escolhidas.includes(n))].slice(0,limite);
    previa=subirNivel(ficha,escolhas,nomes,atributo,()=>1);
    plano=JSON.parse(previa["Rolagem de Vida"]);
  } catch {}
  const ganhosStatus=previa?bonus(ficha,previa):[];
  const mudancas=salvo?nomes.filter(n=>Number(salvo.ficha[n]||0)!==Number(ficha[n]||0)):[];
  useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>el?.close();},[]);
  async function confirmar(){
    if(enviando.current||salvo||escolhidas.length!==limite||!plano)return;
    enviando.current=true;definirPendente(true);definirErro("");
    desbloquearSomRolagem();void prepararSomRolagem();
    const dados=new FormData();dados.set("versao",versao);dados.set("atributo",atributo);
    escolhidas.forEach(n=>dados.append("maestria",n));
    try{
      const resultado=await subirNivelYacidia(campanhaId,personagemId,dados);
      if("erro" in resultado){ definirErro(resultado.erro); definirPendente(false); enviando.current=false; return; }
      definirSalvo(resultado);
    }catch{ definirErro("Não foi possível confirmar. Feche e confira o nível antes de tentar de novo."); definirPendente(false); enviando.current=false; }
  }
  const dadosRolados=salvo?[...salvo.vida.dados,...(salvo.vida.dadosExtras||[])]:[];
  const dadosPlano=plano?[...plano.dados,...(plano.dadosExtras||[])]:[];
  const extraFixo=plano?plano.extra-(plano.dadosExtras||[]).reduce((n,d)=>n+d.valor,0):0;
  const animando=!!salvo&&!fim;
  return <dialog ref={ref} className={styles.dialogoNivel} data-concluido={fim} aria-labelledby="titulo-subida" onCancel={evento=>{evento.preventDefault();if(!pendente)fechar();}}>
    <div className={styles.nivelConteudo}>
      <header className={styles.cabecalhoNivel}>
        <SimboloYacidia nome="trofeu"/>
        <small>{fim?"Progressão concluída":"Nível desbloqueado"}</small>
        <h2 id="titulo-subida">Nível {nivel}</h2>
        {e.classe&&<p>{e.classe} · Nível {e.nivel}</p>}
        {!pendente&&<button type="button" className={styles.fecharNivel} onClick={fechar} aria-label="Fechar">×</button>}
      </header>
      {!salvo&&!pendente&&<>
        <section className={styles.recompensaNivel}>
          <h3>Recompensas do nível</h3>
          <div className={styles.ganhosNivel}>
            <article><SimboloYacidia nome="vida"/><div><strong>Vida máxima</strong><p>{dadosPlano.map(d=>"d"+d.faces).join(" + ")} {plano&&<> · Resiliência {plano.resiliencia>=0?"+":""}{plano.resiliencia} · Classe +{plano.classe}{extraFixo>0&&" · Extra +"+extraFixo}</>}</p></div></article>
            <article><SimboloYacidia nome="classe"/><div><strong>{limite} melhorias de maestria</strong><p>Avance o dado das perícias escolhidas.</p></div></article>
            {ganhosStatus.map(c=><article key={c.nome}><SimboloYacidia nome="classe"/><div><strong>{c.nome} +{c.valor}</strong>{c.pendente&&<p>Aplicado quando o valor base for definido.</p>}</div></article>)}
            {nomes.filter(n=>Number(base[n]||0)!==Number(ficha[n]||0)).map(n=><article key={n}><SimboloYacidia nome="proficiencia"/><div><strong>{n} · bônus de classe</strong><p>{textoDado(ficha[n])} → {textoDado(base[n])}</p></div></article>)}
            {ganhos.map((g,i)=><article key={i}><SimboloYacidia nome={g.origem===ficha.Função?ficha.Função:"classe"}/><div><small>{g.origem}</small><strong>{g.nome}</strong><p>{g.efeito}</p></div></article>)}
          </div>
        </section>
        {!!e.atributosEscolha.length&&<label className={styles.atributoNivel}>Atributo +2<select value={atributo} onChange={ev=>definirAtributo(ev.target.value)}>{e.atributosEscolha.map(n=><option key={n}>{n}</option>)}</select></label>}
        <SeletorMaestrias ficha={base} quantidade={e.pericias} escolhidas={escolhidas} aoEscolher={definirEscolhidas}/>
        {erro&&<p role="alert" className={styles.erro}>{erro}</p>}
        <footer className={styles.rodapeNivel}><button type="button" className={styles.secundario} onClick={fechar}>Voltar</button><button type="button" className={styles.vidaRolar} onClick={confirmar} disabled={escolhidas.length!==limite||!plano}><SimboloYacidia nome="dado"/>Rolar Vida e subir de nível</button></footer>
      </>}
      {pendente&&!salvo&&<p className={styles.esperaVida} role="status">Confirmando a progressão e preparando a rolagem…</p>}
      {salvo&&<>
        <AnimacaoVida dados={dadosRolados} animar aoTerminar={()=>{definirFim(true);definirPendente(false);}}/>
        {!animando&&<div className={styles.resultadoNivel}>
          <div className={styles.vidaResultado}><div><small>Vida máxima</small><p>{ficha["Vida máxima"]} → {salvo.ficha["Vida máxima"]}</p><p>{salvo.vida.dados.map(d=>d.valor).join(" + ")} · Resiliência {salvo.vida.resiliencia>=0?"+":""}{salvo.vida.resiliencia} · Classe +{salvo.vida.classe}{!!salvo.vida.extra&&" · Extras +"+salvo.vida.extra}</p></div><strong>+{salvo.vida.ganho}</strong></div>
          <section className={styles.recompensaNivel}><h3>Maestrias conquistadas</h3><div className={styles.ganhosNivel}>{mudancas.map(n=><article key={n}><SimboloYacidia nome="proficiencia"/><div><strong>{n}</strong><p>{textoDado(ficha[n])} → {textoDado(salvo.ficha[n])}</p></div></article>)}</div></section>
          {!!ganhos.length&&<section className={styles.recompensaNivel}><h3>Habilidades desbloqueadas</h3><div className={styles.ganhosNivel}>{ganhos.map((g,i)=><article key={i}><SimboloYacidia nome="classe"/><div><strong>{g.nome}</strong><p>{g.efeito}</p></div></article>)}</div></section>}
          {!!ganhosStatus.length&&<section className={styles.recompensaNivel}><h3>Status aprimorados</h3><div className={styles.ganhosNivel}>{ganhosStatus.map(c=><article key={c.nome}><SimboloYacidia nome="classe"/><div><strong>{c.nome} +{c.valor}</strong>{c.pendente&&<p>Bônus pendente do valor base.</p>}</div></article>)}</div></section>}
          <button type="button" className={styles.vidaRolar} onClick={fechar}>Continuar aventura</button>
        </div>}
      </>}
    </div>
  </dialog>;
}
