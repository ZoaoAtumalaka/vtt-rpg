import { test } from "node:test";
import assert from "node:assert/strict";
import { materiais, desenharDadoLivre } from "../app/dashboard/campanhas/[id]/personagens/_compartilhado/dados-geometria.ts";

test("Acabamentos conservam números e restauram o contexto do canvas", t=>{
  const anterior = globalThis.Path2D;
  globalThis.Path2D = class {moveTo(){} lineTo(){} closePath(){}};
  t.after(()=>{if(anterior) globalThis.Path2D=anterior; else delete globalThis.Path2D;});
  for(const faces of [4,6,8,10,12,100]) {
    let esperado;
    for(const material of Object.keys(materiais)) {
      const numeros=[];
      let nivel=0;
      const ctx = new Proxy({
        save(){nivel++;}, restore(){nivel--;},
        fillText(texto){numeros.push(texto);},
        createLinearGradient(){return {addColorStop(p,cor){assert.ok(p>=0&&p<=1); assert.ok(!cor.includes("NaN"));}};}
      },{get:(o,k)=>o[k]??(()=>{})});
      desenharDadoLivre(ctx,faces,faces,50,0,1,40,{material,cor:"#cc3366"});
      assert.equal(nivel,0);
      assert.ok(numeros.length);
      esperado ??= numeros;
      assert.deepEqual(numeros,esperado);
    }
  }
});
