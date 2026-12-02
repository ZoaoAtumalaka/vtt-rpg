import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { tokenEmail } from "../../lib/senha";
import { redefinirSenha } from "../conta/actions";
import FormularioConta from "../conta/formulario-conta";
import TelaConta from "../conta/tela-conta";

export const metadata: Metadata = { title: "Definir nova senha", referrer: "no-referrer" };

type Props = { searchParams: Promise<{ token_hash?: string | string[] }> };

async function NovaSenha({ searchParams }: Props) {
  const token = tokenEmail((await searchParams).token_hash);
  return (
    <>
      {token ? (
        <FormularioConta action={redefinirSenha} botao="Salvar nova senha" tipo="senha" token={token} />
      ) : (
        <p className="mt-3 text-sm">Abra o link que o VTTETAS enviou para o seu e-mail.</p>
      )}
      <p className="vtt-auth-alternativa"><Link href="/esqueci-senha">Pedir outro link</Link></p>
    </>
  );
}

export default function RedefinirSenha(props: Props) {
  return (
    <TelaConta titulo="Definir nova senha">
      <Suspense fallback={<p className="mt-3">Carregando…</p>}>
        <NovaSenha {...props} />
      </Suspense>
    </TelaConta>
  );
}