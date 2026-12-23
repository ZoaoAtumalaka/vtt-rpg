import assert from "node:assert/strict";
import { test } from "node:test";
import * as mod from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const pasta = resolve("app/dashboard/campanhas/[id]/personagens/_sistemas/yacidia");
let carregar;
if (typeof mod.registerHooks === "function" && typeof mod.stripTypeScriptTypes === "function") {
  mod.registerHooks({resolve(specifier, context, next) {
    try { return next(specifier, context); }
    catch (e) {
      if (e.code === "ERR_MODULE_NOT_FOUND" && specifier.startsWith(".")) return next(specifier + ".ts", context);
      throw e;
    }
  }});
  carregar = nome => import(pathToFileURL(resolve(pasta, nome + ".ts")).href);
} else {
  const require = mod.createRequire(import.meta.url);
  const ts = require("typescript");
  require.extensions[".ts"] = (module, filename) => module._compile(
    ts.transpileModule(readFileSync(filename,"utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText, filename
  );
  carregar = nome => require(resolve(pasta,nome+".ts"));
}
const { ajustarFatorSemLimite } = await carregar("recursos-dados");
const motivacao = "Fator de motivação", desespero = "Fator de desespero";
test("Fatores acumulam pontos sem teto de jogo e nunca ficam negativos", () => {
  const ficha = { Raça: "Humano", "Tipo de técnica": "Sem técnica", [motivacao]: "999999" };
  assert.equal(ajustarFatorSemLimite(ficha, motivacao, 10), 1000009);
  assert.equal(ajustarFatorSemLimite(ficha, desespero, 3), 3);
  assert.equal(ajustarFatorSemLimite(ficha, desespero, -10), 0);
  assert.equal(ficha[motivacao], "1000009");
  assert.equal(ficha[desespero], "0");
});
test("Fatores permanecem restritos a quem não possui técnica", () => {
  assert.throws(() => ajustarFatorSemLimite({Raça:"Humano","Tipo de técnica":"Técnica de assinatura"}, motivacao, 1), /exclusivos/);
  assert.equal(ajustarFatorSemLimite({Raça:"Humano","Tipo de técnica":"Item encantado"}, motivacao, 2), 2);
  assert.equal(ajustarFatorSemLimite({Raça:"Elfo negro"}, desespero, 4), 4);
});
test("Ajuste de fator rejeita chaves falsas, valores fracionários e overflow", () => {
  const ficha = { Raça: "Humano", "Tipo de técnica": "Sem técnica", [motivacao]: String(Number.MAX_SAFE_INTEGER) };
  for (const [nome, delta] of [["Vida",1],[motivacao,1.5],[motivacao,0],[motivacao,Number.MAX_SAFE_INTEGER+1],[motivacao,1]])
    assert.throws(() => ajustarFatorSemLimite(ficha,nome,delta));
  assert.equal(ficha[motivacao], String(Number.MAX_SAFE_INTEGER));
});
