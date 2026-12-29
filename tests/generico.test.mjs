import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const pasta = mkdtempSync(join(tmpdir(), "vtt-generico-"));
after(() => rmSync(pasta, { recursive: true, force: true }));
execFileSync(process.execPath, [
  require.resolve("typescript/bin/tsc"),
  "app/dashboard/campanhas/[id]/personagens/_sistemas/generico/modelo.ts",
  "app/dashboard/campanhas/[id]/personagens/_sistemas/generico/catalogo.ts",
  "--target", "es2022", "--module", "commonjs", "--skipLibCheck", "--strict", "--outDir", pasta,
], { stdio: "inherit" });
const { validarModelo, modeloVazio, calcularRolagem, valoresFicha, separarValores, validarValores, lerRolagemGenerica } =
  require(join(pasta, "_sistemas", "generico", "modelo.js"));
const { criarBloco } = require(join(pasta, "_sistemas", "generico", "catalogo.js"));
const bloco = criarBloco("atributos", "principal");
const recurso = criarBloco("recursos", "esquerda");
const modelo = {...modeloVazio, blocos:[bloco,recurso]};
const atributo = bloco.campos[0].id, vida = recurso.campos[0].id;

test("rascunho vazio permitido, publicação vazia rejeitada", () => {
  assert.ok(validarModelo(modeloVazio,false));
  assert.equal(validarModelo(modeloVazio),null);
  assert.ok(validarModelo(modelo));
});
test("modificadores vinculados, dados mistos, maior/menor e sucessos", () => {
  const f = { dados:[6,20], modo:"soma", bonus:2, campos:[atributo,vida], alvo:5 };
  const d = [{faces:6,valor:4},{faces:20,valor:13}];
  const v = {[atributo]:-3,[vida]:{atual:7,maximo:10}};
  assert.deepEqual(calcularRolagem(f,d,v),{bonus:6,total:23});
  assert.equal(calcularRolagem({...f,modo:"maior"},d,v).total,19);
  assert.equal(calcularRolagem({...f,modo:"menor"},d,v).total,10);
  assert.deepEqual(calcularRolagem({...f,modo:"sucessos"},d,v),{bonus:0,total:1});
});
test("referências inexistentes e dados inválidos rejeitados", () => {
  const m = structuredClone(modelo);
  m.blocos[0].campos[0].formula = {dados:[20],modo:"soma",bonus:0,campos:["principal"],alvo:5};
  assert.equal(validarModelo(m),null);
  m.blocos[0].campos[0].formula.campos = [vida];
  assert.ok(validarModelo(m));
  m.blocos[0].campos[0].formula.dados = [7];
  assert.equal(validarModelo(m),null);
});
test("valores permanecem quando campos são renomeados, movidos ou removidos", () => {
  const v = valoresFicha(modelo, null); v[atributo]=8; v[vida]={atual:3,maximo:12};
  const dados = {generico:separarValores(modelo,v,null)};
  const m = structuredClone(modelo);
  m.blocos[0].titulo="Outros atributos"; m.blocos[0].local="direita";
  m.blocos[0].campos[0].titulo="Potência";
  assert.deepEqual(valoresFicha(m,dados),v);
  m.blocos.shift();
  const salvos = {generico:separarValores(m,valoresFicha(m,dados),dados)};
  assert.equal(valoresFicha(modelo,salvos)[atributo],8);
});
test("validação de campos, limites, identificadores e link", () => {
  const v = valoresFicha(modelo,null); assert.ok(validarValores(modelo,v));
  v[vida]={atual:11,maximo:10}; assert.equal(validarValores(modelo,v),null);
  assert.equal(validarModelo({...modelo,link:"javascript:alert(1)"}),null);
  assert.equal(validarModelo({...modelo,blocos:[bloco,bloco]}),null);
  const texto = criarBloco("texto","direita");
  assert.ok(validarModelo({...modelo,blocos:[...modelo.blocos,texto]}));
});
test("histórico mantém total e dados de cada rolagem genérica", () => {
  const dados = [{faces:8,valor:4},{faces:10,valor:7}];
  assert.deepEqual(lerRolagemGenerica({sistema:"Generico",modo:"soma",alvo:5,total:11,dados}),{modo:"soma",alvo:5,total:11,dados});
});

test("campo calculado usa recursos e atributos e ignora valor adulterado",()=>{
  const m=structuredClone(modelo),c=m.blocos[0].campos[1];
  c.calculo={campos:[atributo,vida],bonus:2};
  assert.ok(validarModelo(m));
  const v=valoresFicha(m,null);v[atributo]=-3;v[vida]={atual:7,maximo:10};
  v[c.id]=99999;
  assert.equal(validarValores(m,v)[c.id],6);
  assert.equal(valoresFicha(m,{generico:{valores:v}})[c.id],6);
  m.blocos[0].campos[0].calculo={campos:[c.id],bonus:0};
  assert.equal(validarModelo(m),null);
});
test("permissões de edição têm tipos válidos e referências calculadas existem",()=>{
  const m=structuredClone(modelo);m.blocos[0].campos[0].somenteMestre=true;
  assert.ok(validarModelo(m));
  m.blocos[0].campos[0].somenteMestre="sim";
  assert.equal(validarModelo(m),null);
  m.blocos[0].campos[0].somenteMestre=true;
  m.blocos[0].campos[0].calculo={campos:["principal"],bonus:0};
  assert.equal(validarModelo(m),null);
});

test("inventário genérico admite itens antigos e armas com categoria e dano", () => {
  const inventario = criarBloco("inventario", "principal");
  const modeloItens = {...modeloVazio, blocos:[inventario]};
  const id = inventario.campos[0].id;
  const valores = {[id]:[["Mapa","","1"],["Espada","","1","Arma","2d6 + 1"]]};
  assert.deepEqual(validarValores(modeloItens,valores),valores);
  assert.equal(validarValores(modeloItens,{[id]:[["Espada","","1","Arma","x".repeat(101)]]}),null);
});
