import Link from "next/link";
import { sistemasCampanha } from "../campanhas/nova/sistemas-campanha";
import styles from "../dashboard.module.css";
import { materiaisSistemas } from "./materiais-sistemas";

const capas = {
  Jujutsu: "/imgs/vtt-sistemas/kegare-livro.webp",
  Yacidia: "/imgs/vtt-sistemas/yacidia_foda.jpg",
} as const;

export default function CatalogoSistemas({ resumo = false }: { resumo?: boolean }) {
  const Titulo = resumo ? "h3" : "h2";

  return (
    <ul className={styles.sistemas}>
      {sistemasCampanha.map(sistema => {
        const material = materiaisSistemas[sistema.id];
        const id = sistema.id.toLowerCase();
        const conteudo = (
          <>
            <div className={styles.capaSistema} data-tom={sistema.disponivel ? "cobre" : "verde"}
              aria-hidden="true" style={{ backgroundImage: `url("${capas[sistema.id]}"), var(--gradiente)` }} />
            <div className={styles.sistemaInfo}>
              <Titulo>{resumo && !material
                ? <Link href={`/dashboard/sistemas#${id}`}>{sistema.nome}</Link>
                : sistema.nome}</Titulo>
              {!sistema.disponivel && <p className={styles.estado}>Em desenvolvimento</p>}
            </div>
          </>
        );
        return (
          <li key={sistema.id} id={resumo ? undefined : id} className={styles.sistema}>
            {material ? (
              <a href={material} target="_blank" rel="noopener noreferrer" className={styles.sistemaLink}
                aria-label={`Abrir material de ${sistema.nome} em nova aba`}>
                {conteudo}
              </a>
            ) : conteudo}
          </li>
        );
      })}
    </ul>
  );
}
