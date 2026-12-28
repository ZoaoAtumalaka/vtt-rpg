import test from "node:test";
import assert from "node:assert/strict";
import { moverItem, ordenarPorValor, lerValor, nomeSemRepetir } from "../app/dashboard/campanhas/[id]/iniciativa-ordem.ts";

test("Iniciativa: mover, ordenar, validar valor e numerar repetidos", () => {
  assert.deepEqual(moverItem([1, 2, 3], 0, 2), [2, 3, 1]);
  assert.deepEqual(ordenarPorValor([{ valor: null }, { valor: 3 }, { valor: 18 }]).map(i => i.valor), [18, 3, null]);
  assert.equal(lerValor(" 12 "), 12);
  assert.equal(lerValor(""), null);
  assert.equal(lerValor("1.5"), undefined);
  assert.equal(nomeSemRepetir("Goblin", ["Goblin", "Goblin 2"]), "Goblin 3");
});
