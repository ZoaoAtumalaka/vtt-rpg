import { dadosClasses } from "./catalogo";

export type FichaStatus = Record<string, string>;
const facesPorRaca: Record<string, number> = {
  Humano: 6, Goblin: 4, Fada: 4, Construto: 10, "Elfo negro": 8, "Elfo branco": 6,
  "Demônio": 8, "Prole demoníaca": 6, "Unicórnio": 8,
};

export function limiteAtributo(ficha: FichaStatus, atributo: string) {
  const base = ficha.Raça === "Elfo negro" ? 30 : 20;
  const bonusInventor = (ficha.Classe === "Inventor" || ficha["Segunda classe"] === "Inventor") && atributo === "Mente" ? 2 : 0;
  return base + bonusInventor + (Number(ficha["Limite extra · " + atributo]) || 0);
}

export function dadosVida(ficha: FichaStatus) {
  const faces = ficha.Raça === "Karáwara" ? Number((ficha["Racial · Dados de Vida por nível"] || "").slice(2)) : facesPorRaca[ficha.Raça];
  if (![4, 6, 8, 10].includes(faces)) throw new Error("Dados raciais de Vida não definidos.");
  const semTecnica = ficha.Raça === "Elfo negro" || !!ficha["Tipo de técnica"] && ficha["Tipo de técnica"] !== "Técnica de assinatura";
  const classe = (ficha["Classe em evolução"] || ficha.Classe) as keyof typeof dadosClasses;
  return {
    faces, quantidade: semTecnica ? 4 : 2,
    tanque: ficha.Função === "Tanque",
    resiliencia: Math.floor((Number(ficha["Resiliência"] || 10) - 10) / 2),
    classe: dadosClasses[classe]?.vida ?? 0,
  };
}

export function rolarVida(ficha: FichaStatus, rolar: (faces: number) => number) {
  const regra = dadosVida(ficha);
  const dados = Array.from({ length: regra.quantidade }, () => ({ faces: regra.faces, valor: rolar(regra.faces) }));
  if (regra.tanque) dados.push({ faces: 12, valor: rolar(12) });
  const ganho = Math.max(1, dados.reduce((n, d) => n + d.valor, 0) + regra.resiliencia + regra.classe);
  return { ganho, dados, resiliencia: regra.resiliencia, classe: regra.classe };
}

export function inicializarStatus(ficha: FichaStatus, rolar: (faces: number) => number) {
  const vida = rolarVida(ficha, rolar);
  ficha["Vida máxima"] = ficha["Vida atual"] = String(vida.ganho);
  ficha["Rolagem de Vida"] = JSON.stringify(vida);
  ficha["Brasa atual"] = ficha["Brasa máxima"] || "0";
  ficha["Brasa inicial"] = ficha["Brasa máxima"] || "0";
  for (const campo of ["Armadura", "Resistência mágica", "Fator de motivação", "Fator de desespero"]) ficha[campo] ||= "0";
  if (ficha.Raça === "Unicórnio") ficha.Movimento = "12";
  else if (ficha.Movimento && ficha.Raça === "Fada") ficha.Movimento = String(Number(ficha.Movimento) + 6);
  return vida;
}

export function ranqueBrasa(ficha: FichaStatus) {
  const brasa = Number(ficha["Brasa máxima"]);
  if (ficha.Raça === "Elfo negro" || ficha["Tipo de técnica"] !== "Técnica de assinatura" || !brasa) return { nome: "Sem potencial de técnica", bonus: 0, vantagem: false };
  if (brasa <= 100) return { nome: "Baixo", bonus: 1, vantagem: false };
  if (brasa <= 300) return { nome: "Intermediário", bonus: 2, vantagem: false };
  if (brasa <= 800) return { nome: "Alto", bonus: 3, vantagem: false };
  if (brasa <= 6400) return { nome: "Superior", bonus: 4, vantagem: false };
  return { nome: "Lendário", bonus: 5, vantagem: true };
}

export function custoBrasa(ficha: FichaStatus, custo: number) {
  const descontoClasse = ficha.Classe === "Mestre de feitiços" && Number(ficha.Nível) >= 8 ? .75 : 1;
  return Math.ceil(custo * descontoClasse * (ficha.Raça === "Elfo branco" ? .5 : 1));
}

export function descansar(ficha:FichaStatus,tipo:unknown,rolar:(faces:number)=>number) {
  if(tipo!=="incompleto"&&tipo!=="longo"&&tipo!=="completo")throw new Error("Tipo de descanso inválido.");
  const maxVida=Number(ficha["Vida máxima"]||0), maxBrasa=Number(ficha["Brasa máxima"]||0);
  const atualVida=Number(ficha["Vida atual"]||maxVida), atualBrasa=Number(ficha["Brasa atual"]||maxBrasa);
  const nivel=Math.min(10,Math.max(1,Number(ficha.Nível)||1));
  const vida=tipo==="completo"?Math.floor(maxVida/2):tipo==="longo"?Array.from({length:nivel},()=>rolar(4)).reduce((a,b)=>a+b,0):0;
  const brasa=Math.floor(maxBrasa*(tipo==="completo"?1:tipo==="longo"?.5:.25));
  if(maxVida>0)ficha["Vida atual"]=String(Math.min(maxVida,atualVida+vida));
  if(maxBrasa>0)ficha["Brasa atual"]=String(Math.min(maxBrasa,atualBrasa+brasa));
  if(tipo==="completo"&&ficha.Exaustão)ficha.Exaustão=String(Math.max(0,Number(ficha.Exaustão)-1));
}
