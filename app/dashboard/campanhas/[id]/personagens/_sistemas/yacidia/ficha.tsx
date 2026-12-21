import { criarClienteSupabase } from "../../../../../../../lib/supabase/server";
import { ranqueBrasa } from "./status";
import { bonusEquipamentos } from "./inventario";
import { habilidadesClasse } from "./progressao-catalogo";
import PainelTestes from "./painel-testes";
import PainelProgressao from "./painel-progressao";
import PainelMagia from "./painel-magia";
import PainelInventario from "./painel-inventario";
import Image from "next/image";
import Link from "next/link";

import { lerIdRetrato, urlRetrato } from "../../../../../../../lib/retrato-personagem";
import { personagemEstaMorto } from "../../../../../../../lib/estado-personagem";
import DestinoPersonagem from "../../_compartilhado/destino-personagem";
import PainelRecolhivel from "../../_compartilhado/painel-recolhivel";
import TemaFicha from "../../_compartilhado/tema-ficha";
import { BotaoDado, HistoricoTestes, MesaTestes } from "../../_compartilhado/mesa-testes";
import { antecedentes, dadosFuncoes, dadosRacas, habilidadesIniciais, resumoMaestrias } from "./catalogo";
import {
  aparenciasAtributo, atributos, bonusFormatado, camposCombate, camposDetalhes, camposTecnica, classes,
  dadosMaestria, funcoes, legendaTecnica, lerFichaYacidia, modificador, objetoSalvo, pericias, racas,
  recursosComLimite, tecnicaLegada,
} from "./dados";
import EditarDetalhes from "./editar-detalhes";
import FormularioYacidia from "./formulario";
import Recurso, { Descanso } from "./recursos";
import PericiaYacidia from "./pericia";
import { camposPorRaca, prefixoRacial } from "./tracos-raciais";
import styles from "./yacidia.module.css";

const abas = [
  { id: "ficha", nome: "Ficha do personagem" },
  { id: "tecnica", nome: "Ficha da Técnica" },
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
  const grupos = [...dadosMaestria].reverse();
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
              {ficha[atributo] && <small>Base {ficha[atributo]}</small>}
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
        {grupos.map(faces => {
          const grupo = pericias.filter(([nome]) => Number(ficha[nome] || 0) === faces);
          if (!grupo.length) return null;
          return (
            <div className={styles.grupoPericias} key={faces}>
              <h3>{faces ? `Maestria · 1d${faces}` : "Sem maestria"}</h3>
              <dl className={styles.pericias}>
                {grupo.map(([nome]) => (
                  <PericiaYacidia key={nome} nome={nome} maestria={faces} />
                ))}
              </dl>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function Tecnica({ ficha }: { ficha: DadosFicha }) {
  const tipo = ficha["Tipo de técnica"];
  return (
    <>
      <section className="vtt-ficha-painel vtt-ficha-texto">
        <h2>{ficha[legendaTecnica] || "Técnica de assinatura"}</h2>
        {tipo && <p className="vtt-ficha-contexto">{tipo}</p>}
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

function Detalhes({ ficha }: { ficha: DadosFicha }) {
  const antecedente = ficha["Tipo de antecedente"] === "personalizado"
    ? undefined : antecedentes.find(opcao => opcao.nome === ficha.Antecedente);
  const proprio = ficha["Tipo de antecedente"] === "personalizado";
  return (
    <section className="vtt-ficha-painel vtt-ficha-texto vtt-ficha-detalhes">
      <h2>Detalhes do personagem</h2>
      {camposDetalhes.map(campo => (
        <PainelRecolhivel key={campo} titulo={campo} className="vtt-ficha-detalhe-bloco">
          <p className={styles.texto}>{ficha[campo] || "Ainda não preenchido."}</p>
        </PainelRecolhivel>
      ))}
      {ficha.Legado && (
        <PainelRecolhivel titulo="Legado" className="vtt-ficha-detalhe-bloco">
          <p className={styles.texto}>{ficha.Legado}</p>
        </PainelRecolhivel>
      )}
      {(antecedente || proprio) && (
        <PainelRecolhivel titulo={`Antecedente · ${ficha.Antecedente}`} className="vtt-ficha-detalhe-bloco">
          <dl className={styles.narrativa}>
            <div><dt>Perícias</dt><dd>{proprio
              ? [ficha["Perícia do antecedente 1"], ficha["Perícia do antecedente 2"]].filter(Boolean).join(", ")
              : resumoMaestrias(antecedente?.pericias ?? {}) || "—"}</dd></div>
            <div><dt>Classes compatíveis</dt><dd>{proprio
              ? [ficha["Classe do antecedente 1"], ficha["Classe do antecedente 2"]].filter(Boolean).join(", ")
              : antecedente?.classes.join(", ") || "—"}</dd></div>
            {antecedente?.nota && <div><dt>Benefício</dt><dd>{antecedente.nota}</dd></div>}
          </dl>
        </PainelRecolhivel>
      )}
    </section>
  );
}

function Consulta({ ficha, caminhoEdicao, campanhaId, personagemId, versao }: { ficha: DadosFicha; caminhoEdicao?: string; campanhaId:string; personagemId:string; versao:string }) {
  const funcao = funcoes.find(opcao => opcao === ficha.Função);
  const classe = classes.find(opcao => opcao === ficha.Classe);
  const raca = racas.find(opcao => opcao === ficha.Raça);
  const antecedente = ficha["Tipo de antecedente"] !== "personalizado"
    ? antecedentes.find(opcao => opcao.nome === ficha.Antecedente)
    : undefined;
  const nivelAtual = Number(ficha.Nível) || 1;
  const segunda = classes.find(c=>c===ficha["Segunda classe"]);
  const nivelPrincipal = segunda ? Math.min(nivelAtual,5) : nivelAtual;
  const nivelSecundario = segunda ? Math.max(0,nivelAtual-5) : 0;
  const habilidadesDaFuncao = funcao ? dadosFuncoes[funcao].habilidades.filter(habilidade => habilidade.nivel <= nivelPrincipal) : [];
  const melhoradas: Record<string,string> = { Combatente:"Os efeitos de Ímpeto sanguinário agora duram duas rodadas.", Tanque:"Quatro reações extras de bloqueio por rodada.", Suporte:"O bônus de Adrenalina do salvador pode acumular." };
  const tracos = raca ? (camposPorRaca[raca] ?? []).filter(campo => ficha[prefixoRacial + campo.nome]) : [];
  return (
    <aside className="vtt-ficha-consulta" aria-label="Inventário e habilidades">
      <PainelRecolhivel titulo="Inventário" className="vtt-ficha-inventario">
        <PainelInventario campanhaId={campanhaId} personagemId={personagemId} ficha={ficha} versao={versao} editavel={!!caminhoEdicao}/>
        {!ficha["Itens estruturados"] && antecedente?.itens && <p>Equipamento previsto no antecedente: {antecedente.itens}</p>}
      </PainelRecolhivel>

      <PainelRecolhivel titulo="Habilidades" className="vtt-ficha-talentos">
        {raca && (
          <PainelRecolhivel titulo={`Raça · ${raca}`}>
            <p>{dadosRacas[raca].descricao}</p>
            {tracos.length > 0 && (
              <dl className={styles.narrativa}>
                {tracos.map(({ nome }) => (
                  <div key={nome}><dt>{nome}</dt><dd>{ficha[prefixoRacial + nome]}</dd></div>
                ))}
              </dl>
            )}
          </PainelRecolhivel>
        )}
        {classe && (
          <PainelRecolhivel titulo={habilidadesIniciais[classe][0]}>
            <p className={styles.origemHabilidade}>{classe} · Nível 1</p>
            <p>{habilidadesIniciais[classe][1]}</p>
          </PainelRecolhivel>
        )}
        {classe && (habilidadesClasse[classe] || []).filter(h=>h.nivel<=nivelPrincipal).map(h=><PainelRecolhivel key={classe+"-"+h.nivel} titulo={h.nome}><p className={styles.origemHabilidade}>{classe} · Nível {h.nivel}</p><p className={styles.texto}>{h.efeito}</p></PainelRecolhivel>)}
        {segunda && nivelSecundario>0 && <PainelRecolhivel titulo={habilidadesIniciais[segunda][0]}><p>{segunda} · Nível 1</p><p>{habilidadesIniciais[segunda][1]}</p></PainelRecolhivel>}
        {segunda && (habilidadesClasse[segunda] || []).filter(h=>h.nivel<=nivelSecundario).map(h=><PainelRecolhivel key={segunda+"-"+h.nivel} titulo={h.nome}><p>{segunda} · Nível {h.nivel}</p><p className={styles.texto}>{h.efeito}</p></PainelRecolhivel>)}
        {segunda && nivelSecundario>=2 && funcao && <PainelRecolhivel titulo="Habilidade de função aprimorada"><p>{melhoradas[funcao]}</p></PainelRecolhivel>}
        {funcao === "Tanque" && <PainelRecolhivel titulo="Vida adicional · Tanque"><p>+1d12 de Vida máxima por nível.</p></PainelRecolhivel>}
        {habilidadesDaFuncao.map(({ nome, nivel, efeito }) => (
          <PainelRecolhivel titulo={nome} key={nome}>
            <p className={styles.origemHabilidade}>{funcao} · Nível {nivel}</p>
            <p>{efeito}</p>
          </PainelRecolhivel>
        ))}
        {!raca && !classe && funcao !== "Tanque" && !habilidadesDaFuncao.length && <p>Nenhuma habilidade registrada.</p>}
      </PainelRecolhivel>
    </aside>
  );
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
  const modoEdicao = editar && !campanha.encerradaEm;
  const ficha = lerFichaYacidia(personagem.dados);
  const versaoSalva = objetoSalvo(personagem.dados).yacidiaVersao;
  const versao = typeof versaoSalva === "string" ? versaoSalva : "";
  const retrato = lerIdRetrato(personagem.dados);
  const morto = personagemEstaMorto(personagem.dados);
  const podeRolar = !modoEdicao && !campanha.encerradaEm && !morto;

  return (
    <main className={`vtt-ficha ${styles.pagina}${modoEdicao ? "" : " vtt-ficha-ampla"}`}>
      <MesaTestes campanhaId={campanhaId} sistema="Yacidia" temaPersonagemId={personagem.id} dadosFlutuantes
        dadosLivres={podeRolar} personagemId={podeRolar ? personagem.id : undefined}>
      <div className={`vtt-ficha-barra ${styles.barra}`}>
        <div className={styles.atalhos}>
          <Link href={caminhoCampanha} className="vtt-ficha-voltar">Voltar à campanha</Link>
          <HistoricoTestes />
        </div>
        <TemaFicha personagemId={personagem.id} sistema="yacidia" />
        {!campanha.encerradaEm && (
          <Link className="vtt-inicio-botao vtt-ficha-acao-editar"
            href={modoEdicao ? urlDaAba(aba) : `${urlEdicao}${aba === "tecnica" ? "#tecnica" : ""}`}>
            {modoEdicao ? "Cancelar edição" : aba === "detalhes" ? "Editar detalhes" : "Editar"}
          </Link>
        )}
      </div>

      {modoEdicao ? (
        <section className="vtt-ficha-painel vtt-ficha-edicao">
          <h2>{personagem.nome} · {aba === "detalhes" ? "Detalhes" : "Editar ficha"}</h2>
          {aba === "detalhes" ? (
            <EditarDetalhes key={versao} campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} />
          ) : (
            <FormularioYacidia key={versao} campanhaId={campanhaId} personagemId={personagem.id} nome={personagem.nome}
              ficha={ficha} versao={versao} abaTecnica={aba === "tecnica"} />
          )}
        </section>
      ) : (
        <div className="vtt-ficha-paineis">
          <aside className="vtt-ficha-resumo" aria-label="Retrato, identidade e recursos">
            <figure className="vtt-ficha-retrato-painel">
              {retrato ? (
                <Image src={urlRetrato(campanhaId, personagem.id, retrato)} alt={`Retrato de ${personagem.nome}`}
                  fill sizes="(max-width: 40rem) 25vw, 256px" unoptimized />
              ) : <span className={styles.letra} aria-hidden="true">{Array.from(personagem.nome)[0]}</span>}
            </figure>
            <header className="vtt-auth-cartao vtt-ficha-cabecalho">
              <h1 className="font-bold">{personagem.nome}</h1>
              {morto && <p className="text-sm font-semibold text-rose-400">Morto</p>}
              <p className="vtt-ficha-contexto">{campanha.nome} · Yacidia RPG</p>
              {campanha.encerradaEm && <p>Campanha encerrada</p>}
              <dl className="vtt-ficha-identidade">
                {["Raça", "Classe", "Função", "Antecedente", "Nível"].map(campo => (
                  <div key={campo}><dt>{campo}</dt><dd>{ficha[campo] || "—"}</dd></div>
                ))}
              </dl>
              {ficha["Segunda classe"] && <p>Multiclasse: {ficha["Segunda classe"]}</p>}
            </header>
            <section className="vtt-ficha-painel vtt-ficha-recursos-painel">
              <h2>Recursos</h2>
              <div className={`vtt-ficha-recursos ${styles.recursos}`}>
                {recursosComLimite.map(({ nome, atual, maximo }) => (
                  <Recurso key={nome} campanhaId={campanhaId} personagemId={personagem.id}
                    nome={nome} atual={ficha[atual]} maximo={ficha[maximo]} editavel={!!linkEdicaoGeral} />
                ))}
              </div>
              {ficha["Rolagem de Vida"] && <details><summary>Última rolagem de Vida</summary><small>{(() => { try { const r=JSON.parse(ficha["Rolagem de Vida"]); return r.dados.map((d:{faces:number;valor:number})=>"d"+d.faces+": "+d.valor).join(" + ")+" · Resiliência "+r.resiliencia+" · Classe +"+r.classe+" = "+r.ganho; } catch { return "—"; } })()}</small></details>}
              {ficha["Tipo de técnica"]==="Técnica de assinatura" && <p>Potencial: {ranqueBrasa(ficha).nome}</p>}
              <dl className={styles.fatores}>
                {["Fator de motivação", "Fator de desespero"].map(campo => (
                  <div className="vtt-ficha-item" key={campo}><dt>{campo}</dt><dd>{ficha[campo] || "—"}</dd></div>
                ))}
              </dl>
              {mestre && <Descanso campanhaId={campanhaId} personagemId={personagem.id} versao={versao}/>}
              {linkEdicaoGeral && <Link className="vtt-ficha-botao-modal" href={`${linkEdicaoGeral}#recursos`}>Ajustar recursos</Link>}
            </section>
          </aside>

          <div className="vtt-ficha-centro">
            <nav className={`vtt-ficha-abas ${styles.abas}`} aria-label="Abas da ficha">
              {abas.map(opcao => (
                <Link key={opcao.id} href={urlDaAba(opcao.id)}
                  className={`vtt-ficha-aba${aba === opcao.id ? " vtt-ficha-aba-ativa" : ""}`}
                  aria-current={aba === opcao.id ? "page" : undefined}>{opcao.nome}</Link>
              ))}
            </nav>
            {aba === "tecnica" ? <><Tecnica ficha={ficha}/><PainelMagia campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} editavel={!!linkEdicaoGeral}/></> : aba === "detalhes" ? <><Detalhes ficha={ficha}/><PainelProgressao campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} mestre={mestre}/></>
              : <><AtributosECombate ficha={ficha} linkEditar={linkEdicaoGeral ? `${linkEdicaoGeral}#recursos` : undefined} />{podeRolar&&<PainelTestes campanhaId={campanhaId} personagemId={personagem.id} ficha={ficha} versao={versao} mestre={mestre}/>}</>}
          </div>
          <Consulta ficha={ficha} caminhoEdicao={linkEdicaoGeral} campanhaId={campanhaId} personagemId={personagem.id} versao={versao} />
        </div>
      )}
      {modoEdicao && aba === "ficha" && (
        <DestinoPersonagem campanhaId={campanhaId} personagemId={personagem.id} nome={personagem.nome} morto={morto} />
      )}
      </MesaTestes>
    </main>
  );
}
