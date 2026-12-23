import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// O PGlite já está presente nas dependências transitivas fixadas do Prisma 7.
import { PGlite } from "@electric-sql/pglite";

const migration = readFileSync("prisma/migrations/20261223000000_estabilidade_e_mestre/migration.sql","utf8");
const mestre="00000000-0000-4000-8000-000000000001", jogador="00000000-0000-4000-8000-000000000002", campanha="00000000-0000-4000-8000-000000000003";
test("migração aditiva preserva histórico, valida Yacidia e isola rolagens secretas em Postgres local",async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE SCHEMA auth; CREATE SCHEMA realtime; CREATE SCHEMA vtt_interno;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth,vtt_interno TO authenticated;
      CREATE TABLE public."Campanha"(id uuid PRIMARY KEY,"mestreId" uuid NOT NULL);
      CREATE TABLE public."Participacao"("campanhaId" uuid,"usuarioId" uuid);
      CREATE TABLE public."Personagem"(id uuid,"campanhaId" uuid,"usuarioId" uuid);
      CREATE TABLE public."Rolagem"(id uuid PRIMARY KEY,"campanhaId" uuid, dados jsonb);
      ALTER TABLE public."Rolagem" ENABLE ROW LEVEL SECURITY;
      GRANT SELECT ON public."Rolagem" TO authenticated;
      CREATE POLICY ler ON public."Rolagem" FOR SELECT TO authenticated USING (true);
      CREATE TABLE realtime.envios(payload jsonb);
      CREATE FUNCTION realtime.send(payload jsonb,evento text,topico text,privado boolean) RETURNS void LANGUAGE sql AS $$ INSERT INTO realtime.envios VALUES(payload) $$;
      CREATE FUNCTION vtt_interno.transmitir_rolagem() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN PERFORM realtime.send(to_jsonb(NEW),'rolagem','topico',true); RETURN NEW;END; $$;
      CREATE TRIGGER enviar AFTER INSERT ON public."Rolagem" FOR EACH ROW EXECUTE FUNCTION vtt_interno.transmitir_rolagem();
      CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN RETURN; END; $$;
      INSERT INTO public."Campanha" VALUES ('${campanha}','${mestre}');
      INSERT INTO public."Rolagem" VALUES ('00000000-0000-4000-8000-000000000004','${campanha}',null);
    `);
    await db.exec(migration);
    assert.equal((await db.query('select secreta from public."Rolagem"')).rows[0].secreta,false);
    assert.equal((await db.query("select has_function_privilege('anon','public.rls_auto_enable()','execute') as p")).rows[0].p,false);
    assert.equal((await db.query("select has_function_privilege('authenticated','public.rls_auto_enable()','execute') as p")).rows[0].p,false);
    assert.equal((await db.query("select has_table_privilege('authenticated','public.\"NpcCampanha\"','select') as p")).rows[0].p,false);
    assert.equal((await db.query("select has_table_privilege('authenticated','public.\"ModeloCompartilhado\"','select') as p")).rows[0].p,false);
    const d=(faces,valor)=>({faces,valor});
    const tentativas=[[d(20,12),d(6,2),d(8,5)],[d(20,10),d(6,5),d(8,8)]];
    const atual={sistema:"Yacidia",modo:"vantagem",maestria:6,escolhida:1,dados:tentativas[1],tentativas,especial:true,motivacao:1};
    const antigo={sistema:"Yacidia",modo:"vantagem",maestria:6,escolhida:1,dados:[d(20,3),d(6,1),d(20,9),d(6,2)]};
    async function validar(meta,dado){return (await db.query("select vtt_interno.teste_yacidia_valido($1::jsonb,$2::integer) as valido",[JSON.stringify(meta),dado])).rows[0].valido;}
    assert.equal(await validar(antigo,9),true);
    assert.equal(await validar(atual,10),true);
    assert.equal(await validar({...atual,escolhida:0,dados:tentativas[0]},12),false);
    assert.equal(await validar({...atual,dados:[d(20,10)]},10),false);
    assert.equal(await validar({...atual,modo:"desvantagem",escolhida:0,dados:tentativas[0]},12),true);
    assert.equal(await validar({...atual,modo:"normal",tentativas:[tentativas[0]],escolhida:0,dados:tentativas[0]},12),true);
    await db.exec(`
      INSERT INTO public."Rolagem"(id,"campanhaId",secreta) VALUES
      ('00000000-0000-4000-8000-000000000005','${campanha}',true),
      ('00000000-0000-4000-8000-000000000006','${campanha}',false);
    `);
    assert.equal(Number((await db.query("select count(*) from realtime.envios")).rows[0].count),2);
    await db.exec(`SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${jogador}',false);`);
    assert.equal(Number((await db.query('select count(*) from public."Rolagem"')).rows[0].count),2);
    await db.exec(`SELECT set_config('request.jwt.claim.sub','${mestre}',false);`);
    assert.equal(Number((await db.query('select count(*) from public."Rolagem"')).rows[0].count),3);
    await db.exec("RESET ROLE;");
    // Roda novamente para assegurar que as operações aditivas são idempotentes.
    await db.exec(migration);
    assert.equal(Number((await db.query('select count(*) from public."Rolagem"')).rows[0].count),3);
  }finally{await db.close();}
});
