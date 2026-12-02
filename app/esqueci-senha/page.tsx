import { pedirRecuperacao } from "../conta/actions";
import FormularioConta from "../conta/formulario-conta";
import TelaConta from "../conta/tela-conta";

export default function EsqueciSenha() {
  return (
    <TelaConta titulo="Esqueci minha senha">
      <p className="mt-3 text-sm">Informe o e-mail que você usa no VTTETAS.</p>
      <FormularioConta action={pedirRecuperacao} botao="Enviar link de recuperação" tipo="email" />
    </TelaConta>
  );
}