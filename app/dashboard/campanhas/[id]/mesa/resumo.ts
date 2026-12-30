import { ataquesArma, lerInventario } from "../personagens/_sistemas/yacidia/inventario";
import { validarItensInventario } from "../personagens/_sistemas/jujutsu/criacao/equipamentos-jujutsu";
import { especieComNucleos, lerNucleos, numerosNucleos } from "../personagens/_sistemas/jujutsu/ficha/nucleos-jujutsu";
import { lerIdRetrato, urlRetrato } from "@/lib/retrato-personagem";
import { resumirFicha, resumirFichaYacidia } from "../resumo-ficha";
import { recursosGenericos, valoresFicha, todosCampos, type Modelo } from "../personagens/_sistemas/generico/modelo";
import { atributos, lerFichaYacidia, modificador, pericias } from "../personagens/_sistemas/yacidia/dados";
import { atributosDaPericia } from "../personagens/_sistemas/yacidia/testes";
import { atributosJujutsu } from "../personagens/_sistemas/jujutsu/criacao/atributos-jujutsu";
import { calcularProgressaoFicha } from "../personagens/_sistemas/jujutsu/ficha/progressao-jujutsu";
import { recursosJujutsu } from "../personagens/_sistemas/jujutsu/ficha/recursos-jujutsu";
import { sugerirAtributo } from "../personagens/_sistemas/jujutsu/ficha/testes-jujutsu";

type Teste = { nome:string; atributo:string; pericia?:string; valor?:string };
export type Compacta = {
  id:string; nome:string; foto:string | null; descricao:string;
  armas:{nome:string; dano?:string; modos?:{rotulo:string; formula:string}[]}[];
  nucleos?:{numero:1|2|3; nome:string; bonus:Record<string,string>}[];
  recursos:{id:string; nome:string; valor:string}[]; testes:Teste[];
};
const bonus = (n:number) => n > 0 ? "+"+n : String(n);

export function compactar(campanha:string, sistema:string, modelo:Modelo|null,
  {id,nome,dados}:{id:string;nome:string;dados:unknown}):Compacta {
  const retrato = lerIdRetrato(dados);
  const base = {id,nome,foto:retrato ? urlRetrato(campanha,id,retrato) : null};
  if (sistema === "Generico" && modelo) {
    const campos = todosCampos(modelo).filter(c => !c.somenteMestre);
    const visiveis = new Set(campos.map(c => c.id));
    const valores = valoresFicha(modelo,dados);
    const armas = campos.flatMap(c => {
      const linhas = valores[c.id];
      if (c.tipo !== "lista" || !Array.isArray(linhas)) return [];
      return linhas.filter(l => l[3] === "Arma").map(l => ({nome:l[0],dano:l[4]}));
    });
    return {...base, armas, descricao:"Ficha personalizada",
      recursos:recursosGenericos(modelo,dados).filter(r => visiveis.has(r.id)),
      testes:campos.filter(c => c.formula !== null).map(c => ({nome:c.titulo,atributo:c.id}))};
  }
  if (sistema === "Yacidia") {
    const ficha = lerFichaYacidia(dados);
    const resumo = resumirFichaYacidia(dados);
    return {...base, descricao:[resumo.estilo, resumo.nivel && "Nv. "+resumo.nivel].filter(Boolean).join(" · "),
      armas:lerInventario(ficha).filter(i=>i.categoria==="Arma").map(i=>({nome:i.nome,modos:ataquesArma(i)})),
      recursos:resumo.recursosYacidia.map(r=>({...r,id:r.id==="motivacao" ? "Fator de motivação" : r.id==="desespero" ? "Fator de desespero" : r.nome})),
      testes:[...atributos.map(a => ({nome:a,atributo:a,valor:bonus(modificador(Number(ficha[a])))})),
        ...pericias.flatMap(([nome]) => atributosDaPericia(nome).map(a => ({
          nome,pericia:nome,atributo:a,valor:a+(Number(ficha[nome]) ? " · d"+ficha[nome] : "")
        })))]};
  }
  const resumo = resumirFicha(dados);
  const ficha = (dados ?? {}) as Record<string,unknown>;
  const ctx = calcularProgressaoFicha(ficha);
  const itens = validarItensInventario(ficha.itensInventario) ?? [];
  const nucleos = lerNucleos(ficha.nucleos);
  const baseAtributos = ficha.atributos as Record<string,number> | undefined;
  return {...base, descricao:[resumo.estilo,"Nv. "+resumo.nivel].filter(Boolean).join(" · "),
    armas:itens.filter(i=>i.categoria==="Arma").map(({nome,dano})=>({nome,dano})),
    nucleos:ficha.especieId === especieComNucleos ? numerosNucleos.map(numero => ({
      numero, nome:nucleos[numero].nome || "Núcleo "+numero,
      bonus:Object.fromEntries(atributosJujutsu.map(({id})=>{
        const valor = baseAtributos?.[id] ?? 0;
        return [id,bonus(ctx.atributosFinais[id]+(nucleos[numero].atributos?.[id] ?? valor)-valor)];
      })),
    })) : undefined,
    recursos:recursosJujutsu.flatMap(({id,nome}) => {
      const r = resumo.recursos?.[id];
      return r && !(id==="pea" && resumo.restricaoCelestial) ? [{id,nome,valor:r.atual+"/"+r.maximo}] : [];
    }),
    testes:[...atributosJujutsu.map(a => ({nome:a.nome,atributo:a.id,valor:bonus(ctx.atributosFinais[a.id] ?? 0)})),
      ...Object.entries(ctx.ranks).map(([nome,grau]) => {
        const atributo = sugerirAtributo(nome);
        return {nome,pericia:nome,atributo,valor:atributosJujutsu.find(a => a.id===atributo)?.nome+" · "+bonus(grau*2)};
      })]};
}
