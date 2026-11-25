"use server";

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

  return "Login feito com sucesso!";
}