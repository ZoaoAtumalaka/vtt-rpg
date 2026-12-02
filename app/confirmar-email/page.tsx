import type { Metadata } from "next";
import { Suspense } from "react";
import { tokenEmail } from "../../lib/senha";
import { confirmarEmail, reenviarConfirmacao } from "../conta/actions";
import FormularioConta from "../conta/formulario-conta";
import TelaConta from "../conta/tela-conta";

export const metadata: Metadata = { title: "Confirmar e-mail", referrer: "no-referrer" };

type Props = { searchParams: Promise<{ token_hash?: string | string[] }> };

async function Confirmacao({ searchParams }: Props) {
  const token = tokenEmail((await searchParams).token_hash);
  return (
    <>
      {token && <FormularioConta action={confirmarEmail} botao="Confirmar meu e-mail" token={token} />}
      <details className="mt-4" open={token ? undefined : true}>
        <summary className="cursor-pointer text-sm">Pedir novo e-mail de confirmação</summary>
        <FormularioConta action={reenviarConfirmacao} botao="Reenviar confirmação" tipo="email" />
      </details>
    </>
  );
}

export default function ConfirmarEmail(props: Props) {
  return (
    <TelaConta titulo="Confirmar e-mail">
      <Suspense fallback={<p className="mt-3">Carregando…</p>}>
        <Confirmacao {...props} />
      </Suspense>
    </TelaConta>
  );
}
