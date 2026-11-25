"use server";

import { redirect } from "next/navigation";
import { criarClienteSupabase } from "../../lib/supabase/server";

export async function sair() {
  const supabase = await criarClienteSupabase();
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    console.error("Erro ao sair:", error.code);
  }

  redirect("/login");
}