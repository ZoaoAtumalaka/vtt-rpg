import test from "node:test";
import assert from "node:assert/strict";
import { moverVisivel } from "../app/dashboard/campanhas/[id]/personagens/_compartilhado/ordem-itens.ts";
import { aplicarResiliencia } from "../app/dashboard/campanhas/[id]/personagens/_sistemas/jujutsu/ficha/resiliencia-jujutsu.ts";

test("inventário filtrado preserva posições ocultas e a lista original",()=>{
  const todos = ["a","b","c","d"];
  const visiveis = ["a","c","d"];
  assert.deepEqual(moverVisivel(todos,visiveis,0,2),["c","b","d","a"]);
  assert.deepEqual(moverVisivel(todos,visiveis,2,0),["d","b","a","c"]);
  assert.deepEqual(todos,["a","b","c","d"]);
});
test("resiliência respeita cada clique mesmo nos limites de 0 e 3",()=>{
  assert.equal(aplicarResiliencia(0,[-1,1,1,1,1,-1]),2);
  assert.equal(aplicarResiliencia(3,[1,-1,-1,-1,-1,1]),1);
});
