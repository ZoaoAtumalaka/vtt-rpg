import { antecedentesDaFicha, niveisDeClasse } from "./multiclasse";
import { proficienciasClasse } from "./progressao-catalogo";
import type { FichaStatus } from "./status";

export const categoriasItens = ["Arma", "Armadura", "Escudo", "Consumível", "Munição", "Artefato", "Equipamento"] as const;
export type Item = { id: string; nome: string; categoria: typeof categoriasItens[number]; quantidade: number; descricao: string; dano: string; armadura: number; resistencia: number; danoFisico: number; danoMagico: number; durabilidade: number; durabilidadeMax: number; equipado: boolean };
export type ModeloItem = Partial<Omit<Item,"id"|"equipado">> & { nome:string; categoria:Item["categoria"] };
export const modelosItens: ModeloItem[] = [
  {nome:"Armadura leve",categoria:"Armadura",armadura:6,durabilidade:3,durabilidadeMax:3,descricao:"Dado 1d4."},
  {nome:"Armadura média",categoria:"Armadura",armadura:10,durabilidade:5,durabilidadeMax:5,descricao:"Dado 1d6."},
  {nome:"Armadura pesada",categoria:"Armadura",armadura:15,durabilidade:7,durabilidadeMax:7,descricao:"Dado 1d8."},
  {nome:"Escudo",categoria:"Escudo",descricao:"Defina o dado e a mitigação de bloqueio com o mestre."},
  {nome:"Poção de cura pequena",categoria:"Consumível",descricao:"Recupera 2d6 + 5 de Vida."},
  {nome:"Poção de cura média",categoria:"Consumível",descricao:"Recupera 2d8 + 10 de Vida."},
  {nome:"Poção de cura grande",categoria:"Consumível",descricao:"Recupera 2d10 + 15 de Vida."},
  {nome:"Caldo de cana",categoria:"Consumível",descricao:"Recupera ¼ da Brasa máxima."},
  {nome:"Chá de louro",categoria:"Consumível",descricao:"Cura efeitos negativos semelhantes a veneno (resolução pelo mestre)."},
  ...["Leve","Média","Pesada"].map(nome=>({nome:"Munição "+nome,categoria:"Munição" as const,descricao:"Custo por unidade: "+(([5,10,15][["Leve","Média","Pesada"].indexOf(nome)])||0)+" patacas."})),
];

modelosItens.push(...[
  {
    "nome": "Adagas",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano cortante, +1d4 de dano em arremesso )"
  },
  {
    "nome": "Adagas serrilhadas",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano cortante +1d4 de dano bônus em sangramento aplicado com essas armas ) "
  },
  {
    "nome": "Machados de mão",
    "categoria": "Arma",
    "dano": "1d6",
    "descricao": "1d6 ( dano cortante, +1d4 de dano em arremesso )"
  },
  {
    "nome": "Foices de mão",
    "categoria": "Arma",
    "dano": "1d6",
    "descricao": "1d6 ( dano cortante )"
  },
  {
    "nome": "Espada curta",
    "categoria": "Arma",
    "dano": "1d8",
    "descricao": "1d8 ( dano cortante, pode ser usado um em cada mão )"
  },
  {
    "nome": "Massa",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano concussivo, pode ser usado um em cada mão )"
  },
  {
    "nome": "Martelo de combate menor",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano concussivo, causa +1d4 de dano se usado com duas mãos, pode ser usado um em cada mão )"
  },
  {
    "nome": "Mangual",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 ( dano concussivo, pode ser usado um em cada mão )"
  },
  {
    "nome": "Cajado",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano concussivo )"
  },
  {
    "nome": "Bastão",
    "categoria": "Arma",
    "dano": "1d8 +1d4",
    "descricao": "1d8 +1d4 ( dano concussivo, precisa ser usado com as duas mãos )"
  },
  {
    "nome": "Espada",
    "categoria": "Arma",
    "dano": "1d6 +1d4",
    "descricao": "1d6 +1d4 ( dano cortante, +1d4 se for usado com duas mãos )"
  },
  {
    "nome": "Rapieira",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano cortante ou perfurante, pode ser usado um em cada mão )"
  },
  {
    "nome": "Martelo de combate",
    "categoria": "Arma",
    "dano": "2d8",
    "descricao": "2d8 ( dano concussivo, precisa ser usado com as duas mãos )"
  },
  {
    "nome": "Machado de combate",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 ( dano cortante, +1d4 se for usado com as duas mãos )"
  },
  {
    "nome": "Alabarda",
    "categoria": "Arma",
    "dano": "2d8",
    "descricao": "2d8 ( dano cortante, precisa ser usado com as duas mãos )"
  },
  {
    "nome": "Lança",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 ( dano perfurante, +1d4 de dano em arremessos ou quando segurada com as duas mãos )"
  },
  {
    "nome": "Kwan Dao",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 ( dano cortante, precisa ser usado com as duas mãos ). "
  },
  {
    "nome": "Espada larga",
    "categoria": "Arma",
    "dano": "2d8 + 1d4",
    "descricao": "2d8 + 1d4 ( dano cortante, pesada, precisa de duas mãos ). "
  },
  {
    "nome": "Foice",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 ( dano cortante, precisa de duas mãos )"
  },
  {
    "nome": "Chicote",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "2d4 ( dano físico padrão, tem 9 metros de alcance ) "
  },
  {
    "nome": "Martelo pesado de combate",
    "categoria": "Arma",
    "dano": "2d10",
    "descricao": "2d10 ( dano concussivo )"
  },
  {
    "nome": "Espada pesada",
    "categoria": "Arma",
    "dano": "2d10 +1d4",
    "descricao": "2d10 +1d4 ( dano cortante, longo alcance )"
  },
  {
    "nome": "Machado pesado",
    "categoria": "Arma",
    "dano": "2d12",
    "descricao": "2d12 ( dano cortante )"
  },
  {
    "nome": "Arco e flecha padrão",
    "categoria": "Arma",
    "dano": "2d4",
    "descricao": "flechas causam 2d4 de dano perfurante ( silenciosas )"
  },
  {
    "nome": "Bestas",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "flechas causam 2d6 de dano perfurante ( não pode melhorar a taxa de disparo ). "
  },
  {
    "nome": "Revolver/ pistola",
    "categoria": "Arma",
    "dano": "2d6",
    "descricao": "2d6 de dano perfurante por disparo ( barulhento ) "
  },
  {
    "nome": "Escopetas",
    "categoria": "Arma",
    "dano": "4d6",
    "descricao": "4d6 de dano perfurante em até 9 metros e 2d4 além disso até um limite de 15 metros ( barulhento ). "
  },
  {
    "nome": "Rifles de precisão",
    "categoria": "Arma",
    "dano": "4d6",
    "descricao": "4d6 de dano perfurante, não permite reações durante a mira de um disparo ( barulhento ). "
  },
  {
    "nome": "Fuzil",
    "categoria": "Arma",
    "dano": "1d6",
    "descricao": "1d6 de dano perfurante por disparo ( barulhento ). "
  }
] as ModeloItem[]);

const iniciais: Record<string, ModeloItem[]> = {
  "Indígena / Nativo / Caçador":[{nome:"Bestiário",categoria:"Equipamento"}],
  "Policial / Militar":[],
  "Médico":[{nome:"Kit médico",categoria:"Equipamento"},{nome:"Chá de louro",categoria:"Consumível",quantidade:5}],
  "Ladrão / Assassino / Mercenário":[{nome:"Kit de arrombamento",categoria:"Equipamento"},{nome:"Adagas serrilhadas",categoria:"Arma",quantidade:2,dano:"2d4"}],
  "Crente":[{nome:"Artefato sagrado",categoria:"Artefato"},{nome:"Água benta",categoria:"Consumível"}],
  "Viajante":[{nome:"Kit de aventureiro",categoria:"Equipamento"},{nome:"Mapas locais",categoria:"Equipamento"}],
  "Mago":[{nome:"Grimório de rituais",categoria:"Equipamento"},{nome:"Componentes místicos",categoria:"Equipamento"},{nome:"Óculos escuros",categoria:"Artefato",descricao:"Vantagem em Resiliência contra magias; 1,5× nível de resistência mágica (equipado)."}],
  "Pescador / Marinheiro":[{nome:"Equipamentos de pesca e cozinha",categoria:"Equipamento"}],
  "Bruxo":[{nome:"Contrato do acordo",categoria:"Artefato"}],
  "Herói do povo / Vigilante":[{nome:"Kit de aventureiro",categoria:"Equipamento"},{nome:"Armadura leve",categoria:"Armadura",armadura:6,durabilidade:3,durabilidadeMax:3},{nome:"Kit do vigilante",categoria:"Equipamento"}],
  "Cientista / Pesquisador":[{nome:"Kit do pesquisador",categoria:"Equipamento"}],
  "Agente do destino":[{nome:"Kit do performador",categoria:"Equipamento"}],
};
export const escolhasEquipamento: Record<string, ModeloItem[]> = {
  "Indígena / Nativo / Caçador":[{nome:"Lança",categoria:"Arma",dano:"2d6"},{nome:"Arco e flecha padrão",categoria:"Arma",dano:"2d4"},{nome:"Machado tribal curto",categoria:"Arma",dano:"1d6"}],
  "Policial / Militar":[{nome:"Escopetas",categoria:"Arma",dano:"4d6 / 2d4"},{nome:"Revolver/ pistola",categoria:"Arma",dano:"2d6",quantidade:2},{nome:"Rifles de precisão",categoria:"Arma",dano:"4d6"}],
};
export function criarItem(item:ModeloItem,id:string):Item {
  return {id,nome:item.nome,categoria:item.categoria,quantidade:item.quantidade??1,descricao:item.descricao??"",dano:item.dano??"",armadura:item.armadura??0,resistencia:item.resistencia??0,danoFisico:item.danoFisico??0,danoMagico:item.danoMagico??0,durabilidade:item.durabilidade??0,durabilidadeMax:item.durabilidadeMax??0,equipado:false};
}
export function iniciarInventario(ficha:FichaStatus, escolha:string|Record<string,string>, id:()=>string) {
  const proprio=ficha["Tipo de antecedente"]==="personalizado";
  const escolhas=typeof escolha==="string" ? {[ficha.Antecedente]:escolha} : escolha;
  const modelos:ModeloItem[]=proprio
    ? ficha.Inventário.split("\n").filter(Boolean).map(nome=>({nome,categoria:"Equipamento"}))
    : [];
  const nomes=antecedentesDaFicha(ficha).filter(nome=>!proprio||nome!==ficha.Antecedente);
  for(const nome of nomes) {
    modelos.push(...(iniciais[nome]||[]));
    const opcoes=escolhasEquipamento[nome];
    if(!opcoes) continue;
    const escolhido=opcoes.find(m=>m.nome===escolhas[nome]);
    if(!escolhido) throw new Error("Escolha o equipamento do antecedente "+nome+".");
    modelos.push(escolhido);
  }
  ficha["Itens estruturados"]=JSON.stringify(modelos.map(m=>criarItem(m,id())));
  ficha.Patacas=nomes.includes("Nobre / Rico")?"1500":"0";
}
export function lerInventario(ficha:FichaStatus):Item[] {
  if(ficha["Itens estruturados"] !== undefined) {
    try { const itens=JSON.parse(ficha["Itens estruturados"]); if(Array.isArray(itens)) return itens; } catch {}
    return [];
  }
  return (ficha.Inventário || "").split("\n").map(s=>s.trim()).filter(Boolean).map((s,i)=>{
    const m=s.match(/^(.*?)\s*[×x]\s*(\d+)$/i);
    return criarItem({nome:m?m[1]:s,quantidade:m?Math.min(9999,Math.max(1,Number(m[2]))):1,categoria:"Equipamento"}, "antigo-"+i);
  });
}
export function bonusEquipamentos(ficha:FichaStatus) {
  const total={Armadura:0,"Resistência mágica":0,"Dano físico":0,"Dano mágico":0};
  for(const item of lerInventario(ficha)) {
    if(!item.equipado || item.durabilidadeMax>0 && item.durabilidade===0) continue;
    const {nivel1,nivel2}=niveisDeClasse(ficha);
    const guerreiro=ficha.Classe==="Guerreiro" && nivel1>=4 || ficha["Segunda classe"]==="Guerreiro" && nivel2>=4;
    const fator=guerreiro&&item.categoria==="Armadura"?1.25:1;
    total.Armadura+=Math.floor(item.armadura*fator);
    total["Resistência mágica"]+=Math.floor(item.resistencia*fator)+(item.nome==="Óculos escuros"?Math.floor(Number(ficha.Nível)*1.5):0);
    total["Dano físico"]+=item.danoFisico;
    total["Dano mágico"]+=item.danoMagico;
  }
  return total;
}
export function proficiencias(ficha:FichaStatus) { return [proficienciasClasse[ficha.Classe],proficienciasClasse[ficha["Segunda classe"]]].filter(Boolean).join(" · "); }

export function alterarInventario(ficha:FichaStatus, form:FormData, id:()=>string, rolar:(faces:number)=>number) {
  const itens=lerInventario(ficha);
  const operacao=form.get("operacao");
  const item=itens.find(i=>i.id===form.get("item"));
  const numero=(campo:string,max=999999)=>{
    const raw=String(form.get(campo)||"0");
    if(!/^\d+$/.test(raw)||Number(raw)>max) throw new Error("Valor de "+campo+" inválido.");
    return Number(raw);
  };
  if(operacao==="patacas") {
    ficha.Patacas=String(numero("patacas"));
    return;
  }
  if (operacao === "ordenar") {
    if (form.get("anterior") !== JSON.stringify(itens.map(i=>i.id))) {
      throw new Error("A ordem do inventário mudou. Reabra a ficha para atualizar.");
    }
    const ordem: unknown = JSON.parse(String(form.get("ordem") || "null"));
    const porId = new Map(itens.map(i=>[i.id, i]));
    if (!Array.isArray(ordem) || ordem.length !== itens.length || new Set(ordem).size !== itens.length ||
        !ordem.every(id => typeof id === "string" && porId.has(id))) throw new Error("Ordem inválida.");
    ficha["Itens estruturados"] = JSON.stringify(ordem.map(id=>porId.get(id)));
    return;
  }
  if(operacao==="catalogo") {
    const modelo=modelosItens.find(m=>m.nome===form.get("modelo"));
    if(!modelo||itens.length>=120) throw new Error("Item indisponível ou inventário cheio.");
    itens.push(criarItem(modelo,id()));
  } else if(operacao==="adicionar"||operacao==="editar") {
    const nome=String(form.get("nome")||"").trim(), categoria=categoriasItens.find(c=>c===form.get("categoria"));
    const descricao=String(form.get("descricao")||"").trim(), dano=String(form.get("dado")||"").trim();
    if(!nome||nome.length>100||!categoria||descricao.length>1000||dano.length>100) throw new Error("Confira os campos do item.");
    const quantidade=numero("quantidade",9999), durabilidadeMax=numero("durabilidadeMax",999);
    const durabilidade=numero("durabilidade",999);
    if(!quantidade||durabilidade>durabilidadeMax) throw new Error("Quantidade ou durabilidade inválida.");
    const modelo={nome,categoria,quantidade,descricao,dano,armadura:numero("armadura",9999),resistencia:numero("resistencia",9999),danoFisico:numero("danoFisico",9999),danoMagico:numero("danoMagico",9999),durabilidade,durabilidadeMax};
    if(operacao==="adicionar") {
      if(itens.length>=120) throw new Error("Inventário cheio.");
      itens.push(criarItem(modelo,id()));
    } else {
      if(!item) throw new Error("Item não encontrado.");
      Object.assign(item,modelo);
      if (!["Arma","Armadura","Escudo","Artefato","Equipamento"].includes(item.categoria)||item.durabilidadeMax>0&&!item.durabilidade) item.equipado=false;
    }
  } else {
    if(!item) throw new Error("Item não encontrado.");
    if(operacao==="remover") itens.splice(itens.indexOf(item),1);
    else if(operacao==="equipar") {
      if(!["Arma","Armadura","Escudo","Artefato","Equipamento"].includes(item.categoria)||item.durabilidadeMax>0&&!item.durabilidade) throw new Error("Item não pode ser equipado.");
      if(!item.equipado && item.categoria==="Armadura") itens.forEach(i=>{if(i.categoria==="Armadura")i.equipado=false;});
      if(!item.equipado && item.categoria==="Escudo") itens.forEach(i=>{if(i.categoria==="Escudo")i.equipado=false;});
      item.equipado=!item.equipado;
    } else if(operacao==="usar") {
      if(item.categoria!=="Consumível"&&item.categoria!=="Munição") throw new Error("Este item não é consumível.");
      const cura=modelosItens.find(m=>m.nome===item.nome && m.categoria==="Consumível");
      if(cura && item.nome.startsWith("Poção de cura ")) {
        const tamanho=item.nome.split(" ").at(-1);
        const [faces,bonus]=tamanho==="pequena"?[6,5]:tamanho==="média"?[8,10]:[10,15];
        if(!(Number(ficha["Vida máxima"])>0)) throw new Error("Configure a Vida máxima antes de usar a poção.");
        ficha["Vida atual"]=String(Math.min(Number(ficha["Vida máxima"]),Number(ficha["Vida atual"]||ficha["Vida máxima"])+rolar(faces)+rolar(faces)+bonus));
      }
      if(item.nome==="Caldo de cana") {
        const max=Number(ficha["Brasa máxima"]||0);
        if(max<=0) throw new Error("Este personagem não usa Brasa.");
        ficha["Brasa atual"]=String(Math.min(max,Number(ficha["Brasa atual"]||max)+Math.floor(max/4)));
      }
      item.quantidade--;
      if(!item.quantidade) itens.splice(itens.indexOf(item),1);
    } else if(operacao==="gastarDurabilidade"||operacao==="reparar") {
      if(item.durabilidadeMax<=0) throw new Error("Item sem durabilidade definida.");
      item.durabilidade=Math.min(item.durabilidadeMax,Math.max(0,item.durabilidade+(operacao==="reparar"?1:-1)));
      if(item.durabilidade===0)item.equipado=false;
    } else throw new Error("Operação de inventário inválida.");
  }
  ficha["Itens estruturados"]=JSON.stringify(itens);
}

// Só complementar o dano padrão. Fórmulas personalizadas têm prioridade.
const modosDeArma: Record<string, [string, string]> = {
  "Lança": ["2d6", "Arremesso ou duas mãos"],
  "Adagas": ["2d4", "Arremesso"],
  "Machados de mão": ["1d6", "Arremesso"],
  "Martelo de combate menor": ["2d4", "Duas mãos"],
  "Espada": ["1d6 + 1d4", "Duas mãos"],
  "Machado de combate": ["2d6", "Duas mãos"],
};

export function ataquesArma(item: Pick<Item, "nome" | "dano">) {
  const dano = item.dano?.trim() || "";
  const compacto = dano.replace(/\s/g, "").toLowerCase();
  if (item.nome === "Escopetas" && ["4d6","4d6/2d4"].includes(compacto)) {
    return [{ rotulo: "Até 9 m", formula: "4d6" }, { rotulo: "Acima de 9 até 15 m", formula: "2d4" }];
  }
  const modo = Object.hasOwn(modosDeArma, item.nome) && modosDeArma[item.nome];
  if (modo && compacto === modo[0].replace(/\s/g, "")) {
    return [{ rotulo: "Normal", formula: dano }, { rotulo: modo[1], formula: dano + " + 1d4" }];
  }
  return dano.split("/").map(formula => ({ rotulo: "", formula: formula.trim() }));
}
