import AreaDashboard from "../area-dashboard";
import styles from "../dashboard.module.css";
import CatalogoSistemas from "./catalogo-sistemas";

export default function Sistemas() {
  return (
    <AreaDashboard secao="/dashboard/sistemas">
      {() => (
        <>
          <h1 className={styles.titulo}>Sistemas</h1>
          <CatalogoSistemas />
        </>
      )}
    </AreaDashboard>
  );
}
