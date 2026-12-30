import { lerIdRetrato, urlRetrato } from "@/lib/retrato-personagem";
import { resumirFicha, resumirFichaYacidia } from "../resumo-ficha";
import { recursosGenericos, todosCampos, type Modelo } from "../personagens/_sistemas/generico/modelo";
import { atributos, lerFichaYacidia, modificador, pericias } from "../personagens/_sistemas/yacidia/dados";
import { atributosDaPericia } from "../personagens/_sistemas/yacidia/testes";
import { atributosJujutsu } from "../personagens/_sistemas/jujutsu/criacao/atributos-jujutsu";
import { calcularProgressaoFicha } from "../personagens/_sistemas/jujutsu/ficha/progressao-jujutsu";
import { recursosJujutsu } from "../personagens/_sistemas/jujutsu/ficha/recursos-jujutsu";
import { sugerirAtributo } from "../personagens/_sistemas/jujutsu/ficha/testes-jujutsu";

type Teste = { nome:string; atributo:string; pericia?:string; valor?:string };
export type Compacta = {
  id:string; nome:string; foto:string | null; descricao:string;
  recursos:{nome:string; valor:string}[]; testes:Teste[];
};
const bonus = (n:number) => n > 0 ? "+"+n : String(n);

export function compactar(campanha:string, sistema:string, modelo:Modelo|null,
  {id,nome,dados}:{id:string;nome:string;dados:unknown}):Compacta {
  const retrato = lerIdRetrato(dados);
  const base = {id,nome,foto:retrato ? urlRetrato(campanha,id,retrato) : null};
  if (sistema === "Generico" && modelo) {
    const campos = todosCampos(modelo).filter(c => !c.somenteMestre);
    const visiveis = new Set(campos.map(c => c.id));
    return {...base, descricao:"Ficha personalizada",
      recursos:recursosGenericos(modelo,dados).filter(r => visiveis.has(r.id)).map(({nome,valor}) => ({nome,valor})),
      testes:campos.filter(c => c.formula !== null).map(c => ({nome:c.titulo,atributo:c.id}))};
  }
  if (sistema === "Yacidia") {
    const ficha = lerFichaYacidia(dados);
    const resumo = resumirFichaYacidia(dados);
    return {...base, descricao:[resumo.estilo, resumo.nivel && "Nv. "+resumo.nivel].filter(Boolean).join(" · "),
      recursos:resumo.recursosYacidia,
      testes:[...atributos.map(a => ({nome:a,atributo:a,valor:bonus(modificador(Number(ficha[a])))})),
        ...pericias.flatMap(([nome]) => atributosDaPericia(nome).map(a => ({
          nome,pericia:nome,atributo:a,valor:a+(Number(ficha[nome]) ? " · d"+ficha[nome] : "")
        })))]};
  }
  const resumo = resumirFicha(dados);
  const ctx = calcularProgressaoFicha(dados as Record<string,unknown> | null);
  return {...base, descricao:[resumo.estilo,"Nv. "+resumo.nivel].filter(Boolean).join(" · "),
    recursos:recursosJujutsu.flatMap(({id,nome}) => {
      const r = resumo.recursos?.[id];
      return r && !(id==="pea" && resumo.restricaoCelestial) ? [{nome,valor:r.atual+"/"+r.maximo}] : [];
    }),
    testes:[...atributosJujutsu.map(a => ({nome:a.nome,atributo:a.id,valor:bonus(ctx.atributosFinais[a.id] ?? 0)})),
      ...Object.entries(ctx.ranks).map(([nome,grau]) => {
        const atributo = sugerirAtributo(nome);
        return {nome,pericia:nome,atributo,valor:atributosJujutsu.find(a => a.id===atributo)?.nome+" · "+bonus(grau*2)};
      })]};
}
