import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { criarClienteSupabase } from "@/lib/supabase/server";
import { validarRetrato } from "@/lib/retratos-storage";
import { formatoUuid } from "../edicao-campanha";
import { mapaPublico } from "./mascara";
import { coberto, paraJogador, coordenada, limparCena, imagens, mesmaOrigem, mover, numeroValido, validar, type Dados } from "./dados";

type Contexto = { params: Promise<{ id: string }> };
const falha = (status = 404) => new Response(null, { status });
const json = (dados: unknown) => Response.json(dados, { headers: { "Cache-Control": "private, no-store" } });

async function consultarAcesso({params}: Contexto) {
  const { id } = await params;
  if (!formatoUuid.test(id)) return;
  const cliente = await criarClienteSupabase();
  const {data, error} = await cliente.auth.getClaims();
  const usuario = data?.claims.sub;
  if (!usuario || error) return;
  // Não transfere o modelo de ficha inteiro em cada requisição de imagem.
  const consulta = Prisma.sql`
    SELECT c."mestreId", c."encerradaEm" FROM public."Campanha" c
    WHERE c.id = ${id}::uuid AND (c."mestreId" = ${usuario}::uuid OR (
      (c.sistema <> 'Generico' OR jsonb_typeof(c."modeloGenerico") = 'object')
      AND EXISTS (SELECT FROM public."Participacao" p WHERE p."campanhaId" = c.id AND p."usuarioId" = ${usuario}::uuid)
    ))`;
  return { id, usuario, consulta };
}

async function acesso(ctx: Contexto) {
  const pedido = await consultarAcesso(ctx);
  if (!pedido) return;
  const { id, usuario, consulta } = pedido;
  const [campanha] = await prisma.$queryRaw<{mestreId: string; encerradaEm: Date | null}[]>(consulta);
  if (!campanha) return;
  return { campanhaId: id, mestre: campanha.mestreId === usuario, usuario, encerrada: !!campanha.encerradaEm };
}

export async function GET(req: Request, ctx: Contexto) {
  const busca = new URL(req.url).searchParams;
  const numero = Number(busca.get("numero"));
  const id = busca.get("imagem");
  if (id) {
    if (!formatoUuid.test(id) || !numeroValido(numero)) return falha();
    const pedido = await consultarAcesso(ctx);
    if (!pedido) return falha();
    const { id: campanhaId, usuario, consulta } = pedido;
    // A imagem e a visibilidade precisam pertencer à mesma versão da cena.
    const [img] = await prisma.$queryRaw<{imagem: Uint8Array; dados: Dados; mestre: boolean}[]>`
      WITH acesso AS (${consulta})
      SELECT i.imagem, c.dados, a."mestreId" = ${usuario}::uuid AS mestre
      FROM public."ImagemMesa" i
      JOIN public."CenaMesa" c USING ("campanhaId", numero)
      CROSS JOIN acesso a
      WHERE i."campanhaId" = ${campanhaId}::uuid AND i.numero = ${numero}
        AND i.id = ${id}::uuid AND (a."mestreId" = ${usuario}::uuid OR c.ativa)`;
    if (!img) return falha();
    const {dados, mestre} = img;
    const mapa = id === dados.mapa;
    if (!mestre && !mapa && !dados.tokens.some(t =>
      t.imagem === id && !t.secreto && !coberto(dados.nevoa, t.x, t.y))) return falha();
    const bytes = !mestre && mapa && dados.nevoa
      ? await mapaPublico(img.imagem, dados.nevoa) : img.imagem;
    return new Response(new Uint8Array(bytes), { headers: {
      "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    }});
  }
  const a = await acesso(ctx);
  if (!a) return falha();
  const {campanhaId, mestre} = a;
  const cenas = await prisma.cenaMesa.findMany({
    where: {campanhaId, ...(mestre ? {OR: [{ativa: true}, {numero}]} : {ativa: true})},
    select: {numero: true, ativa: true, revisao: true, dados: true},
  });
  const ativa = cenas.find(c => c.ativa)?.numero ?? 0;
  const cena = cenas.find(c => c.numero === (mestre ? numero : ativa));
  const dados = cena?.dados as Dados | undefined;
  return json({ativa, numero: mestre ? numero : ativa, dados: dados && !mestre ? paraJogador(dados, a.usuario) : dados ?? null, revisao: cena?.revisao ?? 0});
}

export async function POST(req: Request, ctx: Contexto) {
  if (req.headers.get("x-mesa") !== "1") return falha(400);
  const a = await acesso(ctx);
  if (!a || a.encerrada) return falha(403);
  const {campanhaId, mestre, usuario} = a;
  const form = await req.formData().catch(() => null);
  if (!form) return falha(400);
  const numero = Number(form.get("numero"));
  const revisao = Number(form.get("revisao"));
  const acao = form.get("acao");
  if (!numeroValido(numero) || !Number.isInteger(revisao)) return falha(400);
  if (acao === "ping") {
    const x = Number(form.get("x")), y = Number(form.get("y"));
    if (!coordenada(x) || !coordenada(y)) return falha(400);
    const origem = String(form.get("origem"));
    if (!formatoUuid.test(origem)) return falha(400);
    const aviso = JSON.stringify({ numero, x, y, origem });
    await prisma.$executeRaw`
      SELECT realtime.send(${aviso}::jsonb, 'ping-mesa', 'vtt-iniciativa:' || "campanhaId"::text, true)
      FROM public."CenaMesa" WHERE "campanhaId" = ${campanhaId}::uuid AND numero = ${numero} AND ativa`;
    return new Response(null, {status: 204});
  }
  if (!mestre && acao !== "mover") return falha(403);
  let dados: Dados | undefined;
  const arquivos = new Map<string, Uint8Array<ArrayBuffer>>();
  if (acao === "salvar") {
    const texto = form.get("dados");
    if (typeof texto !== "string" || texto.length > 460000) return falha(400);
    try { dados = JSON.parse(texto); } catch { return falha(400); }
    if (!dados || !validar(dados)) return falha(400);
    for (const id of imagens(dados)) {
      const file = form.get(id);
      if (!file) continue;
      if (!(file instanceof File) || !(await validarRetrato(file, "mesa")) ||
          (id !== dados.mapa && file.size > 256 * 1024)) return falha(413);
      arquivos.set(id, new Uint8Array(await file.arrayBuffer()));
    }
  }

  return prisma.$transaction(async tx => {
    const acessoAtual = await tx.$queryRaw<{id: string}[]>`
      SELECT id FROM public."Campanha" c WHERE id = ${campanhaId}::uuid AND "encerradaEm" IS NULL
      AND (("mestreId" = ${usuario}::uuid AND ${mestre}) OR
        (NOT ${mestre} AND EXISTS (SELECT FROM public."Participacao" p WHERE p."campanhaId" = c.id AND p."usuarioId" = ${usuario}::uuid)))
      FOR UPDATE`;
    if (!acessoAtual.length) return falha(403);
    const where = { campanhaId_numero: {campanhaId, numero} };
    const atual = await tx.cenaMesa.findUnique({where});
    const concorrente = (atual?.revisao ?? 0) !== revisao;
    if (concorrente && (acao !== "mover" || !atual?.ativa || revisao < 1 || revisao > atual.revisao ||
        !mesmaOrigem(atual.dados as Dados, String(form.get("token")), form.get("deX"), form.get("deY")))) {
      return falha(409);
    }
    if (acao === "limpar") {
      if (!atual || atual.ativa !== (form.get("ativa") === "1")) return falha(409);
      const vazia = limparCena(atual.dados as Dados);
      await tx.cenaMesa.update({where, data: {dados: vazia, ativa: false, revisao: {increment: 1}}});
      await tx.imagemMesa.deleteMany({where: {campanhaId, numero}});
      return json({revisao: revisao + 1, dados: vazia});
    }
    if (acao === "publicar" || acao === "ocultar") {
      if (!atual || (acao === "ocultar" && !atual.ativa)) return falha(409);
      await tx.cenaMesa.updateMany({where: {campanhaId, ativa: true}, data: {ativa: false}});
      if (acao === "publicar") await tx.cenaMesa.update({where, data: {ativa: true}});
      return json({revisao});
    }
    if (acao === "mover") {
      if (!atual?.ativa) return falha(409);
      dados = atual.dados as Dados;
      if (!mover(dados, usuario, String(form.get("token")), Number(form.get("x")), Number(form.get("y")))) return falha(403);
    }
    if (!dados) return falha(400);
    const ids = imagens(dados);
    const antigos = imagens(atual?.dados as Dados);
    for (const id of ids) if (!antigos.has(id) && !arquivos.has(id)) return falha(400);
    const valores = {dados: dados as object, revisao: (atual?.revisao ?? 0) + 1};
    await tx.cenaMesa.upsert({where, create: {campanhaId, numero, ...valores}, update: valores});
    for (const [id, imagem] of arquivos) {
      if (!antigos.has(id)) await tx.imagemMesa.create({data: {campanhaId, numero, id, imagem}});
    }
    const remover = [...antigos].filter(id => !ids.has(id));
    if (remover.length) await tx.imagemMesa.deleteMany({where: {campanhaId, numero, id: {in: remover}}});
    return json({revisao: valores.revisao});
  });
}
