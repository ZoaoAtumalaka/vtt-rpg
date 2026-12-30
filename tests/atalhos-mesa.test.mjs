import test from "node:test";
import assert from "node:assert/strict";
import { acaoTecla, ferramentas, nomes } from "../app/dashboard/campanhas/[id]/mesa/atalhos.ts";
import { desenharNevoa } from "../app/dashboard/campanhas/[id]/mesa/nevoa.ts";

test("Cada ferramenta tem tecla própria e os atalhos respeitam o modo de edição", () => {
  for (const nome of nomes) {
    const {tecla, mestre} = ferramentas[nome];
    assert.equal(acaoTecla(tecla.toLowerCase(), true), nome);
    assert.equal(acaoTecla(tecla, false), mestre ? null : nome);
  }
  for (const [tecla, acao] of Object.entries({G:"grade", F:"tela", "?":"ajuda", "-":"afastar", "+":"aproximar", 0:"enquadrar", Escape:"cancelar"}))
    assert.equal(acaoTecla(tecla, false), acao);
  assert.equal(acaoTecla("Delete",true),null);
});

test("Névoa reutiliza máscara estática e invalida com câmera, recortes e redimensionamento", () => {
  let redesenhos = 0;
  const mock = new Proxy({getTransform: () => ({a:1}), clearRect: () => { redesenhos++; },
    canvas: {width:100, height:100}}, {get: (obj,k) => obj[k] ?? (() => {})});
  const camada = {getContext: () => mock};
  const camera = {x:0,y:0,escala:1};
  const nevoa = {coberta:true,recortes:[]};
  const pintar = (previa) => desenharNevoa(mock,camada,camera,nevoa,previa,50);
  pintar(); pintar(); pintar();
  assert.equal(redesenhos,1);
  camera.x=20;
  pintar();
  mock.canvas.width=140;
  pintar();
  assert.equal(redesenhos,3);
  pintar({raio:20,cobrir:false,pontos:[10,20]});
  pintar();
  assert.equal(redesenhos,5);
});
