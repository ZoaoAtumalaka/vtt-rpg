import { dadosClasses, dadosFuncoes, habilidadesIniciais } from "./catalogo";
import { tabelasLegado, habilidadesClasse } from "./progressao-catalogo";
import { limiteAtributo, rolarVida, type FichaStatus, type RolagemVida } from "./status";
import { atributos } from "./rolar-atributos";
import { legadosDaClasse, maximoPorClasse, niveisDeClasse } from "./multiclasse";

const etapasMaestria = [0, 4, 6, 8, 10, 12];
export type Progresso = {
  sessao: number; ultimaSubida: number; meta: boolean;
  feitos: { indice: number; sessao: number }[];
  fixados: number[]; bloqueadosSessao: number[];
};
// Trilha 1 é o legado da classe principal; trilha 2, o da segunda classe.
export type Trilha = 1 | 2;
export type EscolhaSubida = { trilha?: Trilha; novaClasse?: string; novoLegado?: string };
const chaveDoProgresso = (trilha: Trilha) => trilha === 2 ? "Progresso do segundo legado" : "Progresso de legado";
export function trilhaPadrao(ficha: FichaStatus): Trilha {
  return ficha["Segunda classe"] && niveisDeClasse(ficha).nivel1 >= maximoPorClasse ? 2 : 1;
}
// Visão da ficha com o legado e o nível de uma trilha. Sessão e meta da função são do personagem.
export function fichaDaTrilha(ficha: FichaStatus, trilha: Trilha = 1): FichaStatus {
  const { nivel1, nivel2 } = niveisDeClasse(ficha);
  if (trilha === 1) return ficha["Segunda classe"] ? { ...ficha, Nível: String(nivel1) } : ficha;
  const { sessao, ultimaSubida, meta } = lerProgresso(ficha);
  let salvo = {};
  try { salvo = JSON.parse(ficha["Progresso do segundo legado"] || "{}") || {}; } catch {}
  return {
    ...ficha, Nível: String(nivel2), Legado: ficha["Legado da segunda classe"] || ficha.Legado || "",
    "Progresso de legado": JSON.stringify({ feitos: [], fixados: [], bloqueadosSessao: [], ...salvo, sessao, ultimaSubida, meta }),
  };
}
export function lerProgresso(ficha: FichaStatus): Progresso {
  try {
    const p = JSON.parse(ficha["Progresso de legado"] || "null");
    if (p && Number.isInteger(p.sessao) && p.sessao >= 1 && Number.isInteger(p.ultimaSubida) && typeof p.meta === "boolean" && Array.isArray(p.feitos)) {
      const tabela = feitosDaFicha(ficha);
      const valido = (i: unknown): i is number => typeof i === "number" && Number.isInteger(i) && i >= 0 && i < tabela.length;
      const indices = (v: unknown): number[] => Array.isArray(v) ? [...new Set(v.filter(valido))] : [];
      return {
        sessao: p.sessao, ultimaSubida: p.ultimaSubida, meta: p.meta,
        feitos: p.feitos.filter((f: { indice: number; sessao: number }) => f && valido(f.indice) && Number.isInteger(f.sessao) && f.sessao >= 1 && f.sessao <= p.sessao),
        fixados: indices(p.fixados).slice(0, 2), bloqueadosSessao: indices(p.bloqueadosSessao),
      };
    }
  } catch {}
  return { sessao: 1, ultimaSubida: 0, meta: false, feitos: [], fixados: [], bloqueadosSessao: [] };
}

export function metaFuncao(ficha: FichaStatus) {
  let valor = ficha.Função === "Combatente" ? 20 : 10;
  let oponentes = 2;
  for (let n = 1; n < Number(ficha.Nível || 1); n++) { valor = Math.floor(valor * 1.5); oponentes = Math.floor(oponentes * 1.5); }
  switch (ficha.Função) {
    case "Combatente": return `Causar ${valor} de dano em um combate ou derrotar ${oponentes} oponentes.`;
    case "Tanque": return `Proteger diretamente um aliado de ${valor} pontos de dano.`;
    case "Suporte": return `Curar ou mitigar ${valor} pontos de Vida de aliados ou salvar a vida de um aliado.`;
    default: return "O mestre confirma que a meta do personagem foi cumprida.";
  }
}
export function feitosDaFicha(ficha: FichaStatus) { return tabelasLegado[ficha.Legado] ?? []; }
export function feitosNecessarios(ficha: FichaStatus) {
  const nivel = Number(ficha.Nível || 1);
  return nivel <= 1 || !feitosDaFicha(ficha).length ? 0 : 3 + (nivel - 2) * 2;
}
export function pontosFeitos(ficha: FichaStatus, p = lerProgresso(ficha)) {
  const tabela = feitosDaFicha(ficha);
  return p.feitos.reduce((total, f) => total + (tabela[f.indice]?.peso || 0), 0);
}
export function podeRegistrarFeito(ficha: FichaStatus, indice: number, p = lerProgresso(ficha)) {
  const feito = feitosDaFicha(ficha)[indice];
  return Number(ficha.Nível || 1) < 10 && !!feito && !(p.bloqueadosSessao ?? []).includes(indice) && !p.feitos.some(f => f.indice === indice && (f.sessao === p.sessao || feito.peso > 1));
}
export function alterarMissao(ficha: FichaStatus, operacao: string, indice: number, trilha: Trilha = 1) {
  if (trilha === 2 && !niveisDeClasse(ficha).nivel2) throw new Error("Você ainda não tem uma segunda classe.");
  const visao = fichaDaTrilha(ficha, trilha);
  const p = lerProgresso(visao);
  if (!Number.isInteger(indice) || !feitosDaFicha(visao)[indice]) throw new Error("Missão inválida.");
  if (operacao === "desfixar") {
    p.fixados = p.fixados.filter(i => i !== indice);
  } else if (operacao === "desfazer") {
    const posicao = p.feitos.findIndex(f => f.indice === indice && f.sessao === p.sessao);
    if (posicao < 0) throw new Error("Só é possível desfazer feitos da sessão atual.");
    p.feitos.splice(posicao, 1);
  } else {
    if (!podeRegistrarFeito(visao, indice, p)) throw new Error("Missão indisponível nesta sessão ou neste nível.");
    if (operacao === "fixar") {
      if (!p.fixados.includes(indice)) {
        if (p.fixados.length >= 2) throw new Error("Desfixe uma das duas missões acompanhadas primeiro.");
        p.fixados.push(indice);
      }
    } else if (operacao === "feito") {
      p.feitos.push({ indice, sessao: p.sessao });
      p.fixados = p.fixados.filter(i => i !== indice);
    } else throw new Error("Operação de missão inválida.");
  }
  ficha[chaveDoProgresso(trilha)] = JSON.stringify(p);
  return p;
}
export function podeSubir(ficha: FichaStatus, trilha: Trilha = trilhaPadrao(ficha)): boolean {
  const p = lerProgresso(ficha);
  const total = Number(ficha.Nível);
  const { nivel1, nivel2 } = niveisDeClasse(ficha);
  if (!(total < 10 && Number(ficha["Vida máxima"]) > 0 && p.meta && p.ultimaSubida !== p.sessao)) return false;
  if (ficha["Segunda classe"]) {
    if ((trilha === 1 ? nivel1 : nivel2) >= maximoPorClasse) return false;
  } else if (trilha === 2 && total !== 3) return false;
  // O primeiro nível da segunda classe é pago com o legado principal.
  const visao = fichaDaTrilha(ficha, trilha === 2 && nivel2 > 0 ? 2 : 1);
  return pontosFeitos(visao) >= feitosNecessarios(visao);
}
export function escolhasProximoNivel(ficha: FichaStatus, escolha: EscolhaSubida = {}) {
  const trilha = escolha.trilha ?? trilhaPadrao(ficha);
  const { nivel1, nivel2 } = niveisDeClasse(ficha);
  const classe = trilha === 2 ? ficha["Segunda classe"] || escolha.novaClasse || "" : ficha.Classe;
  const nivel = (trilha === 2 ? nivel2 : nivel1) + 1;
  let pericias = 2;
  if (classe === "Larápio" && nivel === 4) pericias += 2;
  if (classe === "Tropeiro" && nivel >= 4 && nivel % 2 === 0) pericias++;
  const fixos: Record<string,string> = { Atirador:"Agilidade", Larápio:"Agilidade", Guerreiro:"Poder", Santo:"Mente", Bardo:"Charme", Alquimista:"Mente" };
  const atributosEscolha = nivel !== 4 || classe === "Eremita" ? [] : fixos[classe] ? [fixos[classe]] : classe === "Mestre de feitiços" ? ["Mente","Poder"] : [...atributos];
  return { trilha, classe, nivel, pericias, atributosEscolha };
}
function somar(ficha: FichaStatus, campo: string, valor: number) {
  if (["Movimento","Dano físico","Dano mágico"].includes(campo) && !ficha[campo]) {
    ficha["Bônus pendente · "+campo] = String(Number(ficha["Bônus pendente · "+campo] || 0) + valor); return;
  }
  ficha[campo] = String(Number(ficha[campo] || 0) + valor);
}
export function melhorar(ficha: FichaStatus, nome: string, passos = 1) {
  const atual = Math.max(0, etapasMaestria.indexOf(Number(ficha[nome] || 0)));
  ficha[nome] = String(etapasMaestria[Math.min(5,atual+passos)]);
}
function bonusAtributo(ficha: FichaStatus, nome: string) {
  somar(ficha,"Limite extra · "+nome,2);
  ficha[nome] = String(Math.min(limiteAtributo(ficha,nome), Number(ficha[nome] || 0)+2));
}
export function baseProximoNivel(ficha: FichaStatus, escolha: EscolhaSubida = {}) {
  const e = escolhasProximoNivel(ficha, escolha);
  const novo = { ...ficha };
  novo.Nível = String(Number(ficha.Nível)+1);
  if (ficha["Segunda classe"]) novo["Nível da segunda classe"] = String(niveisDeClasse(ficha).nivel2);
  if (e.trilha === 2 && e.classe) {
    if (!ficha["Segunda classe"]) novo["Legado da segunda classe"] = escolha.novoLegado || "";
    novo["Segunda classe"] = e.classe;
    novo["Nível da segunda classe"] = String(e.nivel);
  }
  if (e.trilha === 2 && e.nivel === 1) {
    const classe = e.classe as keyof typeof dadosClasses;
    for (const [nome, passos] of Object.entries(dadosClasses[classe]?.pericias || {})) melhorar(novo,nome,passos);
    if (classe === "Larápio") melhorar(novo,"Furtividade",2);
    if (classe === "Inventor") novo.Mente = String(Math.min(limiteAtributo(novo,"Mente"), Number(novo.Mente)+2));
  }
  return novo;
}
export function aplicarMaestrias(ficha: FichaStatus, escolhidas: string[], disponiveis: readonly string[], quantidade: number) {
  const elegiveis = disponiveis.filter(n => Number(ficha[n] || 0) < 12);
  if (escolhidas.length !== Math.min(quantidade,elegiveis.length) || new Set(escolhidas).size !== escolhidas.length || escolhidas.some(n=>!elegiveis.includes(n))) throw new Error("Selecione as maestrias diferentes exigidas, sem ultrapassar d12.");
  for (const nome of escolhidas) melhorar(ficha,nome);
}
export type RolagemVidaNivel = RolagemVida & { extra: number; dadosExtras: { faces: number; valor: number }[] };
export function ganhosProximoNivel(ficha: FichaStatus, escolha: EscolhaSubida = {}) {
  const e = escolhasProximoNivel(ficha, escolha);
  const c = e.classe as keyof typeof habilidadesIniciais;
  const funcao = ficha.Função as keyof typeof dadosFuncoes;
  const multiclasse = !!ficha["Segunda classe"] || e.trilha === 2;
  const habilidades = [...(e.nivel===1 && habilidadesIniciais[c] ? [{nome:habilidadesIniciais[c][0],efeito:habilidadesIniciais[c][1],origem:c}] : []),
    ...(habilidadesClasse[e.classe] || []).filter(h=>h.nivel===e.nivel).map(h=>({...h,origem:e.classe})),
    ...(dadosFuncoes[funcao]?.habilidades || []).filter(h=>h.nivel===Number(ficha.Nível)+1 && (!multiclasse || h.nivel<=maximoPorClasse)).map(h=>({...h,origem:funcao}))];
  if (e.trilha === 2 && e.nivel === 2 && dadosFuncoes[funcao]) {
    const efeitos: Record<string,string> = {Combatente:"Os efeitos de Ímpeto sanguinário agora duram duas rodadas.",Tanque:"Quatro reações extras de bloqueio por rodada.",Suporte:"O bônus de Adrenalina do salvador pode acumular."};
    habilidades.push({nivel:2,nome:"Função aprimorada",efeito:efeitos[funcao],origem:funcao});
  }
  return habilidades;
}
export function subirNivel(ficha: FichaStatus, pericias: string[], disponiveis: readonly string[], atributo: string, rolar: (faces:number)=>number, escolha: EscolhaSubida = {}) {
  const e = escolhasProximoNivel(ficha, escolha);
  if (!podeSubir(ficha, e.trilha)) throw new Error("A meta, os feitos e a sessão precisam estar válidos para subir de nível.");
  if (e.trilha === 2 && !ficha["Segunda classe"]) {
    if (!ficha.Classe || !Object.hasOwn(dadosClasses, e.classe) || e.classe === ficha.Classe ||
        (e.classe === "Mestre de feitiços" && ficha.Raça === "Elfo negro")) throw new Error("Escolha outra classe compatível.");
    if (!legadosDaClasse(ficha, e.classe).includes(escolha.novoLegado || "")) throw new Error("Escolha o legado da segunda classe.");
  }
  const p = lerProgresso(ficha);
  const paga: Trilha = e.trilha === 2 && e.nivel > 1 ? 2 : 1;
  const usado = lerProgresso(fichaDaTrilha(ficha, paga));
  const novo = baseProximoNivel(ficha, escolha);
  if (e.atributosEscolha.length && !e.atributosEscolha.includes(atributo)) throw new Error("Escolha o atributo da melhoria de classe.");
  if (e.nivel === 4 && e.atributosEscolha.length) bonusAtributo(novo, atributo);
  aplicarMaestrias(novo, pericias, disponiveis, e.pericias);
  const vida = rolarVida({...novo,"Classe em evolução":e.classe},rolar);
  let extra = 0;
  const dadosExtras: RolagemVidaNivel["dadosExtras"] = [];
  const rolarExtra = (faces: number) => { const valor=rolar(faces); dadosExtras.push({faces,valor}); return valor; };
  if (e.nivel === 4) {
    if(e.classe==="Eremita") extra+=12;
    if(e.classe==="Larápio") somar(novo,"Movimento",6);
  }
  if (e.nivel === 8) {
    switch(e.classe) {
      case "Atirador": somar(novo,"Movimento",5); somar(novo,"Dano físico",10); break;
      case "Inventor": extra+=10; somar(novo,"Força adaptativa",7); break;
      case "Larápio": if(novo.Movimento) somar(novo,"Dano físico",Number(novo.Movimento)); break;
      case "Guerreiro": extra+=15; somar(novo,"Dano físico",10); somar(novo,"Armadura",10); somar(novo,"Resistência mágica",10); break;
      case "Tropeiro": extra+=15; somar(novo,"Força adaptativa",10); break;
      case "Eremita": somar(novo,"Dano físico",15); somar(novo,"Armadura",10); break;
      case "Santo": extra+=10; somar(novo,"Resistência mágica",15); break;
      case "Exorcista": extra+=25; somar(novo,"Força adaptativa",10); somar(novo,"Armadura",10); somar(novo,"Resistência mágica",10); break;
      case "Bardo": extra+=15; somar(novo,"Dano mágico",10); break;
      case "Alquimista": extra+=15+Array.from({length:8},()=>rolarExtra(4)).reduce((a,b)=>a+b,0); break;
      case "Mestre de feitiços": somar(novo,"Dano mágico",15); break;
    }
  }
  if(e.classe==="Alquimista" && e.nivel>8) extra+=rolarExtra(4);
  const total = vida.ganho+extra;
  somar(novo,"Vida máxima",total);
  novo["Vida atual"]=String(Math.min(Number(novo["Vida máxima"]),Number(ficha["Vida atual"] || ficha["Vida máxima"])+total));
  novo["Rolagem de Vida"]=JSON.stringify({...vida,extra,dadosExtras,ganho:total});
  const zerado={sessao:p.sessao,ultimaSubida:p.sessao,meta:false,feitos:[],fixados:usado.fixados,bloqueadosSessao:[...new Set([...usado.bloqueadosSessao,...usado.feitos.filter(f=>f.sessao===p.sessao).map(f=>f.indice)])]};
  if(paga===2) novo["Progresso do segundo legado"]=JSON.stringify(zerado);
  novo["Progresso de legado"]=JSON.stringify(paga===1?zerado:{...p,ultimaSubida:p.sessao,meta:false});
  return novo;
}
