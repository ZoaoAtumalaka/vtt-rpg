import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

registerHooks({resolve(nome, contexto, proximo) {
  if (nome.startsWith("@/")) return proximo(pathToFileURL(nome.slice(2)+".ts").href,contexto);
  if (nome.startsWith(".") && !nome.endsWith(".ts")) return proximo(nome+".ts",contexto);
  return proximo(nome,contexto);
}});
const {compactar} = await import("../app/dashboard/campanhas/[id]/mesa/resumo.ts");
const ficha = (sistema,dados,modelo=null) => compactar("mesa",sistema,modelo,{id:"a",nome:"Ana",dados});

test("Yacidia mantém vida zerada e os dois danos da lança",()=>{
  const resumo = ficha("Yacidia",{yacidia:{
    "Vida atual":"0","Vida máxima":"20",
    "Itens estruturados":JSON.stringify([{nome:"Lança",categoria:"Arma",dano:"2d6"}])
  }});
  assert.equal(resumo.recursos[0].valor,"0/20");
  assert.deepEqual(resumo.armas[0].modos.map(m=>m.formula),["2d6","2d6 + 1d4"]);
});

test("Jujutsu disponibiliza os três núcleos apenas para corpo amaldiçoado",()=>{
  assert.equal(ficha("Jujutsu",{}).nucleos,undefined);
  const resumo = ficha("Jujutsu",{especieId:"corpo-amaldicoado",atributos:{vigor:3,agilidade:2,intelecto:0,emocao:-1}});
  assert.deepEqual(resumo.nucleos.map(n=>n.numero),[1,2,3]);
  assert.equal(resumo.nucleos[0].bonus.vigor,"+3");
});

test("Ficha genérica separa armas visíveis dos itens exclusivos do mestre",()=>{
  const campos = ["itens","privados"].map(id=>({id,tipo:"lista",titulo:id,somenteMestre:id==="privados",formula:null}));
  const valores = {itens:[["Espada","","1","Arma","1d6"]],privados:[["Segredo","","1","Arma","2d6"]]};
  const resumo = ficha("Generico",{generico:{valores}},{blocos:[{campos}]});
  assert.deepEqual(resumo.armas,[{nome:"Espada",dano:"1d6"}]);
});
