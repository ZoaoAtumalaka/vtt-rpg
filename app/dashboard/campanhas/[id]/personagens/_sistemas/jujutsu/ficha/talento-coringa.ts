import { gruposDeTalentosIniciais, type TalentoJujutsu } from "../criacao/estilos-jujutsu";
import { lerNucleos, numerosNucleos, type NumeroNucleo } from "./nucleos-jujutsu";
import { calcularProgressaoFicha, motivoTalentoDaEvolucao } from "./progressao-jujutsu";

export function calcularTalentoCoringa(ficha: Record<string, unknown>, numero: NumeroNucleo) {
  const nucleos = lerNucleos(ficha.nucleos);
  const obterId = (id: NumeroNucleo) => id === 1 ? ficha.talentoInicialId : nucleos[id].talentoCoringaId;
  const idAtual = obterId(numero);
  const atributos = nucleos[numero].atributos;
  const contexto = calcularProgressaoFicha(atributos ? { ...ficha, atributos } : ficha);
  const outros = new Set(numerosNucleos.filter((id) => id !== numero).map(obterId));
  const adquiridos = new Set(contexto.progressao.evolucoes.map(({ talentoId }) => talentoId));

  function motivo(talento: TalentoJujutsu) {
    if (outros.has(talento.id)) return "Já escolhido em outro núcleo.";
    if (adquiridos.has(talento.id)) return "Já adquirido pela progressão.";
    return motivoTalentoDaEvolucao(contexto, talento, "", []);
  }

  const grupos = gruposDeTalentosIniciais.map(({ nome, talentos }) => ({
    nome,
    talentos: talentos.map((talento) => ({ ...talento, motivo: motivo(talento) })),
  }));
  const atual = grupos.flatMap(({ talentos }) => talentos).find(({ id }) => id === idAtual);
  return { grupos, atual, contexto };
}
