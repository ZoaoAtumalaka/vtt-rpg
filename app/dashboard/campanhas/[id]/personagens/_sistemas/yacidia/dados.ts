export const racas = [
  "Humano", "Goblin", "Fada", "Construto", "Karáwara", "Elfo negro", "Elfo branco",
  "Demônio", "Prole demoníaca", "Unicórnio",
] as const;

export const funcoes = ["Combatente", "Tanque", "Suporte"] as const;

export const classes = [
  "Atirador", "Inventor", "Larápio", "Guerreiro", "Tropeiro", "Eremita",
  "Santo", "Exorcista", "Bardo", "Alquimista", "Mestre de feitiços",
] as const;

export const atributos = ["Poder", "Mente", "Charme", "Resiliência", "Agilidade"] as const;

export const pericias = [
  ["Acrobacia", "Agilidade"],
  ["Alquimia", "Mente"],
  ["Arcanismo", "Mente"],
  ["Atletismo", "Poder"],
  ["Carisma", "Charme"],
  ["Conhecimento", "Mente"],
  ["Elementalismo", "Arcanismo"],
  ["Espiritualidade", "Mente"],
  ["Furtividade", "Agilidade"],
  ["Intimidação", "Charme ou Poder"],
  ["Mira", "Agilidade"],
  ["Performance", "Charme ou Mente"],
  ["Sagacidade", "Mente"],
  ["Sobrevivência", "Mente"],
] as const;

export const dadosMaestria = [0, 4, 6, 8, 10, 12] as const;
export const camposNarrativos = ["História", "Legado", "Técnica de assinatura ou item encantado"] as const;
export const camposCombate = ["Armadura", "Resistência mágica", "Movimento", "Dano físico", "Dano mágico"] as const;
export const camposRecursos = ["Vida máxima", "Brasa máxima", "Fator de motivação", "Fator de desespero"] as const;
export const recursosComLimite = [
  { nome: "Vida", atual: "Vida atual", maximo: "Vida máxima" },
  { nome: "Brasa", atual: "Brasa atual", maximo: "Brasa máxima" },
] as const;

export function modificador(valor: number) {
  return Math.floor((valor - 10) / 2);
}

export function bonusFormatado(valor: number) {
  return valor >= 0 ? `+${valor}` : String(valor);
}

export function dadosDoFormulario(formulario: FormData) {
  const registros: Record<string, string> = {};

  function lerTexto(campo: string, maximo: number, obrigatorio = false) {
    const entrada = formulario.get(campo);
    if (typeof entrada !== "string") return false;
    const valor = entrada.trim();
    registros[campo] = valor;
    return valor.length <= maximo && (!obrigatorio || valor.length > 0);
  }

  function lerNumero(campo: string, minimo: number, maximo: number, obrigatorio = false) {
    if (!lerTexto(campo, 12, obrigatorio)) return false;
    const valor = registros[campo];
    if (!valor) return !obrigatorio;
    const numero = Number(valor);
    return /^-?\d+$/.test(valor) && numero >= minimo && numero <= maximo;
  }

  function lerOpcao(campo: string, opcoes: readonly string[], obrigatorio = false) {
    return lerTexto(campo, 40, obrigatorio) &&
      ((!obrigatorio && !registros[campo]) || opcoes.includes(registros[campo]));
  }

  if (!lerTexto("Nome", 80, true) || !lerOpcao("Raça", racas, true) ||
      !lerOpcao("Função", funcoes) || !lerOpcao("Classe", classes) ||
      !lerNumero("Nível", 1, 99, true) || !lerTexto("Antecedente", 100)) {
    return { erro: "Confira o nome, a raça, a função, a classe e o nível do personagem." } as const;
  }

  if (!atributos.every(campo => lerNumero(campo, 1, 30, true))) {
    return { erro: "Preencha os cinco atributos com valores inteiros entre 1 e 30." } as const;
  }

  if (!camposRecursos.every(campo => lerNumero(campo, campo === "Vida máxima" ? 1 : 0, 999999)) ||
      !camposCombate.every(campo => lerNumero(campo, campo.startsWith("Dano") ? -999999 : 0, 999999))) {
    return { erro: "Confira os valores de recursos e combate." } as const;
  }

  if (!pericias.every(([campo]) => lerOpcao(campo, dadosMaestria.map(String), true))) {
    return { erro: "Confira os dados de maestria das perícias." } as const;
  }

  if (!camposNarrativos.every(campo => lerTexto(campo, 4000))) {
    return { erro: "Cada campo narrativo aceita até 4.000 caracteres." } as const;
  }

  for (const { nome, atual, maximo } of recursosComLimite) {
    if (nome === "Brasa" && registros["Raça"] === "Elfo negro") {
      registros[atual] = "0";
      registros[maximo] = "0";
    } else if (!lerNumero(atual, 0, 999999) ||
        (registros[atual] && (!registros[maximo] || Number(registros[atual]) > Number(registros[maximo])))) {
      return { erro: `${nome} atual precisa estar entre zero e o valor máximo.` } as const;
    }
  }

  const { Nome: nome, ...ficha } = registros;
  return { nome, ficha } as const;
}

export function objetoSalvo(valor: unknown): Record<string, unknown> {
  return valor !== null && typeof valor === "object" && !Array.isArray(valor)
    ? valor as Record<string, unknown>
    : {};
}

export function lerFichaYacidia(dados: unknown) {
  const ficha = objetoSalvo(objetoSalvo(dados).yacidia);
  return Object.fromEntries(
    Object.entries(ficha).filter((entrada): entrada is [string, string] => typeof entrada[1] === "string"),
  );
}
