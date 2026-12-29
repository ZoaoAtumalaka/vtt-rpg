import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { eSelecaoDeDados, lerDano, lerDadosRolagem } from "../app/dashboard/campanhas/[id]/personagens/_compartilhado/tipos-de-dados.ts";
import { validarItensInventario } from "../app/dashboard/campanhas/[id]/personagens/_sistemas/jujutsu/criacao/equipamentos-jujutsu.ts";

test("dados mistos, modificadores e limites de dano", () => {
  assert.deepEqual(lerDano("2d6 + D4 + 2"), {dados:[6,6,4], bonus:2});
  assert.equal(lerDano("1d10 - 3").bonus,-3);
  assert.equal(lerDano("15d100").dados.length,15);
  for (const invalido of ["0d6","2d7","15d6 + d4","1d6 +","3", "d6 texto", "d6 / d8"]) {
    assert.equal(lerDano(invalido),null);
  }
  assert.equal(eSelecaoDeDados(Array(15).fill(6)),true);
  assert.equal(eSelecaoDeDados(Array(16).fill(6)),false);
  assert.equal(lerDadosRolagem(Array(15).fill({faces:6,valor:4}),6,4).length,15);
});

test("itens antigos de Jujutsu e dano personalizado sobrevivem à validação", () => {
  const item = { id:"a", nome:"Arma leve", notas:"1d6. Escolha corpo a corpo ou à distância.", espacos:1, quantidade:1 };
  assert.equal(validarItensInventario([item])[0].dano,"1d6");
  const arma = {...item, categoria:"Arma", dano:"2d6 + 1d4"};
  assert.deepEqual(validarItensInventario([arma]),[arma]);
});

test("PostgreSQL preserva histórico e aceita até 15 dados livres e de fórmula", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE SCHEMA vtt_interno;
      CREATE FUNCTION vtt_interno.teste_yacidia_valido(jsonb,int) RETURNS boolean LANGUAGE sql AS 'SELECT true';
      CREATE TABLE "Rolagem"(dados jsonb, livre boolean, treino int, pericia text, dado int, faces int, bonus int,
        CONSTRAINT "Rolagem_lote_valido" CHECK (true));
      INSERT INTO "Rolagem" VALUES(NULL,true,0,NULL,1,6,0);
    `);
    await db.exec(readFileSync("prisma/migrations/20261229000000_rolagens_ficha/migration.sql","utf8"));
    assert.deepEqual((await db.query('SELECT autor FROM "Rolagem"')).rows,[{autor:null}]);
    for (const livre of [true,false]) {
      const inserir = n => {
        const dados = Array(n).fill({faces:6,valor:3});
        const meta = livre ? dados : {sistema:"Generico", modo:"soma", alvo:1, total:3*n+2, dados};
        return db.query('INSERT INTO "Rolagem" VALUES($1,$2,0,NULL,3,6,$3,$4)',[JSON.stringify(meta),livre,livre?0:2,"autor"]);
      };
      await inserir(15);
      await assert.rejects(inserir(16),/Rolagem_lote_valido/);
    }
  } finally { await db.close(); }
});

test("rolagem antes e depois da migração não repete INSERT nem lê coluna ausente", async () => {
  const { salvarRolagem } = await import("../app/dashboard/campanhas/[id]/personagens/_compartilhado/autor-rolagem.ts");
  const data = {autor:"jogador", atributo:"Dano · Lança", dados:[{faces:6,valor:5},{faces:6,valor:4}]};
  const chamadas = [];
  for (const pronto of [false,true]) {
    const tx = { $queryRaw:async()=>[{pronto}], rolagem:{create: async args=>{
      chamadas.push(args);
      return args.data;
    }}};
    assert.deepEqual(await salvarRolagem(tx,{data}),data);
  }
  assert.equal(chamadas.length,2);
  assert.equal("autor" in chamadas[0].data,false);
  assert.deepEqual(chamadas[0].omit,{autor:true});
  assert.deepEqual(chamadas[1],{data});
});

test("categorias antigas do inventário de Jujutsu respeitam a escolha manual", () => {
  const base = {id:"a",quantidade:1,espacos:1,notas:""};
  for (const [nome,categoria] of [["Armadura pesada física","Armadura"],["Arma Média (MODIFICADA)","Arma"],["Comprimido","Consumível"],["Munição","Munição"]]) {
    assert.equal(validarItensInventario([{...base,nome}])[0].categoria,categoria);
    assert.equal(validarItensInventario([{...base,nome,categoria:"Outro"}])[0].categoria,"Outro");
  }
});
