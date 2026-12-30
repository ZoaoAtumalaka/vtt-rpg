import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { bytesImagens, limparCena, validar, mesmaOrigem, mover, imagens, numeroValido } from "../app/dashboard/campanhas/[id]/mesa/dados.ts";

const id = "00000000-0000-4000-8000-000000000001";
const outro = "00000000-0000-4000-8000-000000000002";

test("Cenas validam limites, reutilizam imagens e restringem o movimento ao dono", () => {
  const token = {id, dono: outro, imagem: id, x: 42, y: 21, casas: 1, giro: 0, nome: "NPC"};
  const cena = {grade: true, passo: 64, metros: 1.5, aderir: true, cor: "#ffffff", tokens: [token]};
  assert.deepEqual([0,1,2,3,4,1.2].map(numeroValido),[false,true,true,true,false,false]);
  assert.ok(validar(cena));
  assert.ok(!validar({...cena, passo: 0}));
  assert.ok(!validar({...cena, tokens: [token,token]}));
  assert.equal(imagens({...cena, tokens: [token, {...token,id: outro}]}).size,1);
  assert.equal(mover(cena,id,id,0,0),false);
  assert.equal(mover(cena,outro,id,NaN,0),false);
  assert.equal(token.x,42);
  assert.equal(mover(cena,outro,id,128,64),true);
  assert.equal(token.x,128);
});

test("Limpeza remove mapa e tokens, mantém escala e não altera a cena original", () => {
  const grade = {grade: false, passo: 76, metros: 2, aderir: true, cor: "#000000"};
  const dados = {...grade, mapa: id, tokens: [{imagem: outro, personagem: id}]};
  const limpa = limparCena(dados);
  assert.deepEqual(limpa, {...grade, tokens: []});
  assert.equal(imagens(limpa).size, 0);
  assert.equal(imagens(dados).size, 2);
  const imagem = new Blob(["abc"]);
  assert.equal(bytesImagens({mapa: new Blob(["de"]), tokens: [{imagem}, {imagem}]}), 5);
});

test("Postgres impede segunda cena ativa e quarta cena, remove imagens em cascata e só avisa sobre cenas públicas", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE SCHEMA vtt_interno; CREATE SCHEMA realtime;
      CREATE TABLE "Campanha"(id uuid PRIMARY KEY);
      INSERT INTO "Campanha" VALUES ('${id}');
      CREATE TABLE realtime.envios(payload jsonb, evento text, topico text, privado boolean);
      CREATE FUNCTION realtime.send(jsonb,text,text,boolean) RETURNS void LANGUAGE sql AS $$
        INSERT INTO realtime.envios VALUES($1,$2,$3,$4)
      $$;
    `);
    await db.exec(readFileSync("prisma/migrations/20261230000000_mesa/migration.sql","utf8"));
    await db.exec(`INSERT INTO "CenaMesa" ("campanhaId",numero,dados) SELECT '${id}', n, '{}' FROM generate_series(1,3) n`);
    assert.equal((await db.query("SELECT * FROM realtime.envios")).rows.length,0);
    await assert.rejects(db.exec(`INSERT INTO "CenaMesa" VALUES ('${id}',4,false,1,'{}')`),{code:"23514"});
    await db.exec('UPDATE "CenaMesa" SET ativa=true WHERE numero=1');
    await assert.rejects(db.exec('UPDATE "CenaMesa" SET ativa=true WHERE numero=2'),{code:"23505"});
    await db.exec('BEGIN; UPDATE "CenaMesa" SET ativa=false WHERE ativa; UPDATE "CenaMesa" SET ativa=true WHERE numero=2; COMMIT');
    assert.deepEqual((await db.query('SELECT numero FROM "CenaMesa" WHERE ativa')).rows,[{numero:2}]);
    const avisos = (await db.query("SELECT * FROM realtime.envios")).rows;
    assert.equal(avisos.length,3);
    assert.deepEqual(avisos[0], {evento:"mesa",payload:{},topico:"vtt-iniciativa:"+id,privado:true});
    await db.exec(`INSERT INTO "ImagemMesa" VALUES ('${id}',2,'${outro}',decode(repeat('00',30),'hex'))`);
    await db.exec(`INSERT INTO "ImagemMesa" VALUES ('${id}',1,'${outro}',decode(repeat('00',30),'hex'))`);
    await db.exec(`SELECT realtime.send(jsonb_build_object('numero',numero),'ping-mesa','vtt-iniciativa:' || "campanhaId"::text,true)
      FROM "CenaMesa" WHERE "campanhaId"='${id}' AND ativa`);
    assert.deepEqual((await db.query("SELECT payload FROM realtime.envios WHERE evento='ping-mesa'")).rows,[{payload:{numero:2}}]);
    await db.exec(`BEGIN;
      UPDATE "CenaMesa" SET ativa=false, dados='{"tokens":[]}', revisao=revisao+1 WHERE "campanhaId"='${id}' AND numero=2;
      DELETE FROM "ImagemMesa" WHERE "campanhaId"='${id}' AND numero=2;
      COMMIT;`);
    assert.deepEqual((await db.query('SELECT numero FROM "ImagemMesa"')).rows,[{numero:1}]);
    assert.equal((await db.query('SELECT numero FROM "CenaMesa" WHERE ativa')).rows.length,0);
    await db.exec('DELETE FROM "Campanha"');
    assert.equal((await db.query('SELECT * FROM "ImagemMesa"')).rows.length,0);
  } finally { await db.close(); }
});

test("Movimentos independentes preservam o outro token e rejeitam origem desatualizada", () => {
  const cena = {tokens:[{id,dono:id,x:0,y:0},{id:outro,dono:outro,x:12,y:18}]};
  assert.ok(mover(cena,id,id,21,32));
  assert.ok(mesmaOrigem(cena,outro,"12","18"));
  assert.equal(mesmaOrigem(cena,id,"0","0"),false);
  assert.equal(mesmaOrigem(cena,id,null,"32"),false);
  assert.equal(mesmaOrigem(cena,id,"21",""),false);
  assert.equal(mover(cena,id,outro,7,4),false);
  assert.ok(mover(cena,outro,outro,7,4));
  assert.deepEqual(cena.tokens.map(t=>[t.x,t.y]),[[21,32],[7,4]]);
});
