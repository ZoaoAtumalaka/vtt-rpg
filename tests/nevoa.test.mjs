import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mascarar, mapaPublico } from "../app/dashboard/campanhas/[id]/mesa/mascara.ts";
import { coberto, paraJogador, mover, imagens, validar, limparCena } from "../app/dashboard/campanhas/[id]/mesa/dados.ts";

const id = i => "00000000-0000-4000-8000-" + String(i).padStart(12,"0");
const token = (n,x) => ({id:id(n),imagem:id(n+10),nome:"Criatura",npc:id(50),dono:id(5),x,y:40,casas:1,giro:0});
const nevoa = {coberta:true,recortes:[
  {cobrir:false,raio:0,pontos:[80,80,10,10]},
  {cobrir:true,raio:10,pontos:[30,20,30,60]},
  {cobrir:false,raio:5,pontos:[30,40]},
]};
const traco = {pontos:[1,1,10,10],cor:"#ff0000",largura:3};
const cena = {passo:64,metros:1.5,cor:"#ffffff",grade:true,aderir:true,nevoa,
  tokens:[token(1,30),token(2,90),{...token(3,60),secreto:true}],turno:id(3),
  desenhos:[traco,{...traco,secreto:true}],mapa:id(80)};

test("Recortes sobrepostos respeitam a ordem e as duas camadas são independentes", () => {
  assert.ok(validar(cena));
  assert.ok(coberto(nevoa,30,22));
  assert.ok(!coberto(nevoa,30,40));
  assert.ok(!coberto(nevoa,70,70));
  assert.ok(coberto(nevoa,95,95));
  const publica = paraJogador(cena,id(5));
  assert.deepEqual(publica.tokens.map(t=>t.id),[id(1)]);
  assert.equal(publica.tokens[0].dono,id(5));
  assert.equal(publica.tokens[0].npc,undefined);
  assert.equal(publica.turno,undefined);
  assert.deepEqual(publica.desenhos,[traco]);
  assert.deepEqual([...imagens(publica)],[id(11),id(80)]);
  const revelada = paraJogador({...cena,nevoa:undefined},id(6));
  assert.equal(revelada.tokens.length,2);
  assert.equal(revelada.tokens[0].dono,undefined);
  assert.equal(cena.tokens.length,3);
  assert.equal(limparCena(cena).nevoa,undefined);
});

test("Movimento de jogador respeita visibilidade de origem e destino", () => {
  const d = structuredClone(cena);
  assert.equal(mover(d,id(5),id(3),30,40),false);
  assert.equal(mover(d,id(5),id(2),30,40),false);
  assert.equal(mover(d,id(5),id(1),90,40),false);
  assert.equal(mover(d,id(5),id(1),50,40),true);
});

test("Recusa pincéis e marcações inválidos", () => {
  for (const pontos of [[5], [2,NaN], [0,1.2], ["a",1], Array(194).fill(2)]) {
    assert.ok(!validar({...cena,nevoa:{coberta:false,recortes:[{raio:10,pontos,cobrir:true}]}}));
  }
  assert.ok(!validar({...cena,tokens:[{...token(1,30),secreto:1}]}));
});

test("O WebP recebido já tem os pixels cobertos apagados, mesmo sem o canvas", async () => {
  const original = await sharp({create:{width:100,height:100,channels:3,background:"#ffffff"}}).webp().toBuffer();
  const resultado = await mapaPublico(original,nevoa);
  const pixels = await sharp(resultado).removeAlpha().raw().toBuffer();
  for (const [x,y] of [[30,22],[30,40],[70,70],[95,95]]) {
    assert.equal(pixels[(100*y+x)*3] < 100,coberto(nevoa,x,y));
  }
  const fechado = await mascarar(original,{coberta:true,recortes:[]});
  const preto = await sharp(fechado).removeAlpha().raw().toBuffer();
  assert.ok(preto.every(v=>v<5));
});
