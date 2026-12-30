import test from "node:test";
import assert from "node:assert/strict";
import { ampliar, mundo, encaixar, distancia } from "../app/dashboard/campanhas/[id]/mesa/geometria.ts";

test("Zoom mantém o ponto do mapa sob o cursor, inclusive nos limites", () => {
  const camera = { x: -10, y: 20, escala: 2 };
  const p = { x: 90, y: 100 };
  for (const fator of [0.001, 1.5, 10]) {
    const nova = ampliar(camera, p, fator);
    assert.ok(nova.escala >= 0.02 && nova.escala <= 6);
    assert.ok(distancia(mundo(p, nova), mundo(p, camera), 1, 1) < 1e-8);
  }
});

test("Encaixe alinha os limites de tokens de uma ou duas casas", () => {
  assert.deepEqual(encaixar({ x: 27, y: -15 }, 64, 64), { x: 32, y: -32 });
  assert.deepEqual(encaixar({ x: 61, y: 125 }, 64, 128), { x: 64, y: 128 });
});

test("Régua mede a diagonal em metros sem depender do zoom", () => {
  for (const z of [.5, 1, 3]) {
    assert.equal(distancia({ x: 0, y: 0 }, { x: 192*z, y: 256*z }, 64*z, 1.5), 7.5);
  }
});

import { lerVida, ordenarTokens, proximo, desenharIndicador } from "../app/dashboard/campanhas/[id]/mesa/combate.ts";
import { desenharArea } from "../app/dashboard/campanhas/[id]/mesa/area.ts";
import { validar, limparCena } from "../app/dashboard/campanhas/[id]/mesa/dados.ts";

test("Vida zerada mantém a barra. Máximos inválidos e outros recursos são ignorados", () => {
  for (const nome of ["Vida", "HP", "pontos de vida", "PV"]) {
    assert.deepEqual(lerVida([{nome, valor:"0/22"}]), {atual:0, maximo:22});
    assert.equal(lerVida([{nome, valor:"1/0"}]), undefined);
  }
  assert.equal(lerVida([{nome:"Brasa",valor:"42/100"}]), undefined);
});

test("Turnos seguem IDs das fichas, nomes avulsos, tokens restantes e voltam ao primeiro", () => {
  const tokens = [{id:"a", nome:"Eco"}, {id:"b", nome:"Eco", personagem:"p"}, {id:"c", nome:"Extra"}];
  const lista = ordenarTokens(tokens,[{personagem:true,chave:"p",nome:"Outro"}, {personagem:false,nome:"Eco"}]);
  assert.deepEqual(lista.map(t => t.id), ["b","a","c"]);
  assert.equal(proximo(lista), "b");
  assert.equal(proximo(lista,"c"), "b");
  assert.equal(proximo(lista,"b"), "a");
  assert.equal(proximo([]), undefined);
});

test("A cena recusa área inválida e turno órfão. Limpar remove as duas marcações", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  const cena = {grade:true, passo:64, metros:1.5, aderir:true, cor:"#ffffff", turno:id,
    tokens:[{id, nome:"Teste", imagem:id, giro:0, casas:1, x:0, y:0}]};
  assert.equal(validar({...cena, tokens:[]}), false);
  for (const forma of ["Círculo","Cone","Linha","Quadrado"]) {
    const area = {forma, inicio:{x:1,y:1}, fim:{x:4,y:5}};
    assert.equal(validar({...cena,area}), true);
    assert.equal(validar({...cena,area:{...area,fim:{x:NaN,y:1}}}), false);
    const limpa = limparCena({...cena,area});
    assert.equal(limpa.turno,undefined);
    assert.equal(limpa.area,undefined);
    const chamadas = [];
    const ctx = new Proxy({}, {get:(_,nome) => (...args) => chamadas.push([nome,...args])});
    desenharArea(ctx,area,{x:10,y:20,escala:2},64);
    assert.deepEqual(chamadas[1], ["translate",12,22]);
    assert.ok(chamadas.some(([nome]) => nome === "fill"));
  }
});

test("O anel é público e a barra só aparece com o indicador privado", () => {
  const chamadas = [];
  const ctx = new Proxy({}, {get:(_,nome) => (...args) => chamadas.push([nome,...args])});
  desenharIndicador(ctx,10,10,20,true);
  assert.ok(chamadas.some(([nome]) => nome === "arc"));
  assert.ok(!chamadas.some(([nome]) => nome === "fillRect"));
  desenharIndicador(ctx,10,10,20,false,{vida:{atual:10,maximo:20},condicoes:["lento"]});
  assert.equal(chamadas.filter(([nome]) => nome === "fillRect").at(-1)[3],18);
  assert.ok(chamadas.some(([nome]) => nome === "fillText"));
});

import { lerExibicao, mostrarGrade, padrao } from "../app/dashboard/campanhas/[id]/mesa/exibicao.ts";
import { amostrar } from "../app/dashboard/campanhas/[id]/mesa/pincel.ts";

test("Preferências independentes sobrepõem a grade da cena sem alterar o padrão", () => {
  const jogador = lerExibicao('{"grade":false,"desenhos":false,"opacidade":55}');
  const mestre = lerExibicao('{"grade":true,"pings":false}');
  assert.equal(mostrarGrade(jogador, true),false);
  assert.equal(mostrarGrade(mestre, false),true);
  assert.equal(mostrarGrade(padrao, false), false);
  assert.equal(mostrarGrade(padrao, true), true);
  assert.equal(lerExibicao(JSON.stringify(jogador)).opacidade,55);
  assert.equal(mestre.desenhos,true);
  assert.deepEqual(lerExibicao('{"opacidade":300,"grade":"não","vida":0}'),padrao);
  assert.deepEqual(lerExibicao('incompleto'),padrao);
});

test("Traços longos mantêm as extremidades, respeitam os limites e saem com a limpeza", () => {
  const t = {pontos:[0,0],cor:"#fa0390",largura:6};
  for(let i=1; i<=1000; i++) amostrar(t,{x:i,y:-i},1,i===1000);
  assert.deepEqual(t.pontos.slice(0,2),[0,0]);
  assert.deepEqual(t.pontos.slice(-2),[1000,-1000]);
  assert.ok(t.pontos.length<=192);
  const cena = {grade:false,passo:64,metros:1.5,aderir:true,cor:"#ffffff",tokens:[],desenhos:[t]};
  assert.ok(validar(cena));
  assert.ok(!validar({...cena, desenhos:Array(41).fill(t)}));
  for (const pontos of [[2],[0,NaN],Array(194).fill(0)]) {
    assert.ok(!validar({...cena,desenhos:[{...t,pontos}]}));
  }
  assert.equal(limparCena(cena).desenhos,undefined);
});

test("Indicadores privados podem ser escondidos mantendo o destaque do turno", () => {
  const chamadas = [];
  const ctx = new Proxy({}, {get:(_,nome) => () => chamadas.push(nome)});
  desenharIndicador(ctx,10,10,20,true,{vida:{atual:5,maximo:10},condicoes:["lento"]},{vida:false,condicoes:false});
  assert.ok(chamadas.includes("stroke"));
  assert.ok(!chamadas.includes("fillText"));
  assert.ok(!chamadas.includes("fillRect"));
});
