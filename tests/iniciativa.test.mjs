import test from "node:test";
import assert from "node:assert/strict";
import { posicoesAlteradas, moverItem, ordenarPorValor, lerValor, nomeSemRepetir } from "../app/dashboard/campanhas/[id]/iniciativa-ordem.ts";

test("Iniciativa: mover, ordenar, validar valor e numerar repetidos", () => {
  assert.deepEqual(moverItem([1, 2, 3], 0, 2), [2, 3, 1]);
  assert.deepEqual(ordenarPorValor([{ valor: null }, { valor: 3 }, { valor: 18 }]).map(i => i.valor), [18, 3, null]);
  assert.equal(lerValor(" 12 "), 12);
  assert.equal(lerValor(""), null);
  assert.equal(lerValor("1.5"), undefined);
  assert.equal(nomeSemRepetir("Goblin", ["Goblin", "Goblin 2"]), "Goblin 3");
});

test("Iniciativa grava só cards novos, deslocados ou com valor editado", () => {
  const lista = Array.from({length: 20}, (_,i)=>({chave:String(i)}));
  const posicoes = new Map(lista.map((item,i)=>[item.chave,i]));
  assert.deepEqual(posicoesAlteradas(lista,posicoes),[]);
  assert.deepEqual(posicoesAlteradas(lista,posicoes,"5"),[{item:lista[5],ordem:5}]);
  assert.equal(posicoesAlteradas(moverItem(lista,0,1),posicoes).length,2);
  posicoes.delete("19");
  assert.deepEqual(posicoesAlteradas(lista,posicoes),[{item:lista[19],ordem:19}]);
});
