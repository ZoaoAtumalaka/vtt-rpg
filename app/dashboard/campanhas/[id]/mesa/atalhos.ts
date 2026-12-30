import type { Ferramenta } from "./motor";

export const ferramentas: Record<Ferramenta, {tecla: string; mestre: boolean; caminho: string}> = {
  Selecionar: {tecla:"V", mestre:false, caminho:"M5 3l15 10-7 1 4 6-3 2-4-7-5 5z"},
  Mover: {tecla:"M", mestre:false, caminho:"M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"},
  Régua: {tecla:"R", mestre:false, caminho:"M2 16L16 2l6 6L8 22zM6 12l3 3m0-6 2 2m1-5 3 3"},
  Ping: {tecla:"P", mestre:false, caminho:"M12 22S5 15 5 9a7 7 0 1 1 14 0c0 6-7 13-7 13zM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0"},
  Área: {tecla:"A", mestre:true, caminho:"M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6"},
  Desenhar: {tecla:"D", mestre:true, caminho:"M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4"},
  Névoa: {tecla:"N", mestre:true, caminho:"M4 12a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3 3 0 1 1 3 6H4zM2 16h13m3 0h4M6 20h13"},
};

export const nomes = Object.keys(ferramentas) as Ferramenta[];

export function acaoTecla(tecla: string, editar: boolean) {
  const k = tecla.toUpperCase();
  const f = nomes.find(nome => ferramentas[nome].tecla === k);
  if (f) return editar || !ferramentas[f].mestre ? f : null;
  switch (k) {
    case "+": case "=": return "aproximar";
    case "-": return "afastar";
    case "0": return "enquadrar";
    case "G": return "grade";
    case "F": return "tela";
    case "?": return "ajuda";
    case "ESCAPE": return "cancelar";
    default: return null;
  }
}
