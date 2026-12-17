import Image from "next/image";
import Link from "next/link";
import { personagemEstaMorto } from "../../../lib/estado-personagem";
import { prisma } from "../../../lib/prisma";
import { lerIdRetrato, urlRetrato } from "../../../lib/retrato-personagem";
import AreaDashboard from "../area-dashboard";
import styles from "../dashboard.module.css";

async function ListaPersonagens({ usuarioId }: { usuarioId: string }) {
  const personagens = await prisma.personagem.findMany({
    where: { usuarioId },
    select: {
      id: true,
      nome: true,
      dados: true,
      campanhaId: true,
      participacao: { select: { campanha: { select: { nome: true, encerradaEm: true } } } },
    },
    orderBy: { nome: "asc" },
  });

  return (
    <>
      <h1 className={styles.titulo}>Meus Personagens</h1>
      {personagens.length === 0 ? (
        <p className={styles.vazio}>Você ainda não tem personagens. <Link className={styles.link} href="/dashboard/campanhas">Abra uma campanha</Link> para criar o primeiro.</p>
      ) : (
        <ul className={styles.personagens}>
          {personagens.map((personagem, indice) => {
            const { id, nome, dados, campanhaId, participacao: { campanha } } = personagem;
            const retrato = lerIdRetrato(dados);
            return (
              <li key={id}>
                <Link className={styles.personagem} href={`/dashboard/campanhas/${campanhaId}/personagens/${id}`}>
                  <div className={styles.retrato}>
                    <span aria-hidden="true">{Array.from(nome.trim())[0] || "?"}</span>
                    {retrato && (
                      <Image src={urlRetrato(campanhaId, id, retrato)} alt="" fill unoptimized
                        loading={indice < 2 ? "eager" : "lazy"} />
                    )}
                  </div>
                  <div className={styles.personagemInfo}>
                    <h2>{nome}</h2>
                    <p>{campanha.nome}</p>
                    {campanha.encerradaEm && <p className={styles.estado}>Campanha encerrada</p>}
                    {personagemEstaMorto(dados) && <p className={styles.estado}>Morto</p>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function MeusPersonagens() {
  return (
    <AreaDashboard secao="/dashboard/personagens">
      {usuarioId => <ListaPersonagens usuarioId={usuarioId} />}
    </AreaDashboard>
  );
}
