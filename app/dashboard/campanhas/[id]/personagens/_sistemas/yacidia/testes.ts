import { limiteAtributo } from "./status";
import { atributos, dadosMaestria, lerFichaYacidia, modificador, pericias } from "./dados";
import { lerDadosRolagem, type ResultadoDado } from "../../_compartilhado/tipos-de-dados";

export type ModoYacidia = "normal" | "vantagem" | "desvantagem";

export function eModoYacidia(modo: unknown): modo is ModoYacidia {
  return modo === "normal" || modo === "vantagem" || modo === "desvantagem";
}

export function atributosDaPericia(nome: string) {
  const pericia = pericias.find(([opcao]) => opcao === nome);
  if (!pericia) return [];
  const base = pericia[1] === "Arcanismo" ? "Mente" : pericia[1];
  return atributos.filter(atributo => base.split(" ou ").includes(atributo));
}

export function prepararTesteYacidia(dados: unknown, atributo: string, pericia?: string, conjuracao=false) {
  if (!atributos.some(nome => nome === atributo) || (conjuracao ? !["Mente","Poder"].includes(atributo) || !["Arcanismo","Espiritualidade","Elementalismo"].includes(pericia || "") : pericia !== undefined && !atributosDaPericia(pericia).some(nome => nome === atributo))) return null;
  const ficha = lerFichaYacidia(dados);
  const valor = Number(ficha[atributo]);
  if (!Number.isInteger(valor) || valor < -40 || valor > limiteAtributo(ficha,atributo)) return null;
  const maestria = dadosMaestria.find(faces => pericia !== undefined && faces === Number(ficha[pericia])) ?? 0;
  return { atributo, pericia: pericia ?? null, bonus: modificador(valor), maestria };
}

export function rolarTesteYacidia(maestria: (typeof dadosMaestria)[number], modo: ModoYacidia, rolar: (faces: number) => number) {
  const tentativas = Array.from({ length: modo === "normal" ? 1 : 2 }, () => {
    const dados: ResultadoDado[] = [{ faces: 20, valor: rolar(20) }];
    if (maestria) dados.push({ faces: maestria, valor: rolar(maestria) });
    return { dados, total: dados.reduce((total, dado) => total + dado.valor, 0) };
  });
  const segundaMelhor = tentativas.length === 2 && (modo === "vantagem"
    ? tentativas[1].total > tentativas[0].total
    : tentativas[1].total < tentativas[0].total);
  const escolhida = segundaMelhor ? 1 : 0;
  return {
    dado: tentativas[escolhida].dados[0].valor,
    metadados: { sistema: "Yacidia", modo, maestria, escolhida, dados: tentativas.flatMap(item => item.dados) },
  };
}

export function lerTesteYacidia(valor: unknown) {
  if (!valor || typeof valor !== "object" || !("sistema" in valor) || valor.sistema !== "Yacidia"
    || !("modo" in valor) || !eModoYacidia(valor.modo) || !("maestria" in valor)
    || !("escolhida" in valor) || (valor.escolhida !== 0 && valor.escolhida !== 1)) return null;
  if ("especial" in valor && valor.especial === true && "tentativas" in valor && Array.isArray(valor.tentativas)) {
    const modo=valor.modo, quantidade=modo==="normal"?1:2, escolhida=valor.escolhida;
    if(valor.tentativas.length!==quantidade || escolhida>=quantidade) return null;
    const tentativas=valor.tentativas.map(d=>lerDadosRolagem(d,20,0));
    if(tentativas.some(d=>d[0].faces!==20||d[0].valor<1||d.length>5))return null;
    const bonusDados=tentativas[escolhida].slice(1).reduce((n,d)=>n+d.valor,0);
    const resultado="resultado" in valor && typeof valor.resultado==="string"?valor.resultado:"Teste";
    const recompensas="recompensas" in valor && Array.isArray(valor.recompensas)?valor.recompensas.filter((v):v is {valor:number;descricao:string}=>v&&typeof v.valor==="number"&&typeof v.descricao==="string"):[];
    const agravantes="agravantes" in valor && Array.isArray(valor.agravantes)?valor.agravantes.filter((v):v is string=>typeof v==="string"):[];
    const dt="dt" in valor&&typeof valor.dt==="number"?valor.dt:undefined;
    return {modo,escolhida,tentativas,maestria:bonusDados,resultado,recompensas,agravantes,dt,especial:true};
  }
  const dados = lerDadosRolagem(valor, 20, 0);
  const faces = dadosMaestria.find(opcao => opcao === valor.maestria);
  if (faces === undefined) return null;
  const porTeste = faces ? 2 : 1;
  const quantidade = valor.modo === "normal" ? 1 : 2;
  const escolhida = valor.escolhida;
  if (escolhida >= quantidade || dados.length !== quantidade * porTeste ||
    dados.some((dado, indice) => dado.faces !== (indice % porTeste === 0 ? 20 : faces) || dado.valor < 1)) return null;
  const tentativas = Array.from({ length: quantidade }, (_, indice) => dados.slice(indice * porTeste, (indice + 1) * porTeste));
  return { modo: valor.modo, escolhida, tentativas, maestria: tentativas[escolhida][1]?.valor ?? 0, especial:false, resultado:undefined, recompensas:[] as {valor:number;descricao:string}[], agravantes:[] as string[], dt:undefined };
}

export type OpcoesYacidia = { motivacao?: number; conjuracao?: boolean; dt?: number; forcar?: boolean; extra?: number; modo?: ModoYacidia };
export const recompensasCritico:Record<number,string> = {4:"Vantagem no próximo teste",6:"Dobro de modificadores ou dados no próximo teste/dano",8:"+3 fatores de motivação",10:"Cura de 4d10 Vida",12:"Milagre"};
export const agravantesDesastre:Record<number,string> = {4:"Desvantagem no próximo teste",6:"Sem modificadores no próximo teste/dano",8:"+1 fator de desespero",10:"Aleijamento ou incapacitação",12:"Desastre catastrófico"};
export function recompensasPossiveis(dados:ResultadoDado[]) {
  const somas=new Set([0]);
  for(const d of dados) for(const v of [...somas]) somas.add(v+d.valor);
  return Object.entries(recompensasCritico).filter(([v])=>somas.has(Number(v))).map(([valor,descricao])=>({valor:Number(valor),descricao}));
}
export function classificarResultado(dados:ResultadoDado[],total:number,dt?:number,forcar=false,desespero=0) {
  const natural=dados[0]?.valor;
  const critico=!forcar&&desespero<2&&natural===20;
  const desastre=desespero===3||natural===1||forcar&&dt!==undefined&&total<dt;
  return {
    resultado: desastre?"Desastre":desespero===2?"Falha":critico?"Crítico":dt!==undefined?(total>=dt?"Sucesso":"Falha"):"Teste",
    recompensas:critico?recompensasPossiveis(dados.slice(1)):[],
    agravantes:desastre?dados.slice(1).filter(d=>d.valor===1).map(d=>agravantesDesastre[d.faces]).filter(Boolean):[],
  };
}
export function rolarEspecialYacidia(maestria:(typeof dadosMaestria)[number],modo:ModoYacidia,bonus:number,opcoes:OpcoesYacidia,desespero:number,rolar:(faces:number)=>number, fatores=true) {
  const motivacao=opcoes.motivacao??0;
  const extra=opcoes.extra;
  const tentativas=Array.from({length:modo==="normal"?1:2},()=>{
    const dados:ResultadoDado[]=[{faces:20,valor:rolar(20)}];
    if(maestria)dados.push({faces:maestria,valor:rolar(maestria)});
    for(let i=0;i<motivacao;i++)dados.push({faces:8,valor:rolar(8)});
    if(extra&&[4,6,8,10,12].includes(extra))dados.push({faces:extra as 4|6|8|10|12,valor:rolar(extra)});
    return dados;
  });
  const soma=(d:ResultadoDado[])=>d.reduce((a,b)=>a+b.valor,bonus);
  const escolhida=tentativas.length===2&&(modo==="vantagem"?soma(tentativas[1])>soma(tentativas[0]):soma(tentativas[1])<soma(tentativas[0]))?1:0;
  const dados=tentativas[escolhida], total=soma(dados);
  const classificacao = classificarResultado(dados,total,opcoes.dt,!!opcoes.forcar,desespero);
  if (!fatores) {
    classificacao.recompensas = classificacao.recompensas.filter(r => r.valor !== 8);
    classificacao.agravantes = classificacao.agravantes.filter(a => a !== agravantesDesastre[8]);
  }
  return {dado:dados[0].valor,metadados:{sistema:"Yacidia",modo,maestria,escolhida,dados,tentativas,especial:true,motivacao,dt:opcoes.dt??null,conjuracao:!!opcoes.conjuracao,forcar:!!opcoes.forcar,desespero,...classificacao,total}};
}
