import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { conectarVideoFundo } from "../app/dashboard/campanhas/[id]/personagens/_compartilhado/fundo-video.ts";

const pasta=new URL("../app/dashboard/campanhas/[id]/personagens/_compartilhado/",import.meta.url);
const ts=readFileSync(new URL("tema-ficha.tsx",pasta),"utf8");
const css=readFileSync(new URL("personalizacao-ficha.css",pasta),"utf8").replace(/\/\*[\s\S]*?\*\//g,"");
const fundos=["dourado","oceano","ametista","esmeralda","carmesim","yacidia-brasa","amazonia","yacidia","brasa"];
const arquivo=(nome,ext)=>new URL(`../public/imgs/fundos-ficha/${nome}.${ext}`,import.meta.url);

test("cada tema tem seu próprio loop local e uma prévia estática",()=>{
  for(const nome of fundos){
    const mp4=readFileSync(arquivo(nome,"mp4"));
    const webp=readFileSync(arquivo(nome,"webp"));
    assert.equal(mp4.subarray(4,8).toString(),"ftyp",nome);
    assert.equal(webp.subarray(0,4).toString(),"RIFF",nome);
    assert.equal(webp.subarray(8,12).toString(),"WEBP",nome);
    // Dimensões do cabeçalho de track MP4 (16.16), gerado pelo FFmpeg.
    const tkhd=mp4.indexOf(Buffer.from("tkhd"));
    assert.ok(tkhd>=4,nome+" precisa de um cabeçalho de vídeo");
    const fim=tkhd-4+mp4.readUInt32BE(tkhd-4);
    assert.equal(mp4.readUInt32BE(fim-8)>>>16,1920,nome+" largura Full HD");
    assert.equal(mp4.readUInt32BE(fim-4)>>>16,1080,nome+" altura Full HD");
    assert.ok(statSync(arquivo(nome,"mp4")).size < 6_500_000, nome+" deve permanecer leve em Full HD");
    assert.match(css,new RegExp(`data-fundo="${nome}"[^}]+/${nome}\\.webp`));
  }
  assert.match(ts,/return "yacidia-brasa"/);
  assert.match(ts,/fundoDoTema\(id, sistema\)\}\.webp/);
});

test("animação é opcional, silenciosa e respeita movimento reduzido",()=>{
  assert.match(ts,/if \(!ativo \|\| reduzir\) return null/);
  assert.match(ts,/loop muted playsInline/);
  assert.match(ts,/prefers-reduced-motion: reduce/);
  assert.match(ts,/return conectarVideoFundo\(ref.current,/);
  assert.doesNotMatch(css,/vtt-ambiente/);
});

test("o fundo pertence somente à ficha visível, mesmo com uma rota antiga preservada por Activity",()=>{
  assert.doesNotMatch(css, /(?:^|[}\n])\s*(?:body|html|:root)\b/);
  assert.doesNotMatch(ts,/createPortal/);
  assert.match(css,/\.vtt-ficha:has\(> \.vtt-fundo-ficha\)\s*\{[^}]*isolation:isolate/);
  assert.match(css,/\.vtt-ficha > \.vtt-fundo-ficha\s*\{[^}]*position:fixed; inset:0; z-index:-1;[^}]*pointer-events:none/);
  assert.match(ts,/className="vtt-fundo-ficha" data-fundo=\{fundo\}/);
  for(const f of ["jujutsu/ficha/ficha.tsx","yacidia/ficha.tsx","generico/ficha.tsx"]){
    const ficha=readFileSync(new URL("../_sistemas/"+f,pasta),"utf8");
    assert.match(ficha,/<main className=[^\n]+>\s*(?:\{[^<\n]+&&\s*)?<FundoFicha\b/,f);
  }
});

test("ao ocultar a ficha, o cleanup cancela reprodução, libera a fonte e permite reabrir",async()=>{
  const listeners=new Set();
  const documento={
    hidden:false,
    addEventListener(tipo,fn){assert.equal(tipo,"visibilitychange");listeners.add(fn);},
    removeEventListener(tipo,fn){assert.equal(tipo,"visibilitychange");listeners.delete(fn);},
  };
  const eventos=[];
  const video={
    src:"",
    play(){eventos.push("play");return Promise.resolve();},
    pause(){eventos.push("pause");},
    removeAttribute(nome){assert.equal(nome,"src");this.src="";eventos.push("remove");},
    load(){eventos.push("load");}
  };
  const fonte="/imgs/fundos-ficha/dourado.mp4";
  const sair=conectarVideoFundo(video,fonte,documento);
  assert.equal(video.src,fonte);
  assert.equal(eventos.at(-1),"play");
  documento.hidden=true;
  for(const fn of listeners)fn();
  assert.equal(eventos.at(-1),"pause");
  documento.hidden=false;
  for(const fn of listeners)fn();
  assert.equal(eventos.at(-1),"play");
  sair(); // cleanup de Activity, apesar de o elemento ainda existir.
  assert.equal(video.src,"");
  assert.equal(listeners.size,0);
  assert.deepEqual(eventos.slice(-3),["pause","remove","load"]);
  const sairDeNovo=conectarVideoFundo(video,fonte,documento);
  assert.equal(video.src,fonte);
  assert.equal(eventos.at(-1),"play");
  sairDeNovo();
  assert.equal(listeners.size,0);
});
