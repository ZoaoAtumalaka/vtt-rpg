import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pasta = new URL("../app/dashboard/campanhas/[id]/personagens/", import.meta.url);
const ler = caminho => readFileSync(new URL(caminho, pasta), "utf8");
const css = ler("_compartilhado/ficha-compacta.css");

test("a nova barra mantém navegação, histórico, temas e exportação sem sobreposição no móvel", () => {
  for (const arquivo of ["_sistemas/jujutsu/ficha/ficha.tsx", "_sistemas/yacidia/ficha.tsx", "_sistemas/generico/ficha.tsx"]) {
    const ficha = ler(arquivo);
    assert.ok(ficha.includes("vtt-ficha-barra-nova"));
    assert.ok(ficha.includes('className="vtt-ficha-logo"'));
    assert.ok(ficha.includes("HistoricoTestes"));
    assert.ok(ficha.includes("TemaFicha"));
    assert.match(ficha, /className="vtt-ficha-exportar"[^>]*download>Exportar|download>Exportar/);
  }
  const barra=ler("_compartilhado/personalizacao-ficha.css");
  assert.match(barra,/flex-wrap:wrap/);
  assert.match(barra,/min-height:44px/);
  assert.match(barra,/\.vtt-ficha-barra-nova \.vtt-historico-curto/);
});

test("retrato e identidade compartilham um cartão no celular; desktop preserva os painéis", () => {
  for (const arquivo of ["_sistemas/jujutsu/ficha/ficha.tsx", "_sistemas/yacidia/ficha.tsx"]) {
    const ficha = ler(arquivo);
    assert.ok(ficha.includes("vtt-ficha-identificacao"));
    assert.ok(ficha.includes("vtt-ficha-foto"));
    assert.ok(ficha.includes("vtt-ficha-apresentacao"));
  }
  assert.match(css, /\.vtt-ficha-identificacao \{ display: contents \}/);
  assert.match(css, /\.vtt-ficha-identificacao > \.vtt-ficha-cabecalho \{ display: contents \}/);
  assert.match(css, /\.vtt-ficha-identificacao :is\([^}]+aspect-ratio: 1;/);
  assert.match(css, /\.vtt-ficha-paineis \.vtt-ficha-identidade \{[^}]+grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
});
