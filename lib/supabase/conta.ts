import "server-only";

import { createClient } from "@supabase/supabase-js";

function criarClienteSemCookies(chave?: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !chave) throw new Error("Configuração do Supabase incompleta.");

  return createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function criarClienteTemporario() {
  return criarClienteSemCookies(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

export function criarClienteAdmin() {
  return criarClienteSemCookies(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function nomeDaConta(nome: unknown) {
  return typeof nome === "string" ? nome.trim() : "";
}

export async function autenticarComSenhaAtual(email: string, usuarioId: string, senha: string) {
  const cliente = criarClienteTemporario();
  const { data, error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (error || !data.session || data.user?.id !== usuarioId) return null;
  return cliente;
}