"use server";

import { redirect } from "next/navigation";
import { dicaSenha, emailValido, senhaValida, tokenEmail } from "../../lib/senha";
import { criarClienteTemporario } from "../../lib/supabase/conta";

const linkInvalido = "Este link venceu ou já foi usado. Abra um e-mail mais recente ou solicite outro link.";

export async function pedirRecuperacao(_mensagem: string, formData: FormData) {
  const email = formData.get("email");
  if (!emailValido(email)) return "Digite um e-mail válido.";

  const supabase = criarClienteTemporario();
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) console.warn("Pedido de recuperação:", error.code);

  return "Se houver uma conta com esse e-mail, você receberá um link. Confira a caixa de entrada e o spam.";
}

export async function confirmarEmail(_mensagem: string, formData: FormData) {
  const hash = tokenEmail(formData.get("token"));
  if (!hash) return linkInvalido;

  const supabase = criarClienteTemporario();
  const { error } = await supabase.auth.verifyOtp({ token_hash: hash, type: "email" });
  if (error) return linkInvalido;

  await supabase.auth.signOut({ scope: "local" });
  return "E-mail confirmado. Você já pode entrar pelo login.";
}

export async function redefinirSenha(_mensagem: string, formData: FormData) {
  const hash = tokenEmail(formData.get("token"));
  const senha = formData.get("senha");
  if (!hash) return linkInvalido;
  if (!senhaValida(senha)) return dicaSenha;
  if (senha !== formData.get("confirmacao")) return "As senhas precisam ser iguais.";

  const supabase = criarClienteTemporario();
  const verificacao = await supabase.auth.verifyOtp({ token_hash: hash, type: "recovery" });
  if (verificacao.error || !verificacao.data.session) return linkInvalido;

  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) {
    await supabase.auth.signOut({ scope: "local" });
    return "Não foi possível salvar a senha. Peça outro link e tente com uma senha diferente da anterior.";
  }

  const { error: erroSaida } = await supabase.auth.signOut({ scope: "global" });
  if (erroSaida) console.warn("Não foi possível encerrar as sessões após redefinir a senha:", erroSaida.code);
  redirect("/login?senha=atualizada");
}

export async function reenviarConfirmacao(_mensagem: string, formData: FormData) {
  const email = formData.get("email");
  if (!emailValido(email)) return "Digite um e-mail válido.";

  const supabase = criarClienteTemporario();
  const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
  if (error) console.warn("Reenvio de confirmação:", error.code);

  return "Se esse cadastro estiver aguardando confirmação, enviaremos um novo e-mail.";
}
