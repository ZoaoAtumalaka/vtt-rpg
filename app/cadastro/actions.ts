"use server";

import { dicaSenha, emailValido, senhaValida } from "../../lib/senha";
import { criarClienteTemporario } from "../../lib/supabase/conta";

export async function validar(_mensagemAnterior: string, formData: FormData) {
  const nome = formData.get("nome");
  const senha = formData.get("senha");
  const email = formData.get("email");

  if (typeof nome !== "string" || !nome.trim() || nome.trim().length > 80) {
    return "Digite um nome de até 80 caracteres.";
  }
  if (!emailValido(email)) return "Digite um e-mail válido.";
  if (!senhaValida(senha)) return dicaSenha;

  const supabase = criarClienteTemporario();
  const { error } = await supabase.auth.signUp({
    email: email.trim(),
    password: senha,
    options: { data: { nome: nome.trim() } },
  });

  if (error) {
    console.warn("Erro no cadastro:", error.code);
    return "Não foi possível concluir o cadastro. Confira seus dados ou tente novamente mais tarde.";
  }

  return "Confira sua caixa de entrada e o spam. Abra a mensagem do VTTETAS para confirmar seu e-mail.";
}