import { aplicarMaestrias } from "./progressao";
import { categoriasMagia } from "./magia";
import { limiteAtributo } from "./status";
import { antecedentes, dadosClasses, legados } from "./catalogo";
import { antecedentesExtras, legadosClassicos, maximoDeAntecedentes } from "./multiclasse";
import { atributos, lerDistribuicao } from "./rolar-atributos";
import { bonusDaRaca, lerTracosRaciais, prefixoRacial } from "./tracos-raciais";

export { atributos };

export const racas = [
  "Humano", "Goblin", "Fada", "Construto", "Karáwara", "Elfo negro", "Elfo branco",
  "Demônio", "Prole demoníaca", "Unicórnio",
] as const;

export const funcoes = ["Combatente", "Tanque", "Suporte"] as const;

export const classes = Object.keys(dadosClasses) as (keyof typeof dadosClasses)[];

export const pericias = [
  ["Destreza", "Agilidade"],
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
export const tecnicaLegada = "Técnica de assinatura ou item encantado";
export const camposDetalhes = ["História", "Aparência", "Personalidade", "Anotações gerais", "Aliados"] as const;
export const aparenciasAtributo = {
  Poder: "vigor",
  Mente: "intelecto",
  Charme: "emocao",
  Resiliência: "barreiras",
  Agilidade: "agilidade",
} as const;

export function lerDetalhesDoFormulario(formulario: FormData) {
  const detalhes: Record<string, string> = {};
  for (const campo of camposDetalhes) {
    const entrada = formulario.get(campo);
    const texto = typeof entrada === "string" ? entrada.trim() : "";
    if (texto.length > 4000) return { erro: `${campo} aceita até 4.000 caracteres.` } as const;
    detalhes[campo] = texto;
  }
  if (!detalhes.História) return { erro: "Preencha a história do personagem." } as const;
  return { detalhes } as const;
}
export const tiposTecnica = ["Técnica de assinatura", "Item encantado", "Sem técnica"] as const;
export const camposTecnica = ["Conceito", "Habilidades", "Limites"] as const;
export const legendaTecnica = "Nome da técnica ou item";
export const camposCombate = ["Armadura", "Resistência mágica", "Movimento", "Dano físico", "Dano mágico"] as const;
export const fatoresSemLimite = ["Fator de motivação", "Fator de desespero", "Zelo"] as const;
export const camposRecursos = ["Vida máxima", "Brasa máxima", ...fatoresSemLimite] as const;
export const recursosComLimite = [
  { nome: "Vida", atual: "Vida atual", maximo: "Vida máxima" },
  { nome: "Brasa", atual: "Brasa atual", maximo: "Brasa máxima" },
] as const;

export function modificador(valor: number) {
  return valor;
}

export function bonusFormatado(valor: number) {
  return valor >= 0 ? `+${valor}` : String(valor);
}

export function dadosDoFormulario(formulario: FormData, criacao = false, preverMaestrias = false) {
  const registros: Record<string, string> = {};

  function lerTexto(campo: string, maximo: number, obrigatorio = false) {
    const entrada = formulario.get(campo);
    if (entrada === null && !obrigatorio) {
      registros[campo] = "";
      return true;
    }
    if (typeof entrada !== "string") return false;
    const valor = entrada.trim();
    registros[campo] = valor;
    return valor.length <= maximo && (!obrigatorio || valor.length > 0);
  }

  function lerNumero(campo: string, minimo: number, maximo: number, obrigatorio = false) {
    if (!lerTexto(campo, maximo === Number.MAX_SAFE_INTEGER ? 16 : 12, obrigatorio)) return false;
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
      !lerOpcao("Função", funcoes, criacao) || !lerOpcao("Classe", classes) ||
      !lerNumero("Nível", 1, 10, true) || !lerTexto("Antecedente", 100)) {
    return { erro: "Confira o nome, a raça, a função, a classe e o nível do personagem." } as const;
  }

  const periciasDisponiveis = pericias.map(([nome]) => nome);
  const raca = registros.Raça;
  const tracos = lerTracosRaciais(formulario, raca, periciasDisponiveis, criacao);
  if (tracos.erro !== undefined) return { erro: tracos.erro } as const;
  Object.assign(registros, tracos.dados);

  if (criacao) {
    registros["Nível"] = "1";
    let valores: number[] | null = null;
    try {
      const lerJson = (campo: string) => {
        const valor = formulario.get(campo);
        return typeof valor === "string" && valor.length < 180 ? JSON.parse(valor) : null;
      };
      valores = lerDistribuicao(lerJson("rolagens"), lerJson("distribuicao"));
    } catch {
      return { erro: "As rolagens de atributos são inválidas." } as const;
    }
    if (!valores) return { erro: "Role os atributos e distribua os cinco resultados." } as const;
    atributos.forEach((campo, indice) => {
      const bonusClasse = campo === "Mente" && registros.Classe === "Inventor" ? 2 : 0;
      registros[campo] = String(Math.min(limiteAtributo(registros, campo), valores[indice] + bonusClasse + bonusDaRaca(raca, campo, tracos.dados)));
    });
  } else if (!atributos.every(campo => lerNumero(campo, -40, 40, true))) {
    return { erro: "Preencha os cinco atributos com valores inteiros entre -40 e 40." } as const;
  }

  if (!camposRecursos.every(campo => lerNumero(campo, campo === "Vida máxima" ? 1 : 0, fatoresSemLimite.some(f => f === campo) ? Number.MAX_SAFE_INTEGER : 999999)) ||
      !camposCombate.every(campo => lerNumero(campo, campo.startsWith("Dano") ? -999999 : 0, 999999))) {
    return { erro: "Confira os valores de recursos e combate." } as const;
  }

  if (!criacao && !pericias.every(([campo]) => lerOpcao(campo, dadosMaestria.map(String), true))) {
    return { erro: "Confira os dados de maestria das perícias." } as const;
  }

  if (!["Legado", tecnicaLegada, "Inventário"].every(campo => lerTexto(campo, 4000)) ||
      !lerOpcao("Categoria da técnica", categoriasMagia) || !lerOpcao("Tipo de técnica", tiposTecnica, criacao) || !lerTexto(legendaTecnica, 100) ||
      !camposTecnica.every(campo => lerTexto(campo, 4000)) || !lerNumero("Custo em Brasa", 0, 999999)) {
    return { erro: "Cada campo narrativo aceita até 4.000 caracteres." } as const;
  }

  const tipo = registros["Tipo de técnica"];
  if (tipo && tipo !== "Sem técnica" && (!registros[legendaTecnica] || !registros.Conceito)) {
    return { erro: "Preencha o nome e o conceito da técnica ou do item." } as const;
  }
  if (registros["Raça"] === "Elfo negro" && tipo === "Técnica de assinatura") {
    return { erro: "Elfos negros não usam técnica de assinatura." } as const;
  }
  if (criacao && tipo !== "Técnica de assinatura") registros["Brasa máxima"] = "1";
  if (criacao && tipo === "Técnica de assinatura" && (!Number(registros["Brasa máxima"]) || Number(registros["Brasa máxima"]) > 6400)) {
    return { erro: "Na criação, uma técnica precisa de 1 a 6.400 de Brasa." } as const;
  }

  const extras = [...new Set(formulario.getAll("antecedenteExtra").map(String))];
  const personalizado = formulario.get("Tipo de antecedente") === "personalizado";
  if (extras.length > maximoDeAntecedentes - 1 || extras.includes(registros.Antecedente) ||
      extras.some(nome => !antecedentes.some(a => a.nome === nome))) {
    return { erro: `Escolha de 1 a ${maximoDeAntecedentes} antecedentes diferentes.` } as const;
  }
  if (extras.length && !registros.Antecedente) return { erro: "Escolha o antecedente principal." } as const;
  registros["Antecedentes extras"] = extras.length ? JSON.stringify(extras) : "";
  registros["Tipo de antecedente"] = personalizado ? "personalizado" : "";
  if (personalizado) {
    if (criacao && !legados.includes(registros.Legado)) return { erro: "Escolha um legado da lista." } as const;
    const completo = lerTexto("Antecedente", 100, true) && lerTexto("Legado", 4000, true) &&
      [1, 2].every(numero => lerOpcao(`Perícia do antecedente ${numero}`, periciasDisponiveis, true) &&
        lerOpcao(`Classe do antecedente ${numero}`, classes, true) &&
        lerTexto(`Item do antecedente ${numero}`, 200, numero === 1));
    if (!completo || registros["Perícia do antecedente 1"] === registros["Perícia do antecedente 2"] ||
        registros["Classe do antecedente 1"] === registros["Classe do antecedente 2"]) {
      return { erro: "O antecedente próprio precisa de um legado, duas perícias diferentes, duas classes diferentes e um ou dois itens." } as const;
    }
  }

  if (criacao) {
    const detalhes = lerDetalhesDoFormulario(formulario);
    if (detalhes.erro !== undefined) return { erro: detalhes.erro } as const;
    Object.assign(registros, detalhes.detalhes);
    if (personalizado) {
      registros["Inventário"] = [registros["Item do antecedente 1"], registros["Item do antecedente 2"]].filter(Boolean).join("\n");
    }
    const pronto = antecedentes.find(opcao => opcao.nome === registros.Antecedente);
    if (!personalizado && !pronto) return { erro: "Escolha ou crie um antecedente." } as const;
    if (personalizado) registros["Legado do antecedente próprio"] = registros.Legado;
    const todos = [...(personalizado ? [] : [pronto]), ...antecedentesExtras(registros).map(n => antecedentes.find(a => a.nome === n))];
    const classe = classes.find(opcao => opcao === registros.Classe);
    const daClasse: Readonly<Record<string, number>> = classe ? dadosClasses[classe].pericias : {};
    for (const [nome] of pericias) {
      const doAntecedente = todos.reduce((total, item) => total + (item?.pericias[nome] ?? 0),
        personalizado ? Number([registros["Perícia do antecedente 1"], registros["Perícia do antecedente 2"]].includes(nome)) : 0);
      const bonusLarapio = classe === "Larápio" && nome === "Furtividade" ? 2 : 0;
      const racial = Number(raca === "Karáwara" && registros[prefixoRacial + "Perícia racial"] === nome);
      const nivel = (daClasse[nome] ?? 0) + doAntecedente + bonusLarapio + racial;
      registros[nome] = String(dadosMaestria[Math.min(nivel, dadosMaestria.length - 1)]);
    }
    if (!preverMaestrias) {
      try { aplicarMaestrias(registros, formulario.getAll("maestriaInicial").map(String), periciasDisponiveis, 2); }
      catch (e) { return { erro: e instanceof Error ? e.message : "Confira as maestrias iniciais." } as const; }
    }
    if (classe) {
      const classicos = legadosClassicos(registros, classe);
      const escolhido = String(formulario.get("Legado escolhido") || "");
      const temLegado = personalizado || todos.some(item => item?.legado);
      registros.Legado = classicos.includes(escolhido) ? escolhido : classicos[0] ?? (temLegado ? "Ambicioso" : "");
    } else if (!personalizado) {
      registros.Legado = todos.find(item => item?.legado)?.legado ?? "";
    }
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

  registros["Versão atributos"] = "2";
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
  const normalizada = Object.fromEntries(
    Object.entries(ficha).filter((entrada): entrada is [string, string] => typeof entrada[1] === "string"),
  );
  // A perícia "Acrobacia" passou a se chamar "Destreza"; fichas antigas mantêm o dado.
  if (normalizada.Acrobacia !== undefined) {
    normalizada.Destreza ??= normalizada.Acrobacia;
    delete normalizada.Acrobacia;
  }
  for (const campo of ["Perícia do antecedente 1", "Perícia do antecedente 2", prefixoRacial + "Perícia racial"]) {
    if (normalizada[campo] === "Acrobacia") normalizada[campo] = "Destreza";
  }
  if (normalizada["Versão atributos"] !== "2") {
    for (const atributo of atributos) {
      const valor = normalizada[atributo];
      if (valor !== undefined && valor !== "" && Number.isFinite(Number(valor))) {
        normalizada[atributo] = String(Math.floor((Number(valor) - 10) / 2));
      }
    }
    normalizada["Versão atributos"] = "2";
  }
  return normalizada;
}
