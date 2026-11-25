import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function criarClienteSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !chave) {
    throw new Error("Confira a URL e a chave publicável no .env.local.");
  }

  const cookiesDaRequisicao = await cookies();

  return createServerClient(url, chave, {
    cookies: {
      getAll() {
        return cookiesDaRequisicao.getAll();
      },
      setAll(cookiesParaSalvar) {
        for (const { name, value, options } of cookiesParaSalvar) {
          cookiesDaRequisicao.set(name, value, options);
        }
      },
    },
  });
}