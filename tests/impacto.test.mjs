import {test} from "node:test";
import assert from "node:assert/strict";
import {impacto} from "../app/dashboard/campanhas/[id]/personagens/_compartilhado/impacto.ts";

test("Testes usam o d20 natural escolhido, sem somar bônus",()=>{
  assert.equal(impacto({dado:20,bonus:-3}),"Crítico");
  assert.equal(impacto({dado:1,bonus:6}),"Desastre");
  assert.equal(impacto({dado:15,bonus:5}),null);
});
test("Yacidia respeita a classificação especial",()=>{
  const dados = {sistema:"Yacidia",especial:true};
  assert.equal(impacto({dado:17,dados:{...dados,resultado:"Desastre"}}),"Desastre");
  assert.equal(impacto({dado:20,dados:{...dados,resultado:"Falha"}}),null);
});
test("Dano, lotes e dados diferentes do d20 não recebem efeitos",()=>{
  const livre = {livre:true,dado:1,faces:20,dados:[{faces:20,valor:1}]};
  assert.equal(impacto(livre),"Desastre");
  assert.equal(impacto({...livre,faces:6}),null);
  assert.equal(impacto({...livre,dados:[...livre.dados,...livre.dados]}),null);
  assert.equal(impacto({dado:20,dados:{sistema:"Generico"}}),null);
});
