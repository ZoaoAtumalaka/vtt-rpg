import { comprimirRetrato } from "../../../../../../../lib/comprimir-retrato";

export async function prepararRetrato(formulario: FormData) {
  const arquivo = formulario.get("retrato");
  if (arquivo instanceof File && arquivo.size > 0) {
    formulario.set("retrato", await comprimirRetrato(arquivo));
  } else {
    formulario.delete("retrato");
  }
}
