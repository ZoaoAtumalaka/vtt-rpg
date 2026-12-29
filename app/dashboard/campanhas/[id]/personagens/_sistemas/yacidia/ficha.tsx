import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { ranqueBrasa, usaFatores } from "./status";
import { bonusEquipamentos, proficiencias } from "./inventario";
import { habilidadesClasse } from "./progressao-catalogo";
import PainelTestes from "./painel-testes";
import PainelFatores from "./painel-fatores";
import { antecedentesDaFicha, niveisDeClasse, textoClasses } from "./multiclasse";
import PainelProgressao, { BarraProgressao, MissoesFixadas } from "./painel-progressao";
import SimboloYacidia from "./simbolo-yacidia";
import { bonusConjuracao } from "./magia";
import type { ReactNode } from "react";
import PainelMagia from "./painel-magia";
import PainelInventario from "./painel-inventario";
import Image from "next/image";
import Link from "next/link";

import { lerIdRetrato, urlRetrato } from "../../../../../../../lib/retrato-personagem";
import { personagemEstaMorto } from "../../../../../../../lib/estado-personagem";
import DestinoPersonagem from "../../_compartilhado/destino-personagem";
import PainelRecolhivel from "../../_compartilhado/painel-recolhivel";
import TemaFicha, { FundoFicha } from "../../_compartilhado/tema-ficha";
import { BotaoDado, HistoricoTestes, MesaTestes } from "../../_compartilhado/mesa-testes";
import { antecedentes, dadosFuncoes, dadosRacas, habilidadesIniciais } from "./catalogo";
import {
  aparenciasAtributo, atributos, bonusFormatado, camposCombate, camposDetalhes, camposTecnica, classes,
  funcoes, legendaTecnica, lerFichaYacidia, modificador, objetoSalvo, pericias, racas,
  recursosComLimite, fatoresSemLimite, tecnicaLegada,
} from "./dados";
import EditarRetrato from "./editar-retrato";
import EditarDetalhes from "./editar-detalhes";
import FormularioYacidia from "./formulario";
import Recurso, { Descanso } from "./recursos";
import PericiaYacidia from "./pericia";
import { camposPorRaca, prefixoRacial } from "./tracos-raciais";
import styles from "./yacidia.module.css";

const abas = [
  { id: "ficha", nome: "Ficha do personagem" },
  { id: "tecnica", nome: "Ficha da Técnica" },
  { id: "habilidades", nome: "Habilidades" },
  { id: "progressao", nome: "Progressão" },
  { id: "detalhes", nome: "Detalhes" },
] as const;

type Props = {
  campanhaId: string;
  campanha: { nome: string; encerradaEm: Date | null; mestreId?: string };
  personagem: { id: string; nome: string; dados: unknown };
  editar: boolean;
  aba: typeof abas[number]["id"];
};

type DadosFicha = ReturnType<typeof lerFichaYacidia>;

function AtributosECombate({ ficha, linkEditar }: { ficha: DadosFicha; linkEditar?: string }) {
  const equipamento = bonusEquipamentos(ficha);
  return (
    <div className="vtt-ficha-grade">
      <section>
        <h2>Atributos</h2>
        <dl className={`vtt-ficha-atributos-grade ${styles.atributosFicha}`}>
          {atributos.map(atributo => (
            <div key={atributo} className="vtt-ficha-atributo" data-atributo={aparenciasAtributo[atributo]}>
              <dt className="vtt-ficha-atributo-nome">{atributo}{ficha[atributo] && <BotaoDado atributo={atributo} nome={atributo} />}</dt>
              <dd className="vtt-ficha-atributo-valor">{ficha[atributo] ? bonusFormatado(modificador(Number(ficha[atributo]))) : "—"}</dd>

            </div>
          ))}
        </dl>
      </section>

      <section className="vtt-ficha-combate">
        <h2>Dano e defesa</h2>
        <dl className={styles.combate}>
          {["Dano físico", "Dano mágico", "Armadura", "Resistência mágica", "Iniciativa", "Movimento"].map(campo => {
            const base = campo === "Iniciativa" && ficha.Agilidade
              ? bonusFormatado(modificador(Number(ficha.Agilidade)))
              : camposCombate.some(opcao => campo === opcao) ? ficha[campo] : undefined;
            const adicional = equipamento[campo as keyof typeof equipamento] || 0;
            const valor = campo === "Iniciativa" || campo === "Movimento" ? base : (base || adicional ? String(Number(base || 0)+adicional) : undefined);
            return <div key={campo}><dt>{campo}</dt><dd>{valor ? `${valor}${campo === "Movimento" ? " m" : ""}` : campo === "Movimento" && ficha.Raça === "Fada" ? "A definir (+6 racial)" : "—"}</dd></div>;
          })}
        </dl>
        {linkEditar && <Link className="vtt-ficha-botao-modal" href={linkEditar}>Ajustar valores</Link>}
      </section>

      <section className="vtt-ficha-largo">
        <h2>Perícias</h2>
        <p className={styles.notaMagia}>Cada nível de maestria sobe o dado: d4 → d6 → d8 → d10 → d12.</p>
        <div className={styles.cabecalhoPericias}><span>Perícia</span><span>Atributo</span><span>Maestria</span><span>Teste</span></div>
        <dl className={styles.listaPericias}>
          {pericias.map(([nome]) => <PericiaYacidia key={nome} nome={nome} maestria={Number(ficha[nome] || 0)}/>)}
        </dl>
      </section>
    </div>
  );
}

function Tecnica({ ficha }: { ficha: DadosFicha }) {
  const tipo = ficha["Tipo de técnica"];
  const rank = ranqueBrasa(ficha);
  return (
    <>
      <section className="vtt-ficha-painel vtt-ficha-texto">
        <h2>{ficha[legendaTecnica] || "Técnica de assinatura"}</h2>
        {tipo && <p className="vtt-ficha-contexto">{tipo}{ficha["Categoria da técnica"] && tipo==="Técnica de assinatura" ? ` · ${ficha["Categoria da técnica"]}` : ""}</p>}
        {tipo === "Técnica de assinatura" && <div className={styles.potencialHero}>
          <div className={styles.potencialSimbolo}><SimboloYacidia nome={ficha["Categoria da técnica"] || "Encantamento"}/></div>
          <div><small>Potencial místico</small><strong>{rank.nome}</strong></div>
          <div><small>Bônus de conjuração</small><strong>+{bonusConjuracao(ficha)}</strong>{(rank.vantagem || ficha.Raça === "Elfo branco") && <span>Vantagem</span>}</div>
        </div>}
        {tipo === "Sem técnica" && <p>Este personagem não possui técnica de assinatura.</p>}
        {!tipo && !ficha[tecnicaLegada] && <p>A técnica ainda não foi registrada.</p>}
        {tipo === "Técnica de assinatura" && ficha["Custo em Brasa"] && <p>Custo base · {ficha["Custo em Brasa"]} de Brasa</p>}
      </section>
      {tipo !== "Sem técnica" && camposTecnica.map(campo => {
        const texto = ficha[campo] || (campo === "Conceito" ? ficha[tecnicaLegada] : "");
        return texto && <PainelRecolhivel key={campo} titulo={campo}><p className={styles.texto}>{texto}</p></PainelRecolhivel>;
      })}
    </>
  );
}

function Detalhes({ ficha, campanhaId, personagemId, versao, editavel }: {
  ficha: DadosFicha; campanhaId: string; personagemId: string; versao: string; editavel: boolean;
}) {
  return (
    <section className="vtt-ficha-painel vtt-ficha-texto vtt-ficha-detalhes">
      <h2>Detalhes do personagem</h2>
      <EditarDetalhes
        key={JSON.stringify(camposDetalhes.map(campo => ficha[campo] || ""))}
        campanhaId={campanhaId} personagemId={personagemId} versao={versao} ficha={ficha} editavel={editavel}
      />
    </section>
  );
}

function Consulta({ ficha, caminhoEdicao, campanhaId, personagemId, versao }: { ficha: DadosFicha; caminhoEdicao?: string; campanhaId:string; personagemId:string; versao:string }) {
  const itensPrevistos = antecedentesDaFicha(ficha).flatMap(nome => antecedentes.find(a => a.nome === nome)?.itens ?? []).join(" ");
  return <aside className="vtt-ficha-consulta" aria-label="Inventário">
    <PainelRecolhivel titulo="Inventário" className="vtt-ficha-inventario">
      <PainelInventario campanhaId={campanhaId} personagemId={personagemId} ficha={ficha} versao={versao} editavel={!!caminhoEdicao}/>
      {!ficha["Itens estruturados"] && itensPrevistos && <p>Equipamento previsto nos antecedentes: {itensPrevistos}</p>}
    </PainelRecolhivel>
  </aside>;
}
const tiposHabilidade = {raca:"Raça",classe:"Classe",funcao:"Função",proficiencia:"Proficiências",antecedente:"Antecedente"} as const;
function HabilidadeCard({tipo,titulo,origem,simbolo,children}:{tipo:keyof typeof tiposHabilidade; titulo:string; origem:string; simbolo?:string; children:ReactNode}) {
  return <article className={styles.habilidadeCard} data-tipo={tipo}>
    <header><span className={styles.habilidadeIcone}><SimboloYacidia nome={simbolo||tipo}/></span><div><small>{tiposHabilidade[tipo]} · {origem}</small><h3>{titulo}</h3></div></header>
    <div className={styles.habilidadeTexto}>{children}</div>
  </article>;
}
function Habilidades({ficha}:{ficha:DadosFicha}) {
  const funcao = funcoes.find(opcao => opcao === ficha.Função);
  const classe = classes.find(opcao => opcao === ficha.Classe);
  const raca = racas.find(opcao => opcao === ficha.Raça);
  const beneficios = antecedentesDaFicha(ficha).flatMap(nome => antecedentes.find(a => a.nome === nome && a.nota) ?? []);
  const nivelAtual=Number(ficha.Nível)||1, segunda=classes.find(c=>c===ficha["Segunda classe"]);
  const {nivel1:nivelPrincipal, nivel2:nivelSecundario}=niveisDeClasse(ficha);
  const habilidadesDaFuncao=funcao?dadosFuncoes[funcao].habilidades.filter(h=>h.nivel<=(segunda?Math.min(nivelAtual,5):nivelAtual)):[];
  const melhoradas:Record<string,string>={Combatente:"Os efeitos de Ímpeto sanguinário agora duram duas rodadas.",Tanque:"Quatro reações extras de bloqueio por rodada.",Suporte:"O bônus de Adrenalina do salvador pode acumular."};
  const tracos=raca?(camposPorRaca[raca]??[]).filter(campo=>ficha[prefixoRacial+campo.nome]):[];
  const prof=proficiencias(ficha);
  return <section className="vtt-ficha-painel"><h2>Traços e habilidades</h2><div className={styles.habilidadesGrade}>
    {raca&&<HabilidadeCard tipo="raca" titulo={raca} origem={raca}><p>{dadosRacas[raca].descricao}</p>{tracos.length>0&&<dl className={styles.narrativa}>{tracos.map(({nome})=><div key={nome}><dt>{nome}</dt><dd>{ficha[prefixoRacial+nome]}</dd></div>)}</dl>}</HabilidadeCard>}
    {classe&&<HabilidadeCard tipo="classe" titulo={habilidadesIniciais[classe][0]} origem={`${classe} · Nível 1`}><p>{habilidadesIniciais[classe][1]}</p></HabilidadeCard>}
    {classe&&(habilidadesClasse[classe]||[]).filter(h=>h.nivel<=nivelPrincipal).map(h=><HabilidadeCard key={classe+"-"+h.nivel} tipo="classe" titulo={h.nome} origem={`${classe} · Nível ${h.nivel}`}><p>{h.efeito}</p></HabilidadeCard>)}
    {segunda&&nivelSecundario>0&&<HabilidadeCard tipo="classe" titulo={habilidadesIniciais[segunda][0]} origem={`${segunda} · Nível 1`}><p>{habilidadesIniciais[segunda][1]}</p></HabilidadeCard>}
    {segunda&&(habilidadesClasse[segunda]||[]).filter(h=>h.nivel<=nivelSecundario).map(h=><HabilidadeCard key={segunda+"-"+h.nivel} tipo="classe" titulo={h.nome} origem={`${segunda} · Nível ${h.nivel}`}><p>{h.efeito}</p></HabilidadeCard>)}
    {segunda&&nivelSecundario>=2&&funcao&&<HabilidadeCard tipo="funcao" simbolo={funcao} titulo="Função aprimorada" origem={funcao}><p>{melhoradas[funcao]}</p></HabilidadeCard>}
    {funcao==="Tanque"&&<HabilidadeCard tipo="funcao" simbolo={funcao} titulo="Vida adicional" origem={funcao}><p>+1d12 de Vida máxima por nível.</p></HabilidadeCard>}
    {habilidadesDaFuncao.map(h=><HabilidadeCard key={h.nome} tipo="funcao" simbolo={funcao} titulo={h.nome} origem={`${funcao} · Nível ${h.nivel}`}><p>{h.efeito}</p></HabilidadeCard>)}
    {beneficios.map(a=><HabilidadeCard key={a.nome} tipo="antecedente" titulo={a.nome} origem="Benefício"><p>{a.nota}</p></HabilidadeCard>)}
    {prof&&<HabilidadeCard tipo="proficiencia" titulo="Proficiências" origem="Classe"><p>{prof}</p></HabilidadeCard>}
    {!raca&&!classe&&!funcao&&!beneficios.length&&!prof&&<p>Nenhuma habilidade registrada.</p>}
  </div></section>;
}

export default async function FichaYacidia({ campanhaId, campanha, personagem, editar, aba }: Props) {
  const supabase = await criarClienteSupabase();
  const {data} = await supabase.auth.getClaims();
  const mestre = !!campanha.mestreId && data?.claims.sub===campanha.mestreId && !campanha.encerradaEm;
  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${personagem.id}`;
  const urlDaAba = (selecao: Props["aba"]) => selecao === "ficha" ? caminhoFicha : `${caminhoFicha}?aba=${selecao}`;
  const urlEdicao = `${urlDaAba(aba)}${aba === "ficha" ? "?" : "&"}editar=1`;
  const linkEdicaoGeral = campanha.encerradaEm ? undefined : `${caminhoFicha}?editar=1`;
  const modoEdicao = editar && !campanha.encerradaEm && aba !== "detalhes";
  const ficha = lerFichaYacidia(personagem.dados);
  const versaoSalva = objetoSalvo(personagem.dados).yacidiaVersao;
  const versao = typeof versaoSalva === "string" ? versaoSalva : "";
  const retrato = lerIdRetrato(personagem.dados);
  const morto = personagemEstaMorto(personagem.dados);
  const podeRolar = !modoEdicao && !campanha.encerradaEm && !morto;

  return (
    <main className={`vtt-ficha ${styles.pagina}${modoEdicao ? "" : " vtt-ficha-ampla"}`}>
      <FundoFicha personagemId={personagem.id} sistema="yacidia" />
      <MesaTestes campanhaId={campanhaId} sistema="Yacidia" temaPersonagemId={personagem.id} dadosFlutuantes
        dadosLivres={podeRolar} personagemId={podeRolar ? personagem.id : undefined}>
      <header className="vtt-ficha-barra-nova">
        <Link href={caminhoCampanha} className="vtt-ficha-logo" aria-label="Voltar à campanha"><Image width={32} height={32} src="/icon.png" alt="VTTETAS"/></Link>
        <HistoricoTestes />
        <TemaFicha personagemId={personagem.id} sistema="yacidia">
          {!campanha.encerradaEm && (
            <Link
              href={modoEdicao ? urlDaAba(aba) : aba === "detalhes" ? caminhoFicha+"?editar=1" : `${urlEdicao}${aba === "tecnica" ? "#tecnica" : ""}`}>
              {modoEdicao ? "Cancelar edição" : "Editar ficha"}
            </Link>
          )}
          <a href={`/dashboard/campanhas/${campanhaId}/personagens/${personagem.id}/exportar`} download>Exportar ficha</a>
        </TemaFicha>
      </header>
      <div className="vtt-ficha-conteudo">
      {modoEdicao ? (
        <section className="vtt-ficha-painel vtt-ficha-edicao">
          <h2>{personagem.nome} · Editar ficha</h2>
          <FormularioYacidia key={versao} campanhaId={campanhaId} personagemId={personagem.id} nome={personagem.nome}
            ficha={ficha} versao={versao} abaTecnica={aba === "tecnica"} abaRetorno={aba === "tecnica" || aba === "habilidades" || aba === "progressao" ? aba : undefined} />
        </section>
      ) : (
        <div className="vtt-ficha-paineis">
          <aside className="vtt-ficha-resumo" aria-label="Retrato, identidade e recursos">
            <div className="vtt-ficha-identificacao">
              <div className={`${styles.retratoBloco} vtt-ficha-foto`}>
              <figure className="vtt-ficha-retrato-painel">
                {retrato ? (
                  <Image src={urlRetrato(campanhaId, personagem.id, retrato)} alt={`Retrato de ${personagem.nome}`}
                    fill sizes="(max-width: 40rem) 25vw, 256px" unoptimized />
                ) : <span className={styles.letra} aria-hidden="true">{Array.from(personagem.nome)[0]}</span>}
              </figure>
              {linkEdicaoGeral && <EditarRetrato campanhaId={campanhaId} personagemId={personagem.id} versao={versao} temRetrato={!!retrato} />}
              </div>
              <header className="vtt-auth-cartao vtt-ficha-cabecalho">
                <div className="vtt-ficha-apresentacao min-w-0">
                  <h1 className="font-bold">{personagem.nome}</h1>
                  {morto && <p className="text-sm font-semibold text-rose-400">Morto</p>}
                  <p className="vtt-ficha-contexto">{campanha.nome} · Yacidia RPG</p>
                  {campanha.encerradaEm && <p>Campanha encerrada</p>}
                </div>
                <dl className="vtt-ficha-identidade">
                  {[["Raça", ficha.Raça], [ficha["Segunda classe"] ? "Classes" : "Classe", textoClasses(ficha)], ["Função", ficha.Função],
                    ["Antecedentes", antecedentesDaFicha(ficha).join(" · ")], ["Nível", ficha.Nível]].map(([rotulo, valor]) => (
                    <div key={rotulo}><dt>{rotulo}</dt><dd>{valor || "—"}</dd></div>
                  ))}
                </dl>
                <Link className={styles.xpResumo} href={urlDaAba("progressao")}><BarraProgressao ficha={ficha}/></Link>
              </header>
            </div>
            <section className="vtt-ficha-painel vtt-ficha-recursos-painel">
              <h2>Recursos</h2>
              <div className={`vtt-ficha-recursos ${styles.recursos}`}>
                {recursosComLimite.map(({ nome, atual, maximo }) => (
                  <Recurso key={nome} campanhaId={campanhaId} personagemId={personagem.id}
                    nome={nome} atual={ficha[atual]} maximo={ficha[maximo]} editavel={!!linkEdicaoGeral} />
                ))}
                {fatoresSemLimite.map(nome => (
                  <Recurso key={nome} campanhaId={campanhaId} personagemId={personagem.id}
                    nome={nome} atual={ficha[nome] || "0"} editavel={!!linkEdicaoGeral} />
                ))}
              </div>
              {mestre && <Descanso campanhaId={campanhaId} personagemId={personagem.id} versao={versao}/>}
              {linkEdicaoGeral && <Link className="vtt-ficha-botao-modal" href={`${linkEdicaoGeral}#recursos`}>Ajustar recursos</Link>}
            </section>
          </aside>

          <div className="vtt-ficha-centro">
            <MissoesFixadas campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} editavel={!!linkEdicaoGeral}/>
            <nav className={`vtt-ficha-abas ${styles.abas}`} aria-label="Abas da ficha">
              {abas.map(opcao => (
                <Link key={opcao.id} href={urlDaAba(opcao.id)}
                  className={`vtt-ficha-aba${aba === opcao.id ? " vtt-ficha-aba-ativa" : ""}`}
                  aria-current={aba === opcao.id ? "page" : undefined}>{opcao.nome}</Link>
              ))}
            </nav>
            {aba === "tecnica" ? <><Tecnica ficha={ficha}/><PainelMagia campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} editavel={!!linkEdicaoGeral}/></> : aba === "detalhes" ? <Detalhes ficha={ficha} campanhaId={campanhaId} personagemId={personagem.id} versao={versao} editavel={!!linkEdicaoGeral}/> : aba === "habilidades" ? <Habilidades ficha={ficha}/> : aba === "progressao" ? <PainelProgressao campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} mestre={mestre} editavel={!!linkEdicaoGeral}/>
              : <><AtributosECombate ficha={ficha} linkEditar={linkEdicaoGeral ? `${linkEdicaoGeral}#recursos` : undefined} />{usaFatores(ficha)&&<PainelFatores campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} editavel={!!linkEdicaoGeral}/>}{podeRolar&&<PainelTestes campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} mestre={mestre}/>}</>}
          </div>
          <Consulta ficha={ficha} caminhoEdicao={linkEdicaoGeral} campanhaId={campanhaId} personagemId={personagem.id} versao={versao} />
        </div>
      )}
      </div>
      {modoEdicao && aba === "ficha" && (
        <DestinoPersonagem campanhaId={campanhaId} personagemId={personagem.id} nome={personagem.nome} morto={morto} />
      )}
      </MesaTestes>
    </main>
  );
}
