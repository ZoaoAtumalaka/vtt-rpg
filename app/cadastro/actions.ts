"use server";

export async function validar(_mensagemAnterior: string, formData: FormData) {
  const nome = formData.get("nome");

  if (typeof nome !== "string" || nome.trim() === "") {
    return "Digite seu nome.";
  }

  const senha = formData.get("senha");

  if (typeof senha !== "string" || senha.length < 8) {
    return "A senha precisa ter pelo menos 8 caracteres.";
  }

  const temMaiuscula = /[A-Z]/.test(senha);
  const temMinuscula = /[a-z]/.test(senha);
  const temNumero = /[0-9]/.test(senha);
  const temEspecial = /[!@#$%&*?._-]/.test(senha);
  
  //senha forte maneira
  if (!temMaiuscula || !temMinuscula || !temNumero || !temEspecial) {
    return "Use uma maiúscula, uma minúscula, um número e um símbolo (!@#$%&*?._-)."; }

  return "Usuário cadastrado com sucesso!";
}