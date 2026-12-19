import Link from "next/link";
import { prisma } from "../../../lib/prisma";
import AreaDashboard from "../area-dashboard";
import { resumirFicha, resumirFichaYacidia } from "../campanhas/[id]/resumo-ficha";
import styles from "../dashboard.module.css";
import CartaoPersonagem from "./cartao-personagem";
import estilosCartao from "./cartao-personagem.module.css";

async function ListaPersonagens({ usuarioId }: { usuarioId: string }) {
  const personagens = await prisma.personagem.findMany({
    where: { usuarioId },
    select: {
      id: true,
      nome: true,
      dados: true,
      campanhaId: true,
      participacao: { select: { campanha: { select: { nome: true, sistema: true, encerradaEm: true } } } },
    },
    orderBy: { nome: "asc" },
  });

  return (
    <>
      <h1 className={styles.titulo}>Meus Personagens</h1>
      {personagens.length === 0 ? (
        <p className={styles.vazio}>Você ainda não tem personagens. <Link className={styles.link} href="/dashboard/campanhas">Abra uma campanha</Link> para criar o primeiro.</p>
      ) : (
        <ul className={estilosCartao.grade}>
          {personagens.map(personagem => {
            const { id, dados, campanhaId, participacao: { campanha } } = personagem;
            const resumo = campanha.sistema === "Jujutsu" ? resumirFicha(dados)
              : campanha.sistema === "Yacidia" ? resumirFichaYacidia(dados) : undefined;
            return (
              <li key={id}>
                <CartaoPersonagem campanhaId={campanhaId} personagem={personagem} titulo="h2"
                  subtitulo={campanha.nome} encerrada={Boolean(campanha.encerradaEm)}
                  especie={resumo?.especie} estilo={resumo?.estilo} nivel={resumo?.nivel} />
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
