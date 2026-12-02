export const dicaSenha = "Use 8 caracteres ou mais, com maiúscula, minúscula, número e um símbolo (!@#$%&*?._-).";

export function senhaValida(senha: FormDataEntryValue | null): senha is string {
  return typeof senha === "string" && senha.length >= 8 && senha.length <= 128 &&
    /[A-Z]/.test(senha) && /[a-z]/.test(senha) && /[0-9]/.test(senha) &&
    /[!@#$%&*?._-]/.test(senha);
}

export function emailValido(email: FormDataEntryValue | null): email is string {
  return typeof email === "string" && email.trim().length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function tokenEmail(valor: FormDataEntryValue | string[] | null | undefined) {
  return typeof valor === "string" && /^[a-zA-Z0-9_-]{32,128}$/.test(valor) ? valor : "";
}