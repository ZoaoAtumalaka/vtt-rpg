import Tutorial from "./tour-site";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { criarClienteSupabase } from "../../lib/supabase/server";
import { sair } from "./actions";
import { atalhosDashboard } from "./atalhos-dashboard";
import styles from "./dashboard.module.css";

type Props = { secao: string; children: (usuarioId: string) => ReactNode };

async function ConteudoDashboard({ secao, children }: Props) {
  await connection();
  const supabase = await criarClienteSupabase();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  return (
    <div className={styles.area}>
      <header className={styles.cabecalho}>
        <nav className={`vtt-inicio-barra ${styles.barra}`} aria-label="Navegação do painel">
          <Link href="/dashboard" className={`vtt-inicio-marca ${styles.marca}`}
            aria-label="VTTETAS, início">
            VT<span>TETAS</span> <span className={styles.simbolo} aria-hidden="true">(⊙)(⊙)</span>
          </Link>
          <div className={styles.navegacao}>
            <Link data-tour="inicio" href="/dashboard" aria-current={secao === "/dashboard" ? "page" : undefined}>Início</Link>
            {atalhosDashboard.map(({ href, titulo }) => (
              <Link data-tour={href.split("/").pop()} key={href} href={href} aria-current={secao === href ? "page" : undefined}>{titulo}</Link>
            ))}
          </div>
          <div className={styles.conta}>
            <Tutorial usuario={user.id} feito={user.user_metadata?.tour_site_v1 === true} />
            <Link data-tour="perfil" href="/dashboard/perfil">Meu perfil</Link>
            <form action={sair}><button type="submit">Sair</button></form>
          </div>
        </nav>
      </header>
      <main className={styles.conteudo}>{children(user.id)}</main>
    </div>
  );
}

export default function AreaDashboard(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Carregando painel…</p>}>
      <ConteudoDashboard {...props} />
    </Suspense>
  );
}
