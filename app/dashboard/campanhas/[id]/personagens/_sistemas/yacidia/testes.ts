import { atributos, dadosMaestria, lerFichaYacidia, modificador, pericias } from "./dados";
import { lerDadosRolagem, type ResultadoDado } from "../../_compartilhado/tipos-de-dados";

export type ModoYacidia = "normal" | "vantagem" | "desvantagem";

export function eModoYacidia(modo: unknown): modo is ModoYacidia {
  return modo === "normal" || modo === "vantagem" || modo === "desvantagem";
}

export function atributosDaPericia(nome: string) {
  const pericia = pericias.find(([opcao]) => opcao === nome);
  if (!pericia) return [];
  const base = pericia[1] === "Arcanismo" ? "Mente" : pericia[1];
  return atributos.filter(atributo => base.split(" ou ").includes(atributo));
}

export function prepararTesteYacidia(dados: unknown, atributo: string, pericia?: string) {
  if (!atributos.some(nome => nome === atributo) || (pericia !== undefined && !atributosDaPericia(pericia).some(nome => nome === atributo))) return null;
  const ficha = lerFichaYacidia(dados);
  const valor = Number(ficha[atributo]);
  if (!Number.isInteger(valor) || valor < 1 || valor > 30) return null;
  const maestria = dadosMaestria.find(faces => pericia !== undefined && faces === Number(ficha[pericia])) ?? 0;
  return { atributo, pericia: pericia ?? null, bonus: modificador(valor), maestria };
}

export function rolarTesteYacidia(maestria: (typeof dadosMaestria)[number], modo: ModoYacidia, rolar: (faces: number) => number) {
  const tentativas = Array.from({ length: modo === "normal" ? 1 : 2 }, () => {
    const dados: ResultadoDado[] = [{ faces: 20, valor: rolar(20) }];
    if (maestria) dados.push({ faces: maestria, valor: rolar(maestria) });
    return { dados, total: dados.reduce((total, dado) => total + dado.valor, 0) };
  });
  const segundaMelhor = tentativas.length === 2 && (modo === "vantagem"
    ? tentativas[1].total > tentativas[0].total
    : tentativas[1].total < tentativas[0].total);
  const escolhida = segundaMelhor ? 1 : 0;
  return {
    dado: tentativas[escolhida].dados[0].valor,
    metadados: { sistema: "Yacidia", modo, maestria, escolhida, dados: tentativas.flatMap(item => item.dados) },
  };
}

export function lerTesteYacidia(valor: unknown) {
  if (!valor || typeof valor !== "object" || !("sistema" in valor) || valor.sistema !== "Yacidia"
    || !("modo" in valor) || !eModoYacidia(valor.modo) || !("maestria" in valor)
    || !("escolhida" in valor) || (valor.escolhida !== 0 && valor.escolhida !== 1)) return null;
  const dados = lerDadosRolagem(valor, 20, 0);
  const faces = dadosMaestria.find(opcao => opcao === valor.maestria);
  if (faces === undefined) return null;
  const porTeste = faces ? 2 : 1;
  const quantidade = valor.modo === "normal" ? 1 : 2;
  const escolhida = valor.escolhida;
  if (escolhida >= quantidade || dados.length !== quantidade * porTeste ||
    dados.some((dado, indice) => dado.faces !== (indice % porTeste === 0 ? 20 : faces) || dado.valor < 1)) return null;
  const tentativas = Array.from({ length: quantidade }, (_, indice) => dados.slice(indice * porTeste, (indice + 1) * porTeste));
  return { modo: valor.modo, escolhida, tentativas, maestria: tentativas[escolhida][1]?.valor ?? 0 };
}
