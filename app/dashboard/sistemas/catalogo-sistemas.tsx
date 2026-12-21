import Link from "next/link";
import { sistemasCampanha } from "../campanhas/nova/sistemas-campanha";
import styles from "../dashboard.module.css";
import { materiaisSistemas } from "./materiais-sistemas";

const capas = {
  Jujutsu: "/imgs/vtt-sistemas/kegare-livro.webp",
  Yacidia: "/imgs/vtt-sistemas/yacidia_foda.jpg",
  Generico: null,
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
              aria-hidden="true" style={capas[sistema.id] ? { backgroundImage: `url("${capas[sistema.id]}"), var(--gradiente)` } : { background: "radial-gradient(ellipse at 50% 35%,#69502e,#1d1914 75%)", display: "grid", placeItems: "center", fontSize: "4rem", color: "#e8c48c" }}>
                {sistema.id === "Generico" ? "▦" : null}
              </div>
            <div className={styles.sistemaInfo}>
              <Titulo>{resumo && !material
                ? <Link href={`/dashboard/sistemas#${id}`}>{sistema.nome}</Link>
                : sistema.nome}</Titulo>
              {sistema.id === "Yacidia" && <p className={styles.estado}>Em teste</p>}
              {sistema.id === "Generico" && <p className={styles.estado}>Monte sua própria ficha</p>}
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
