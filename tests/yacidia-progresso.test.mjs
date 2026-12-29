import assert from "node:assert/strict";
import { test } from "node:test";
import * as mod from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const pasta = resolve("app/dashboard/campanhas/[id]/personagens/_sistemas/yacidia");
let carregar;
if (typeof mod.registerHooks === "function" && typeof mod.stripTypeScriptTypes === "function") {
  mod.registerHooks({resolve(specifier,context,next){
    try { return next(specifier,context); } catch(e) {
      if(e.code==="ERR_MODULE_NOT_FOUND"&&specifier.startsWith(".")) return next(specifier+".ts",context);
      throw e;
    }
  }});
  carregar = nome => import(pathToFileURL(resolve(pasta,nome+".ts")).href);
} else {
  const require = mod.createRequire(import.meta.url);
  const ts = require("typescript");
  require.extensions[".ts"] = (module,filename) => module._compile(ts.transpileModule(readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,filename);
  carregar = nome => require(resolve(pasta,nome+".ts"));
}
const {rolarVida,inicializarStatus,ranqueBrasa,custoBrasa,descansar} = await carregar("status");
const {somarDados} = await carregar("rolar-atributos");
const {tabelasLegado,habilidadesClasse} = await carregar("progressao-catalogo");
const {podeSubir,subirNivel,lerProgresso,podeRegistrarFeito,feitosNecessarios,pontosFeitos} = await carregar("progressao");
const {alterarInventario,lerInventario,bonusEquipamentos} = await carregar("inventario");
const {alterarMagia,dtConjuracao} = await carregar("magia");
const {rolarEspecialYacidia,lerTesteYacidia} = await carregar("testes");
const ficha = () => ({Raça:"Humano",Classe:"Guerreiro",Função:"Tanque",Nível:"1",Resiliência:"2",Mente:"1",Poder:"1",Agilidade:"0",Charme:"0","Versão atributos":"2","Tipo de técnica":"Técnica de assinatura","Brasa máxima":"6400",Legado:Object.keys(tabelasLegado)[0]});
const campos = o => {const f=new FormData();for(const [k,v] of Object.entries(o)) f.set(k,String(v));return f;};
test("2d4: todos os 16 resultados respeitam a nova regra",()=>{
  for (let a=1;a<=4;a++) for(let b=1;b<=4;b++)
    assert.equal(somarDados([a,b]).total,a===b?(a===1?0:-a):Math.max(a,b));
});
test("Fichas legadas convertem uma só vez e preservam a Vida", async ()=>{
  const {lerFichaYacidia}=await carregar("dados");
  const anterior={yacidia:{Poder:"16",Mente:"8",Charme:"10",Agilidade:"18",Resiliência:"14","Vida máxima":"38","Vida atual":"19"}};
  const convertido=lerFichaYacidia(anterior);
  assert.deepEqual([convertido.Poder,convertido.Mente,convertido.Charme,convertido.Agilidade,convertido.Resiliência],["3","-1","0","4","2"]);
  assert.equal(convertido["Vida máxima"],"38");assert.equal(convertido["Vida atual"],"19");
  assert.deepEqual(lerFichaYacidia({yacidia:convertido}),convertido);
  const {prepararTesteYacidia}=await carregar("testes");
  assert.equal(prepararTesteYacidia({yacidia:convertido},"Mente").bonus,-1);
  assert.equal(prepararTesteYacidia({yacidia:convertido},"Charme").bonus,0);
});
test("Comprovantes de atributo vinculam jogador, campanha, posição e dados", async ()=>{
  const {assinarAtributo,validarAtributos}=await carregar("atributo-comprovante");
  const c={campanhaId:"c",usuarioId:"u"}, segredo="teste-local", dados=[[1,2],[3,4],[2,2],[1,1],[4,4]];
  const f=campos({rolagens:JSON.stringify(dados),distribuicao:JSON.stringify([0,1,2,3,4]),atributosComprovantes:JSON.stringify(dados.map((d,i)=>assinarAtributo(c,i,d,segredo)))});
  assert.equal(validarAtributos(f,c,segredo),true);
  assert.equal(validarAtributos(f,{...c,usuarioId:"outro"},segredo),false);
  f.set("rolagens",JSON.stringify([[4,3],...dados.slice(1)]));
  assert.equal(validarAtributos(f,c,segredo),false);
});
test("Vida inicial inclui raça, função, Resiliência e classe; preserva campos não definidos",()=>{
  const f=ficha(); const r=inicializarStatus(f,()=>3); assert.equal(r.ganho,14);assert.equal(f["Vida máxima"],"14");assert.equal(f["Vida atual"],"14");assert.equal(f["Brasa atual"],"6400");assert.equal(f.Movimento,undefined);
});
test("Elfo negro tem dados raciais dobrados",()=>{const f={...ficha(),Raça:"Elfo negro"};assert.equal(rolarVida(f,()=>2).dados.length,4);assert.equal(ranqueBrasa(f).bonus,0);});
test("Catálogo de progressão tem 11 classes e tabelas de feitos",()=>{assert.equal(Object.keys(habilidadesClasse).length,11);assert.ok(Object.keys(tabelasLegado).length>=12);for(const t of Object.values(tabelasLegado)){assert.equal(t.length,24);assert.ok(t.every(f=>[1,2,3].includes(f.peso)));}});
test("Progressão depende de meta, sessão e maestrias",()=>{
  const f=ficha();inicializarStatus(f,()=>3);assert.equal(podeSubir(f),false);
  f["Progresso de legado"]=JSON.stringify({...lerProgresso(f),meta:true});
  assert.equal(podeSubir(f),true);
  assert.throws(()=>subirNivel(f,["Mira","Mira"],["Mira","Atletismo"],"",()=>3));
  const novo=subirNivel(f,["Mira","Atletismo"],["Mira","Atletismo"],"",()=>3);
  assert.equal(novo.Nível,"2");assert.equal(novo.Mira,"4"); assert.equal(novo["Vida máxima"],"28");assert.equal(feitosNecessarios(novo),3);assert.equal(podeSubir(novo),false);
});
test("Feitos repetidos são limitados por sessão ou nível",()=>{
  const f={...ficha(),Nível:"2"};const t=tabelasLegado[f.Legado];const comum=t.findIndex(f=>f.peso===1), raro=t.findIndex(f=>f.peso>1);
  const p={sessao:2,ultimaSubida:1,meta:true,feitos:[{indice:comum,sessao:1},{indice:raro,sessao:1}]};
  assert.equal(podeRegistrarFeito(f,comum,p),true);assert.equal(podeRegistrarFeito(f,raro,p),false);assert.equal(pontosFeitos(f,p),1+t[raro].peso);
});
test("Inventário equipa, exclui bônus ao desequipar, cura respeitando máximos",()=>{
  const f=ficha();inicializarStatus(f,()=>3);
  alterarInventario(f,campos({operacao:"catalogo",modelo:"Armadura leve"}),()=>"a",()=>3);
  alterarInventario(f,campos({operacao:"equipar",item:"a"}),()=>"b",()=>3);
  assert.equal(bonusEquipamentos(f).Armadura,6);
  alterarInventario(f,campos({operacao:"equipar",item:"a"}),()=>"b",()=>3);
  assert.equal(bonusEquipamentos(f).Armadura,0);
  alterarInventario(f,campos({operacao:"catalogo",modelo:"Poção de cura pequena"}),()=>"b",()=>3);
  f["Vida atual"]="1";alterarInventario(f,campos({operacao:"usar",item:"b"}),()=>"c",()=>6);assert.equal(f["Vida atual"],"14");assert.equal(lerInventario(f).length,1);
});
test("Magia de elfo branco reduz custo e rejeita Brasa insuficiente",()=>{
  const f={...ficha(),Raça:"Elfo branco","Brasa atual":"50",Arcanismo:"6"};assert.equal(custoBrasa(f,30),15);assert.equal(dtConjuracao(f,{atributo:"Mente",pericia:"Arcanismo"}),14);
  alterarMagia(f,campos({operacao:"adicionar",nome:"Luz",categoria:"Conjuração",atributo:"Mente",pericia:"Arcanismo",custo:100}),()=>"l");
  alterarMagia(f,campos({operacao:"usar",magia:"l"}),()=>"l");assert.equal(f["Brasa atual"],"0");assert.throws(()=>alterarMagia(f,campos({operacao:"usar",magia:"l"}),()=>"l"));
});
test("Rolagem especial preserva resultado, DT e dados no histórico",()=>{
  const vals=[20,4,8];const r=rolarEspecialYacidia(4,"normal",2,{motivacao:1,dt:12},0,()=>vals.shift());
  assert.equal(r.metadados.total,34);assert.equal(r.metadados.resultado,"Crítico");const l=lerTesteYacidia(r.metadados);assert.equal(l.maestria,12);assert.equal(l.dt,12);assert.equal(l.recompensas.length,3);
});

test("Descansos recuperam recursos conforme as três durações",()=>{
  const f={...ficha(),Nível:"3","Vida máxima":"40","Vida atual":"1","Brasa máxima":"100","Brasa atual":"0"};
  descansar(f,"incompleto",()=>3);assert.equal(f["Vida atual"],"1");assert.equal(f["Brasa atual"],"25");
  descansar(f,"longo",()=>3);assert.equal(f["Vida atual"],"10");assert.equal(f["Brasa atual"],"75");
  descansar(f,"completo",()=>3);assert.equal(f["Vida atual"],"30");assert.equal(f["Brasa atual"],"100");
});

test("Vida confirmada pelo servidor é exatamente a Vida gravada, sem nova rolagem", async () => {
  const { conferirVida } = await carregar("status");
  const { emitirComprovante, validarComprovante } = await carregar("vida-comprovante");
  const f=ficha(), dados=[4,5,9], vida=rolarVida(f,()=>dados.shift());
  const contexto={campanhaId:"campanha",usuarioId:"jogador"}, segredo="segredo-de-teste";
  const token=emitirComprovante(f,vida,contexto,segredo);
  const confirmada=validarComprovante(f,token,contexto,segredo);
  assert.deepEqual(confirmada,vida);
  assert.deepEqual(inicializarStatus(f,()=>{throw Error("Não pode rolar outra vez");},confirmada),vida);
  assert.equal(f["Vida máxima"],String(vida.ganho));
  assert.equal(conferirVida(f,{dados:[{faces:12,valor:2}]}),null);
  assert.equal(validarComprovante(f,token,{...contexto,usuarioId:"outro"},segredo),null);
  assert.equal(validarComprovante(f,token,{...contexto,campanhaId:"outra"},segredo),null);
  assert.equal(validarComprovante({...f,Resiliência:"18"},token,contexto,segredo),null);
  assert.equal(validarComprovante(f,token.replace(/.$/,v=>v==="a"?"b":"a"),contexto,segredo),null);
});

test("Fatores exclusivos de quem não possui técnica de assinatura", async () => {
  const {usaFatores}=await carregar("status");
  const f=ficha();
  assert.equal(usaFatores(f),false);
  inicializarStatus(f,()=>2);
  assert.equal(f["Fator de motivação"],"0");
  assert.equal(f["Fator de desespero"],"0");
  for (const tipo of ["Sem técnica","Item encantado"]) {
    const g={...f,"Tipo de técnica":tipo};
    assert.equal(usaFatores(g),true);
    inicializarStatus(g,()=>2);
    assert.equal(g["Fator de motivação"],"0");
    assert.equal(g["Fator de desespero"],"0");
  }
  const r=rolarEspecialYacidia(8,"normal",0,{},0,faces=>faces===20?20:8,false);
  assert.equal(r.metadados.recompensas.some(r=>r.valor===8),false);
  const d=rolarEspecialYacidia(8,"normal",0,{},0,()=>1,false);
  assert.equal(d.metadados.agravantes.some(a=>a.includes("desespero")),false);
});

test("Criação aceita as três funções válidas, rejeita função ausente e categoria inválida", async () => {
  const { dadosDoFormulario } = await carregar("dados");
  const base = {Nome:"Teste",Raça:"Humano",Classe:"Guerreiro",Nível:1,
    "Racial · Atributo com bônus":"Poder",Antecedente:"Pescador / Marinheiro",
    "Tipo de técnica":"Técnica de assinatura","Categoria da técnica":"Conjuração",
    "Nome da técnica ou item":"Luz",Conceito:"Luz mágica","Brasa máxima":600,
    História:"Uma aventura",rolagens:JSON.stringify(Array.from({length:5},()=>[3,4])),
    distribuicao:JSON.stringify([0,1,2,3,4])};
  for (const funcao of ["Tanque","Combatente","Suporte"]) {
    const form=campos({...base,Função:funcao}); form.append("maestriaInicial","Mira"); form.append("maestriaInicial","Atletismo");
    const dados=dadosDoFormulario(form,true);
    assert.equal(dados.erro,undefined);
    assert.equal(dados.ficha.Função,funcao);
    assert.equal(dados.ficha["Categoria da técnica"],"Conjuração");
    assert.equal(dados.ficha.Mira,"4");
    assert.equal(dados.ficha.Atletismo,"6");
  }
  const form=campos({...base,Função:"Tanque"});
  const previa=dadosDoFormulario(form,true,true);
  assert.equal(previa.erro,undefined);
  assert.equal(previa.ficha.Atletismo,"4");
  assert.ok(dadosDoFormulario(form,true).erro);
  form.append("maestriaInicial","Mira"); form.append("maestriaInicial","Mira");
  assert.ok(dadosDoFormulario(form,true).erro);
  form.delete("maestriaInicial"); form.append("maestriaInicial","Mira"); form.append("maestriaInicial","Inexistente");
  assert.ok(dadosDoFormulario(form,true).erro);
  for (const funcao of ["","inválida"]) assert.ok(dadosDoFormulario(campos({...base,Função:funcao}),true).erro);
  assert.ok(dadosDoFormulario(campos({...base,Função:"Tanque","Categoria da técnica":"inválida"}),true).erro);
});

test("Progresso de fichas antigas preserva pontos, sessão e meta e acrescenta missões fixadas",()=>{
  const f={...ficha(),Nível:"2","Progresso de legado":JSON.stringify({sessao:2,ultimaSubida:1,meta:true,feitos:[{indice:0,sessao:1}]})};
  const p=lerProgresso(f);
  assert.equal(p.sessao,2);assert.equal(p.meta,true);assert.equal(p.feitos.length,1);
  assert.deepEqual(p.fixados,[]);assert.deepEqual(p.bloqueadosSessao,[]);
  assert.equal(pontosFeitos(f),tabelasLegado[f.Legado][0].peso);
});

test("Fixar duas missões, desfixar, concluir e desfazer atualiza XP sem duplicações", async ()=>{
  const {alterarMissao}=await carregar("progressao");
  const f={...ficha(),Nível:"2"};
  alterarMissao(f,"fixar",0);alterarMissao(f,"fixar",1);alterarMissao(f,"fixar",1);
  assert.deepEqual(lerProgresso(f).fixados,[0,1]);
  assert.throws(()=>alterarMissao(f,"fixar",2));
  assert.equal(pontosFeitos(f),0);
  alterarMissao(f,"feito",0);assert.equal(pontosFeitos(f),tabelasLegado[f.Legado][0].peso);
  assert.deepEqual(lerProgresso(f).fixados,[1]);
  assert.throws(()=>alterarMissao(f,"feito",0));
  alterarMissao(f,"fixar",2);alterarMissao(f,"desfixar",1);
  assert.deepEqual(lerProgresso(f).fixados,[2]);
  alterarMissao(f,"desfazer",0);assert.equal(pontosFeitos(f),0);
  assert.throws(()=>alterarMissao(f,"desfazer",0));assert.throws(()=>alterarMissao(f,"feito",999));
});

test("Subir de nível não permite concluir de novo a mesma missão na mesma sessão",async()=>{
  const {alterarMissao}=await carregar("progressao");
  const f=ficha();inicializarStatus(f,()=>3);const simples=tabelasLegado[f.Legado].findIndex(f=>f.peso===1);
  alterarMissao(f,"feito",simples);alterarMissao(f,"fixar",0===simples?1:0);
  f["Progresso de legado"]=JSON.stringify({...lerProgresso(f),meta:true});
  const novo=subirNivel(f,["Mira","Atletismo"],["Mira","Atletismo"],"",()=>3);
  assert.equal(pontosFeitos(novo),0);assert.equal(podeRegistrarFeito(novo,simples),false);
  assert.throws(()=>alterarMissao(novo,"feito",simples));
  assert.equal(lerProgresso(novo).fixados.length,1);
  novo["Progresso de legado"]=JSON.stringify({...lerProgresso(novo),sessao:2,bloqueadosSessao:[]});
  assert.equal(podeRegistrarFeito(novo,simples),true);
  alterarMissao(novo,"feito",simples);assert.equal(pontosFeitos(novo),1);
});

test("Nível 2 precisa de três XP e da meta confirmada; completar XP não basta", async()=>{
  const {alterarMissao}=await carregar("progressao");
  const f={...ficha(),Nível:"2","Vida máxima":"20","Vida atual":"15"};
  const lendario=tabelasLegado[f.Legado].findIndex(f=>f.peso===3);
  f["Progresso de legado"]=JSON.stringify({...lerProgresso(f),meta:true});
  assert.equal(podeSubir(f),false);
  alterarMissao(f,"feito",lendario);assert.equal(pontosFeitos(f),3);assert.equal(podeSubir(f),true);
  f["Progresso de legado"]=JSON.stringify({...lerProgresso(f),meta:false});
  assert.equal(podeSubir(f),false);
  assert.throws(()=>subirNivel(f,["Mira","Atletismo"],["Mira","Atletismo"],"",()=>3));
});

test("Duas maestrias livres sempre respeitam o máximo e os bônus da classe", async()=>{
  const {aplicarMaestrias,baseProximoNivel,escolhasProximoNivel}=await carregar("progressao");
  const f={...ficha(),Mira:"12",Atletismo:"10",Furtividade:"8",Carisma:"0",Nível:"5","Segunda classe":"Larápio"};
  const base=baseProximoNivel(f);
  assert.equal(base.Furtividade,"12");
  assert.equal(base.Carisma,"4");
  assert.equal(escolhasProximoNivel(f).pericias,2);
  assert.throws(()=>aplicarMaestrias(base,["Furtividade","Carisma"],["Furtividade","Carisma","Atletismo"],2));
  aplicarMaestrias(base,["Carisma","Atletismo"],["Furtividade","Carisma","Atletismo"],2);
  assert.equal(base.Carisma,"6");assert.equal(base.Atletismo,"12");
});
test("Alquimista guarda individualmente os 8d4 extras no nível 8", async()=>{
  const {ganhosProximoNivel}=await carregar("progressao");
  const f={...ficha(),Classe:"Alquimista",Nível:"7",Legado:"","Vida máxima":"50","Vida atual":"40","Progresso de legado":JSON.stringify({sessao:2,ultimaSubida:1,meta:true,feitos:[]})};
  assert.ok(podeSubir(f));
  assert.ok(ganhosProximoNivel(f).length);
  const n=subirNivel(f,["Mira","Atletismo"],["Mira","Atletismo"],"",()=>3);
  const vida=JSON.parse(n["Rolagem de Vida"]);
  assert.equal(vida.dadosExtras.length,8);
  assert.equal(vida.extra,39);
  assert.equal(Number(n["Vida máxima"]),50+vida.ganho);
});

test("Backups assinados rejeitam mudanças de dados e outras instalações", async ()=>{
  const {assinarFicha,verificarFicha}=await carregar("../../_compartilhado/ficha-portavel");
  const base={formato:"vttetas-ficha",versao:1,nome:"Ficha",sistema:"Generico",dados:{generico:{campos:{a:2}}},modelo:{abas:[]}};
  const assinatura=assinarFicha(base,"segredo-local");
  assert.deepEqual(verificarFicha({...base,assinatura},"segredo-local")?.modelo,base.modelo);
  assert.equal(verificarFicha({...base,assinatura,nome:"Outra"},"segredo-local"),null);
  assert.equal(verificarFicha({...base,assinatura},"outro-segredo"),null);
});
test("Jujutsu preserva a leitura de rolagens e o vínculo de perícias", async ()=>{
  const {lerMetadadosTeste,sugerirAtributo}=await carregar("../jujutsu/ficha/testes-jujutsu");
  const dados={modo:"vantagem",dados:[{faces:20,valor:15},{faces:20,valor:8}]};
  assert.deepEqual(lerMetadadosTeste(dados),dados);
  assert.equal(lerMetadadosTeste({...dados,modo:"inválido"}),null);
  assert.equal(sugerirAtributo("Atletismo"),"vigor");
  assert.equal(sugerirAtributo("Furtividade"),"agilidade");
  assert.equal(sugerirAtributo("Vontade"),"emocao");
});

const {fichaDaTrilha,alterarMissao,ganhosProximoNivel}=await carregar("progressao");
const {niveisDeClasse,textoClasses}=await carregar("multiclasse");
const completar=(f,trilha)=>{ // cumpre feitos suficientes, abrindo sessões novas quando preciso
  for(let s=0;s<30&&!podeSubir(f,trilha);s++){
    const p=lerProgresso(f);f["Progresso de legado"]=JSON.stringify({...p,sessao:p.sessao+1,meta:true,bloqueadosSessao:[]});if(f["Progresso do segundo legado"])f["Progresso do segundo legado"]=JSON.stringify({...JSON.parse(f["Progresso do segundo legado"]),bloqueadosSessao:[]});
    for(let i=0;i<24;i++)try{alterarMissao(f,"feito",i,niveisDeClasse(f).nivel2?trilha:1);}catch{}
  }
};
const mastery=["Mira","Atletismo","Carisma","Alquimia"];
test("Multiclasse no nível 3: cada classe tem legado próprio e para no 5",()=>{
  let f={...ficha(),Nível:"3","Vida máxima":"30"};
  completar(f,1);
  const escolha={trilha:2,novaClasse:"Bardo",novoLegado:"Ambicioso"};
  assert.throws(()=>subirNivel(f,mastery.slice(0,2),mastery,"",()=>1,{...escolha,novaClasse:"Guerreiro"}));
  f=subirNivel(f,mastery.slice(0,2),mastery,"",()=>1,escolha);
  assert.equal(textoClasses(f),"Guerreiro 3 · Bardo 1");assert.equal(f.Nível,"4");
  assert.equal(f.Performance,"4");assert.equal(fichaDaTrilha(f,2).Legado,"Ambicioso");
  for(const trilha of [1,1,2,2,2,2]){
    completar(f,trilha);
    const nova=niveisDeClasse(f)[trilha===1?"nivel1":"nivel2"]+1;
    const attr=nova===4?(trilha===1?"Poder":"Charme"):"";
    if(trilha===2&&nova===2) assert.ok(ganhosProximoNivel(f,{trilha}).some(g=>g.nome==="Função aprimorada"));
    f=subirNivel(f,mastery.filter(n=>Number(f[n]||0)<12).slice(0,2),mastery,attr,()=>1,{trilha});
  }
  assert.equal(textoClasses(f),"Guerreiro 5 · Bardo 5");assert.equal(f.Nível,"10");
});
test("Criação com vários antecedentes soma perícias e itens, até cinco",async()=>{
  const {dadosDoFormulario,lerFichaYacidia}=await carregar("dados");
  const {iniciarInventario}=await carregar("inventario");
  const criar=(extras)=>{const form=new FormData();
    for(const [k,v] of Object.entries({Nome:"Teste",Raça:"Humano",Classe:"Guerreiro",Função:"Tanque",Nível:"1","Racial · Atributo com bônus":"Poder",Antecedente:"Pescador / Marinheiro","Tipo de técnica":"Sem técnica",História:"x",rolagens:JSON.stringify(Array.from({length:5},()=>[3,4])),distribuicao:"[0,1,2,3,4]"}))form.set(k,v);
    for(const e of extras)form.append("antecedenteExtra",e);form.append("maestriaInicial","Mira");form.append("maestriaInicial","Atletismo");return dadosDoFormulario(form,true);};
  const r=criar(["Viajante","Nobre / Rico"]);
  assert.equal(r.erro,undefined);assert.equal(r.ficha.Sagacidade,"10");assert.equal(r.ficha.Legado,"A paz das águas");
  iniciarInventario(r.ficha,{},()=>"id");assert.equal(r.ficha.Patacas,"1500");assert.match(r.ficha["Itens estruturados"],/Mapas locais/);
  assert.ok(criar(["Viajante","Mago","Crente","Bruxo","Médico"]).erro);
  assert.equal(lerFichaYacidia({yacidia:{Acrobacia:"6","Versão atributos":"2"}}).Destreza,"6");
});

test("armas de Yacidia têm dano válido e modos condicionais sem alterar itens personalizados", async () => {
  const { ataquesArma, modelosItens, escolhasEquipamento } = await carregar("inventario");
  const { lerDano } = await carregar("../../_compartilhado/tipos-de-dados");
  for (const item of [...modelosItens, ...Object.values(escolhasEquipamento).flat()]) {
    if (item.categoria !== "Arma") continue;
    for (const modo of ataquesArma(item)) assert.ok(lerDano(modo.formula), item.nome);
  }
  const dados = (nome,dano) => ataquesArma({nome,dano}).map(m=>lerDano(m.formula).dados);
  assert.deepEqual(dados("Lança","2d6"),[[6,6],[6,6,4]]);
  assert.deepEqual(dados("Lança","1d8"),[[8]]);
  assert.deepEqual(dados("Escopetas","4d6"),[[6,6,6,6],[4,4]]);
  assert.deepEqual(dados("Escopetas","4d6 / 2d4"),[[6,6,6,6],[4,4]]);
});

test("reordenar mantém itens do banco, rejeita duplicados e ordem desatualizada",()=>{
  const itens=[{id:"a",nome:"Lança",dano:"2d6"},{id:"b",nome:"Arco",equipado:true}];
  const f={"Itens estruturados":JSON.stringify(itens)};
  const mover=(ordem)=>alterarInventario(f, campos({operacao:"ordenar",anterior:'["a","b"]',ordem}));
  assert.throws(()=>mover('["a","a"]'));
  assert.throws(()=>mover('["a","x"]'));
  mover('["b","a"]');
  assert.deepEqual(lerInventario(f),[itens[1],itens[0]]);
  assert.throws(()=>mover('["a","b"]'));
});
