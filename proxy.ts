import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !chave) {
    throw new Error("Confira a configuração do Supabase no .env.local.");
  }

  let resposta = NextResponse.next({ request });

  const supabase = createServerClient(url, chave, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesAtualizados, cabecalhos) {
        for (const { name, value } of cookiesAtualizados) {
          request.cookies.set(name, value);
        }

        resposta = NextResponse.next({ request });

        for (const { name, value, options } of cookiesAtualizados) {
          resposta.cookies.set(name, value, options);
        }

        for (const [nome, valor] of Object.entries(cabecalhos)) {
          resposta.headers.set(nome, valor);
        }
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    const login = NextResponse.redirect(new URL("/login", request.url), 303);
    for (const cookie of resposta.cookies.getAll()) login.cookies.set(cookie);
    return login;
  }

  return resposta;
}

export const config = {
  matcher: "/dashboard/:path*",
};