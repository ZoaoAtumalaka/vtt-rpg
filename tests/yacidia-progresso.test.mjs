import assert from "node:assert/strict";
import { test } from "node:test";
import * as mod from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const pasta = resolve("app/dashboard/campanhas/[id]/personagens/_sistemas/yacidia");
let carregar;
if (typeof mod.registerHooks === "function" && typeof mod.stripTypeScriptTypes === "function") {
  mod.registerHooks({resolve(specifier,context,next){
    try { return next(specifier,context); } catch(e) {
      if(e.code==="ERR_MODULE_NOT_FOUND"&&specifier.startsWith(".")) return next(specifier+".ts",context);
      throw e;
    }
  }});
  carregar = nome => import(pathToFileURL(resolve(pasta,nome+".ts")).href);
} else {
  const require = mod.createRequire(import.meta.url);
  const ts = require("typescript");
  require.extensions[".ts"] = (module,filename) => module._compile(ts.transpileModule(readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
  carregar = nome => require(resolve(pasta,nome+".ts"));
}
const {rolarVida,inicializarStatus,ranqueBrasa,custoBrasa,descansar} = await carregar("status");
const {somarDados} = await carregar("rolar-atributos");
const {tabelasLegado,habilidadesClasse} = await carregar("progressao-catalogo");
const {podeSubir,subirNivel,lerProgresso,podeRegistrarFeito,feitosNecessarios,pontosFeitos} = await carregar("progressao");
const {alterarInventario,lerInventario,bonusEquipamentos} = await carregar("inventario");
const {alterarMagia,dtConjuracao} = await carregar("magia");
const {rolarEspecialYacidia,lerTesteYacidia} = await carregar("testes");
const ficha = () => ({Raça:"Humano",Classe:"Guerreiro",Função:"Tanque",Nível:"1",Resiliência:"14",Mente:"12",Poder:"12",Agilidade:"10",Charme:"10","Tipo de técnica":"Técnica de assinatura","Brasa máxima":"6400",Legado:Object.keys(tabelasLegado)[0]});
const campos = o => {const f=new FormData();for(const [k,v] of Object.entries(o)) f.set(k,String(v));return f;};
test("4d6 descarta apenas um dos menores",()=>assert.equal(somarDados([1,1,6,6]).total,13));
test("Vida inicial inclui raça, função, Resiliência e classe; preserva campos não definidos",()=>{
  const f=ficha(); const r=inicializarStatus(f,()=>3); assert.equal(r.ganho,14);assert.equal(f["Vida máxima"],"14");assert.equal(f["Vida atual"],"14");assert.equal(f["Brasa atual"],"6400");assert.equal(f.Movimento,undefined);
});
test("Elfo negro tem dados raciais dobrados",()=>{const f={...ficha(),Raça:"Elfo negro"};assert.equal(rolarVida(f,()=>2).dados.length,5);assert.equal(ranqueBrasa(f).bonus,0);});
test("Catálogo de progressão tem 11 classes e tabelas de feitos",()=>{assert.equal(Object.keys(habilidadesClasse).length,11);assert.ok(Object.keys(tabelasLegado).length>=12);for(const t of Object.values(tabelasLegado)){assert.equal(t.length,24);assert.ok(t.every(f=>[1,2,3].includes(f.peso)));}});
test("Progressão depende de meta, sessão e maestrias",()=>{
  const f=ficha();inicializarStatus(f,()=>3);assert.equal(podeSubir(f),false);
  f["Progresso de legado"]=JSON.stringify({...lerProgresso(f),meta:true});
  assert.equal(podeSubir(f),true);
  assert.throws(()=>subirNivel(f,["Mira","Mira"],["Mira","Atletismo"],"",()=>3));
  const novo=subirNivel(f,["Mira","Atletismo"],["Mira","Atletismo"],"",()=>3);
  assert.equal(novo.Nível,"2");assert.equal(novo.Mira,"4"); assert.equal(novo["Vida máxima"],"28");assert.equal(feitosNecessarios(novo),3);assert.equal(podeSubir(novo),false);
});
test("Feitos repetidos são limitados por sessão ou nível",()=>{
  const f={...ficha(),Nível:"2"};const t=tabelasLegado[f.Legado];const comum=t.findIndex(f=>f.peso===1), raro=t.findIndex(f=>f.peso>1);
  const p={sessao:2,ultimaSubida:1,meta:true,feitos:[{indice:comum,sessao:1},{indice:raro,sessao:1}]};
  assert.equal(podeRegistrarFeito(f,comum,p),true);assert.equal(podeRegistrarFeito(f,raro,p),false);assert.equal(pontosFeitos(f,p),1+t[raro].peso);
});
test("Inventário equipa, exclui bônus ao desequipar, cura respeitando máximos",()=>{
  const f=ficha();inicializarStatus(f,()=>3);
  alterarInventario(f,campos({operacao:"catalogo",modelo:"Armadura leve"}),()=>"a",()=>3);
  alterarInventario(f,campos({operacao:"equipar",item:"a"}),()=>"b",()=>3);
  assert.equal(bonusEquipamentos(f).Armadura,6);
  alterarInventario(f,campos({operacao:"equipar",item:"a"}),()=>"b",()=>3);
  assert.equal(bonusEquipamentos(f).Armadura,0);
  alterarInventario(f,campos({operacao:"catalogo",modelo:"Poção de cura pequena"}),()=>"b",()=>3);
  f["Vida atual"]="1";alterarInventario(f,campos({operacao:"usar",item:"b"}),()=>"c",()=>6);assert.equal(f["Vida atual"],"14");assert.equal(lerInventario(f).length,1);
});
test("Magia de elfo branco reduz custo e rejeita Brasa insuficiente",()=>{
  const f={...ficha(),Raça:"Elfo branco","Brasa atual":"50",Arcanismo:"6"};assert.equal(custoBrasa(f,30),15);assert.equal(dtConjuracao(f,{atributo:"Mente",pericia:"Arcanismo"}),14);
  alterarMagia(f,campos({operacao:"adicionar",nome:"Luz",categoria:"Conjuração",atributo:"Mente",pericia:"Arcanismo",custo:100}),()=>"l");
  alterarMagia(f,campos({operacao:"usar",magia:"l"}),()=>"l");assert.equal(f["Brasa atual"],"0");assert.throws(()=>alterarMagia(f,campos({operacao:"usar",magia:"l"}),()=>"l"));
});
test("Rolagem especial preserva resultado, DT e dados no histórico",()=>{
  const vals=[20,4,8];const r=rolarEspecialYacidia(4,"normal",2,{motivacao:1,dt:12},0,()=>vals.shift());
  assert.equal(r.metadados.total,34);assert.equal(r.metadados.resultado,"Crítico");const l=lerTesteYacidia(r.metadados);assert.equal(l.maestria,12);assert.equal(l.dt,12);assert.equal(l.recompensas.length,3);
});

test("Descansos recuperam recursos conforme as três durações",()=>{
  const f={...ficha(),Nível:"3","Vida máxima":"40","Vida atual":"1","Brasa máxima":"100","Brasa atual":"0"};
  descansar(f,"incompleto",()=>3);assert.equal(f["Vida atual"],"1");assert.equal(f["Brasa atual"],"25");
  descansar(f,"longo",()=>3);assert.equal(f["Vida atual"],"10");assert.equal(f["Brasa atual"],"75");
  descansar(f,"completo",()=>3);assert.equal(f["Vida atual"],"30");assert.equal(f["Brasa atual"],"100");
});
