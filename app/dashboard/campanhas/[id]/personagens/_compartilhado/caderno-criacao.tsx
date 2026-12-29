import Image from "next/image";
import { Children, isValidElement, type ReactNode, type ReactElement } from "react";

export function MarcaCaderno({ sistema }: { sistema: "jujutsu" | "yacidia" | "generico" }) {
  return <div className="vtt-caderno-marca">
    {sistema === "jujutsu" ? <Image width={192} height={192} style={{height:"auto"}} src="/imgs/vtt-sistemas/jujutsu-emblema.webp" alt="Símbolo de Jujutsu"/> : <Image width={192} height={192} style={{height:"auto"}} src="/icon.png" alt="VTTETAS"/>}
    <strong>{sistema === "jujutsu" ? "Jujutsu Kaisen · Kegare" : sistema === "yacidia" ? "Yacidia RPG" : "Sistema genérico"}</strong>
  </div>;
}

export function CadernoDupla({ esquerda, direita }: { esquerda: ReactNode; direita: ReactNode }) {
  return <div className="vtt-caderno-dupla">
    <div className="vtt-caderno-folha vtt-caderno-esquerda">{esquerda}</div>
    <div className="vtt-caderno-folha vtt-caderno-direita">{direita}</div>
  </div>;
}

// Os marcadores só determinam a disposição visual. Os campos e handlers continuam os mesmos.
export function CadernoEscolhas({ children }: { children: ReactNode }) {
  return <div className="vtt-caderno-escolhas">{children}</div>;
}

export function CadernoEtapa({ ativo, children, resumo }: { ativo: boolean; children: ReactNode; resumo?: ReactNode }) {
  if (!ativo) return <>{children}</>;
  const itens=Children.toArray(children);
  const titulo=itens.find(n=>isValidElement(n)&&n.type==="h2");
  const nav=itens.filter(n=>isValidElement(n)&&n.type==="button");
  const opcoes=itens.find(n=>isValidElement(n)&&n.type===CadernoEscolhas);
  const conteudo=itens.filter(n=>n!==titulo&&n!==opcoes&&!nav.includes(n));
  // A revisão tem o formulário final na página direita, mantendo todos os inputs.
  const formulario=conteudo.find(n=>isValidElement(n)&&n.type==="form") as ReactElement|undefined;
  const esquerda=opcoes ?? conteudo.filter(n=>n!==formulario);
  const direita=opcoes ? (conteudo.length ? conteudo : <p>Selecione uma opção para consultar os detalhes.</p>) : formulario ?? resumo;
  return <>
    <CadernoDupla esquerda={<>{titulo}{esquerda}</>} direita={direita || resumo}/>
    {!!nav.length&&<div className="vtt-caderno-navegacao">{nav}</div>}
  </>;
}

export function CartoesCaderno({ opcoes, valor, escolher, rotulo }: { opcoes: readonly {id:string;nome:string;desabilitada?:boolean}[]; valor:string; escolher:(id:string)=>void;rotulo:string }) {
  return <div className="vtt-caderno-opcoes" role="group" aria-label={rotulo}>{opcoes.map(o=>
    <button key={o.id} type="button" aria-pressed={valor===o.id} disabled={o.desabilitada} onClick={()=>escolher(o.id)}>
      <span aria-hidden="true">{valor===o.id?"✓":"◇"}</span>{o.nome}
    </button>)}</div>;
}
