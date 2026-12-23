import Link from "next/link";
import { prisma } from "../../../lib/prisma";
import AreaDashboard from "../area-dashboard";
import styles from "../dashboard.module.css";

async function ListaCampanhas({ usuarioId }: { usuarioId: string }) {
  const campanhas = await prisma.campanha.findMany({
    where: {
      encerradaEm: null,
      OR: [
        { mestreId: usuarioId },
        { participacoes: { some: { usuarioId } } },
      ],
    },
    select: {
      id: true,
      nome: true,
      sistema: true,
      sinopse: true,
      mestreId: true, capaUrl: true, capaId:true,
    },
    orderBy: { nome: "asc" },
  });

  return (
    <section aria-labelledby="titulo-campanhas">
      <div className={styles.tituloCampanhas}>
        <h1 id="titulo-campanhas">Minhas Campanhas</h1>

        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/campanhas/entrar" className="vtt-inicio-login border border-[#5a4529]">
            Entrar com convite
          </Link>
          <Link href="/dashboard/campanhas/nova" className="vtt-inicio-botao">
            Criar campanha
          </Link>
        </div>
      </div>

      {campanhas.length === 0 ? (
        <p className="text-[#d2c6b5]">Você ainda não participa de nenhuma campanha.</p>
      ) : (
        <ul className={styles.campanhas}>
          {campanhas.map((campanha) => (
            <li key={campanha.id} className="min-w-0">
              <Link href={`/dashboard/campanhas/${campanha.id}`} className={styles.campanha} style={campanha.capaUrl || campanha.capaId ? {backgroundImage:`linear-gradient(0deg,#14100df5,#14100d66),url(${JSON.stringify(campanha.capaId?`/dashboard/campanhas/${campanha.id}/arte?tipo=capa&v=${campanha.capaId}`:campanha.capaUrl)})`,backgroundSize:"cover",backgroundPosition:"center"}:undefined}>
                <p className="mb-1 text-sm text-[var(--vtt-acento)]">
                  {campanha.mestreId === usuarioId ? "Mestre" : "Jogador"}
                </p>

                <h2 className="break-words text-xl font-bold">{campanha.nome}</h2>
                <p className="break-words text-[#d2c6b5]">{campanha.sistema === "Generico" ? "Sistema Genérico" : campanha.sistema}</p>

                {campanha.sinopse && (
                  <p className="mt-3 line-clamp-3 break-words text-sm">{campanha.sinopse}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MinhasCampanhas() {
  return (
    <AreaDashboard secao="/dashboard/campanhas">
      {usuarioId => <ListaCampanhas usuarioId={usuarioId} />}
    </AreaDashboard>
  );
}
