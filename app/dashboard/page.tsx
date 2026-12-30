import Instalar from "./instalar";
import Link from "next/link";
import { redirect } from "next/navigation";
import AreaDashboard from "./area-dashboard";
import { arteDashboard, atalhosDashboard } from "./atalhos-dashboard";
import CarrosselDashboard from "./carrossel-dashboard";
import CatalogoSistemas from "./sistemas/catalogo-sistemas";
import styles from "./dashboard.module.css";

type Props = { searchParams: Promise<{ aba?: string | string[] }> };

async function InicioDashboard({ searchParams }: Props) {
  const { aba } = await searchParams;
  if (aba === "personagens") redirect("/dashboard/personagens");
  if (aba === "campanhas") redirect("/dashboard/campanhas");

  return (
    <>
      <CarrosselDashboard />

      <section className={styles.secao} aria-labelledby="atalhos">
        <div className={styles.tituloSecao}><h2 id="atalhos">Atalhos</h2><Instalar/></div>
        <ul className={styles.atalhos}>
          {atalhosDashboard.map(atalho => (
            <li key={atalho.href}>
              <Link href={atalho.href} className={styles.atalho} data-tom={atalho.tom}>
                {atalho.arte && (
                  <span className={styles.arteAtalho} aria-hidden="true" style={{ backgroundImage: arteDashboard(atalho.arte) }} />
                )}
                <span className={styles.atalhoTexto}>{atalho.titulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.secao} aria-labelledby="sistemas">
        <div className={styles.tituloSecao}>
          <h2 id="sistemas">Sistemas</h2>
          <Link href="/dashboard/sistemas" className={styles.link}>Ver catálogo <span aria-hidden="true">→</span></Link>
        </div>
        <CatalogoSistemas resumo />
      </section>
    </>
  );
}

export default function Dashboard({ searchParams }: Props) {
  return (
    <AreaDashboard secao="/dashboard">
      {() => <InicioDashboard searchParams={searchParams} />}
    </AreaDashboard>
  );
}
