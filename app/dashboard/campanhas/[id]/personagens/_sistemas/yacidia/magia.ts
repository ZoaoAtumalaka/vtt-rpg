import { custoBrasa, ranqueBrasa, type FichaStatus } from "./status";
export const categoriasMagia = ["Boca maldita", "Canalização do arcano", "Condição passiva", "Encantamento", "Conjuração", "Maldição", "Corrupção mística", "Ritual", "Magia feérica", "Alquimia", "Pacto / bênção", "Intervenção divina", "Outro"] as const;
export const periciasConjuracao = ["Arcanismo","Espiritualidade","Elementalismo"] as const;
export type Magia = { id:string; nome:string; categoria:typeof categoriasMagia[number]; descricao:string; custo:number; alcance:string; duracao:string; acao:string; dado:string; atributo:"Mente"|"Poder"; pericia:typeof periciasConjuracao[number] };
export function lerMagias(ficha:FichaStatus):Magia[] {
  try { const magias=JSON.parse(ficha["Habilidades arcanas"] || "[]"); if(Array.isArray(magias)) return magias; } catch {}
  return [];
}
export function dtConjuracao(ficha:FichaStatus, magia:Pick<Magia,"atributo"|"pericia">) {
  const base=Number(ficha[magia.atributo]||10);
  return 10+Math.floor((base-10)/2)+Math.floor(Number(ficha[magia.pericia]||0)/2);
}
export function bonusConjuracao(ficha:FichaStatus) {
  return ranqueBrasa(ficha).bonus+(ficha["Categoria da técnica"]==="Condição passiva"?Math.floor(Number(ficha.Nível||1)/2):0);
}
export function custoMagia(ficha:FichaStatus, magia:Magia) { return custoBrasa(ficha,magia.custo); }

export function alterarMagia(ficha:FichaStatus, form:FormData, id:()=>string) {
  if(ficha.Raça==="Elfo negro") throw new Error("Elfos negros não usam magia.");
  const magias=lerMagias(ficha), operacao=form.get("operacao"), magia=magias.find(m=>m.id===form.get("magia"));
  if(operacao==="usar") {
    if(!magia) throw new Error("Habilidade não encontrada.");
    const atual=Number(ficha["Brasa atual"]||ficha["Brasa máxima"]||0), custo=custoMagia(ficha,magia);
    if(custo>atual) throw new Error("Brasa insuficiente.");
    ficha["Brasa atual"]=String(atual-custo);
    return;
  }
  if(operacao==="remover") {
    if(!magia) throw new Error("Habilidade não encontrada.");
    magias.splice(magias.indexOf(magia),1);
  } else if(operacao==="adicionar"||operacao==="editar") {
    const nome=String(form.get("nome")||"").trim(), descricao=String(form.get("descricao")||"").trim();
    const categoria=categoriasMagia.find(c=>c===form.get("categoria"));
    const atributo=form.get("atributo"), pericia=periciasConjuracao.find(p=>p===form.get("pericia"));
    const alcance=String(form.get("alcance")||"").trim(), duracao=String(form.get("duracao")||"").trim(), acao=String(form.get("acao")||"").trim(), dado=String(form.get("dado")||"").trim();
    const raw=String(form.get("custo")||"0");
    if(!nome||nome.length>100||descricao.length>3000||[alcance,duracao,acao,dado].some(v=>v.length>100)||!categoria||(atributo!=="Mente"&&atributo!=="Poder")||!pericia||!/^\d+$/.test(raw)||Number(raw)>999999) throw new Error("Confira os campos da habilidade.");
    const novo:Omit<Magia,"id">={nome,descricao,categoria,atributo,pericia,alcance,duracao,acao,dado,custo:Number(raw)};
    if(operacao==="adicionar") {
      if(magias.length>=60) throw new Error("Limite de habilidades atingido.");
      magias.push({id:id(),...novo});
    } else {
      if(!magia) throw new Error("Habilidade não encontrada.");
      Object.assign(magia,novo);
    }
  } else throw new Error("Operação inválida.");
  ficha["Habilidades arcanas"]=JSON.stringify(magias);
}
