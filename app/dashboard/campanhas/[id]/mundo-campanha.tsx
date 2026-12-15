import Link from "next/link";
import { prisma } from "../../../../lib/prisma";
import FormularioMundo from "./formulario-mundo";

export default async function MundoCampanha({ campanhaId, usuarioId, podeEditar, escolhida, nova, editar }: {
  campanhaId: string; usuarioId: string; podeEditar: boolean; escolhida?: string; nova?: boolean; editar?: boolean;
}) {
  const caminho = `/dashboard/campanhas/${campanhaId}?aba=mundo`;
  const campanhaAcessivel = {
    campanhaId,
    campanha: { is: { OR: [{ mestreId: usuarioId }, { participacoes: { some: { usuarioId } } }] } },
  };
  const paginas = await prisma.paginaMundo.findMany({
    where: campanhaAcessivel, select: { id: true, titulo: true }, orderBy: [{ titulo: "asc" }, { id: "asc" }],
  });
  const id = paginas.find(pagina => pagina.id === escolhida)?.id ?? paginas[0]?.id;
  const criando = podeEditar && nova;
  const pagina = id && !criando
    ? await prisma.paginaMundo.findFirst({
      where: { id, ...campanhaAcessivel }, select: { id: true, titulo: true, conteudo: true, versao: true },
    })
    : null;

  return (
    <div className="vtt-mundo">
      <aside className="vtt-mundo-indice" aria-label="Páginas do mundo">
        <h2>Mundo</h2>
        {podeEditar && <Link href={caminho + "&novo=1"} className="vtt-campanha-acao">+ Nova página</Link>}
        {!!paginas.length && (
          <ul>{paginas.map(item => <li key={item.id}>
            <Link href={caminho + "&pagina=" + item.id} aria-current={item.id === pagina?.id ? "page" : undefined}>
              {item.titulo}
            </Link>
          </li>)}</ul>
        )}
      </aside>
      <div className="vtt-mundo-pagina">
        {criando ? <FormularioMundo key="nova" campanhaId={campanhaId} />
          : pagina && podeEditar && editar ? <FormularioMundo key={pagina.id} campanhaId={campanhaId} pagina={pagina} />
          : pagina ? (
            <article>
              <div className="vtt-mundo-cabecalho">
                <h2>{pagina.titulo}</h2>
                {podeEditar && <Link className="vtt-campanha-acao"
                  href={caminho + "&pagina=" + pagina.id + "&editar=1"}>Editar página</Link>}
              </div>
              <p className="vtt-mundo-conteudo">{pagina.conteudo || "Esta página ainda está vazia."}</p>
            </article>
          ) : <p>O mestre ainda não publicou páginas do mundo.</p>}
      </div>
    </div>
  );
}
