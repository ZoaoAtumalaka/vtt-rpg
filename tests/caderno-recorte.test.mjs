import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { geometriaRecorte } from "../app/_compartilhado/geometria-recorte.ts";

test("imagem larga recortada ao quadrado e reposicionada nos extremos",()=>{
  assert.deepEqual(geometriaRecorte(1600,800,1,1,.5,.5),{largura:800,altura:800,x:400,y:0});
  assert.deepEqual(geometriaRecorte(1600,800,1,2,1,1),{largura:400,altura:400,x:1200,y:400});
});
test("capa horizontal a partir de imagem vertical permanece nos limites",()=>{
  const a=geometriaRecorte(900,1600,16/9,1,.5,1);
  assert.equal(a.largura,900); assert.equal(a.altura,506.25); assert.equal(a.y+a.altura,1600);
});
test("os três sistemas têm caderno e usam as abas originais; recorte local para todos os uploads",()=>{
 const raiz="../app/dashboard/campanhas/[id]/personagens/";
 const ler=p=>readFileSync(new URL(p,import.meta.url),"utf8");
 assert.match(ler(raiz+"_sistemas/jujutsu/criacao/formulario-personagem.tsx"),/CadernoEtapa ativo=\{!edicao\}/);
 assert.match(ler(raiz+"_sistemas/yacidia/criacao.tsx"),/CadernoDupla/);
 assert.match(ler(raiz+"_sistemas/generico/ficha.tsx"),/CadernoDupla/);
 for(const arquivo of [raiz+"_sistemas/jujutsu/criacao/formulario-personagem.tsx",raiz+"_sistemas/yacidia/campo-retrato.tsx",raiz+"_sistemas/generico/blocos.tsx","../app/dashboard/campanhas/[id]/identidade-ui.tsx"]){
   assert.match(ler(arquivo),/CampoImagem/);
 }
});
