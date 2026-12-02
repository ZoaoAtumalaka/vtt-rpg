"use server";
import { criarClienteSupabase } from "../../lib/supabase/server";
import { redirect } from "next/navigation";

export async function testarLogin(
  _mensagemAnterior: string,
  formData: FormData
) {
  const email = formData.get("email");
  const senha = formData.get("senha");

  if (
    typeof email !== "string" ||
    email.trim() === "" ||
    typeof senha !== "string" ||
    senha === ""
  ) {
    return "Preencha o e-mail e a senha.";
  }

  const supabase = await criarClienteSupabase();

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: senha,
  });

  if (error?.code === "email_not_confirmed") {
    return "Confirme seu e-mail antes de entrar. Você pode pedir outro link abaixo.";
  }
  if (error) return "Não foi possível entrar. Confira o e-mail e a senha.";

  redirect("/dashboard");
}