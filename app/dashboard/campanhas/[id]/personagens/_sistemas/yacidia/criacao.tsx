"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CadernoDupla, MarcaCaderno } from "../../_compartilhado/caderno-criacao";
import CartoesEspecie from "../../_compartilhado/cartoes-especie";
import { rolarVidaInicialYacidia, salvarFichaYacidia } from "./actions";
import CamposAntecedente from "./campos-antecedente";
import CamposDetalhes from "./campos-detalhes";
import CamposRaca from "./campos-raca";
import CamposTecnica from "./campos-tecnica";
import CamposFuncao from "./campos-funcao";
import { dadosClasses, dadosRacas, habilidadesIniciais, resumoMaestrias } from "./catalogo";
import { atributos, classes, dadosDoFormulario, funcoes, pericias, racas } from "./dados";
import { lerTracosRaciais } from "./tracos-raciais";
import EtapaAtributos from "./etapa-atributos";
import { prepararRetrato } from "./preparar-retrato";
import EtapaVida from "./etapa-vida";
import { legadosClassicos } from "./multiclasse";
import SeletorMaestrias, { nomesElegiveis } from "./seletor-maestrias";
import { desbloquearSomRolagem, prepararSomRolagem } from "../../_compartilhado/som-rolagens";
import { somarDados } from "./rolar-atributos";
import { dadosVida, type PlanoVida, type RolagemVida } from "./status";
import styles from "./yacidia.module.css";

const etapas = ["Nome", "Atributos", "Raça", "Antecedente", "Função", "Classe", "Técnica de assinatura", "Detalhes", "Maestrias iniciais", "Vida inicial"];
type Raca = typeof racas[number];
type Funcao = typeof funcoes[number];
type Classe = typeof classes[number];

export default function CriacaoYacidia({ campanhaId }: { campanhaId: string }) {
  const id = useId();
  const [etapa, definirEtapa] = useState(0);
  const [erroEtapa, definirErroEtapa] = useState("");
  const [preparando, definirPreparando] = useState(false);
  const [erro, salvar, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, null), null);
  const [raca, definirRaca] = useState<Raca | "">("");
  const [funcao, definirFuncao] = useState<Funcao | "">("");
  const [classe, definirClasse] = useState<Classe | "">("");
  const [legados, definirLegados] = useState<string[]>([]);
  const [legado, definirLegado] = useState("");
  const [rolagens, definirRolagens] = useState<(number[] | null)[]>(() => atributos.map(() => null));
  const [comprovantes, definirComprovantes] = useState<(string | null)[]>(() => atributos.map(() => null));
  const [distribuicao, definirDistribuicao] = useState(() => atributos.map((_, indice) => indice));
  const [baseMaestrias, definirBaseMaestrias] = useState<Record<string,string> | null>(null);
  const [maestrias, definirMaestrias] = useState<string[]>([]);
  const [plano, definirPlano] = useState<PlanoVida | null>(null);
  const [vida, definirVida] = useState<{ vida: RolagemVida; comprovante: string } | null>(null);
  const [rolandoVida, definirRolandoVida] = useState(false);
  const rolandoRef = useRef(false);
  const formulario = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const ultimaEtapa = etapa === etapas.length - 1;

  useEffect(() => {
    if (etapa > 0) titulo.current?.focus();
  }, [etapa]);

  function atualizarLegados(escolhida: string) {
    const dados = new FormData(formulario.current ?? undefined);
    const ficha = Object.fromEntries([...dados].filter((e): e is [string, string] => typeof e[1] === "string"));
    ficha["Antecedentes extras"] = JSON.stringify(dados.getAll("antecedenteExtra"));
    ficha["Legado do antecedente próprio"] = ficha["Tipo de antecedente"] === "personalizado" ? ficha.Legado : "";
    definirLegados(escolhida ? legadosClassicos(ficha, escolhida) : []);
  }

  async function avancar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (pendente || preparando || rolandoVida) return;
    const form = formulario.current;
    if (!form) return;
    const campos = form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      `[data-etapa="${etapa}"] :is(input, select, textarea)`,
    );
    for (const campo of campos) {
      if (!campo.reportValidity()) return;
    }

    const dados = new FormData(form);
    if (etapa === 0 && !String(dados.get("Nome") ?? "").trim()) {
      definirErroEtapa("Preencha o nome do personagem.");
      return;
    }
    if (etapa === 1 && rolagens.some(rolagem => !rolagem)) {
      definirErroEtapa("Role os cinco atributos antes de continuar.");
      return;
    }
    if (etapa === 2 && !raca) {
      definirErroEtapa("Escolha uma raça.");
      return;
    }
    if (etapa === 2 && raca) {
      const tracos = lerTracosRaciais(dados, raca, pericias.map(([nome]) => nome), true);
      if (tracos.erro !== undefined) {
        definirErroEtapa(tracos.erro);
        return;
      }
    }
    if (etapa === 3 && !String(dados.get("Antecedente") || "").trim()) { definirErroEtapa("Escolha um antecedente."); return; }
    if (etapa === 3 && dados.get("Tipo de antecedente") === "personalizado") {
      const repetiuPericia = dados.get("Perícia do antecedente 1") === dados.get("Perícia do antecedente 2");
      const repetiuClasse = dados.get("Classe do antecedente 1") === dados.get("Classe do antecedente 2");
      if (repetiuPericia || repetiuClasse) {
        definirErroEtapa("Escolha duas perícias diferentes e duas classes diferentes.");
        return;
      }
    }
    if (etapa === 3) atualizarLegados(classe);
    if (etapa === 4 && !funcao) {
      definirErroEtapa("Escolha uma das três funções.");
      return;
    }
    if (etapa === 6 && !dados.get("Tipo de técnica")) {
      definirErroEtapa("Escolha o tipo de técnica.");
      return;
    }
    if (etapa >= 7 && !String(dados.get("História") ?? "").trim()) {
      definirErroEtapa("Preencha a história do personagem.");
      return;
    }
    dados.set("rolagens", JSON.stringify(rolagens));
    dados.set("distribuicao", JSON.stringify(distribuicao));
    dados.set("atributosComprovantes", JSON.stringify(comprovantes));
    if (etapa === 7) {
      const leitura = dadosDoFormulario(dados, true, true);
      if (leitura.erro !== undefined) { definirErroEtapa(leitura.erro); return; }
      definirBaseMaestrias(leitura.ficha);
      definirMaestrias(anteriores=>anteriores.filter(n=>nomesElegiveis(leitura.ficha).some(x=>x===n)));
    }
    if (etapa === 8) {
      const leitura = dadosDoFormulario(dados, true);
      if (leitura.erro !== undefined) { definirErroEtapa(leitura.erro); return; }
      try {
        const novo = dadosVida(leitura.ficha);
        if (JSON.stringify(novo) !== JSON.stringify(plano)) definirVida(null);
        definirPlano(novo);
      } catch (falha) {
        definirErroEtapa(falha instanceof Error ? falha.message : "Confira os dados de Vida.");
        return;
      }
    }
    definirErroEtapa("");
    if (!ultimaEtapa) {
      definirEtapa(etapa + 1);
      return;
    }
    if (!vida) { definirErroEtapa("Role os dados de Vida antes de criar."); return; }
    dados.set("vidaComprovante", vida.comprovante);
    definirPreparando(true);
    try {
      await prepararRetrato(dados);
      startTransition(() => salvar(dados));
    } catch (falha) {
      definirErroEtapa(falha instanceof Error ? falha.message : "Não foi possível preparar o retrato.");
    } finally {
      definirPreparando(false);
    }
  }

  async function rolarVida() {
    if (!formulario.current || vida || rolandoRef.current) return;
    rolandoRef.current=true;
    desbloquearSomRolagem(); void prepararSomRolagem();
    definirErroEtapa("");
    definirRolandoVida(true);
    const dados = new FormData(formulario.current);
    dados.delete("retrato");
    dados.set("rolagens", JSON.stringify(rolagens));
    dados.set("distribuicao", JSON.stringify(distribuicao));
    dados.set("atributosComprovantes", JSON.stringify(comprovantes));
    try {
      const resultado = await rolarVidaInicialYacidia(campanhaId, dados);
      if ("erro" in resultado) { definirErroEtapa(resultado.erro); terminarRolagem(); return; }
      definirVida(resultado);
    } catch { definirErroEtapa("Não foi possível rolar a Vida. Tente novamente."); terminarRolagem(); }
  }

  function terminarRolagem() { rolandoRef.current=false; definirRolandoVida(false); }

  const resumo = <><MarcaCaderno sistema="yacidia"/><dl className="vtt-caderno-resumo">{raca && <><dt>Raça</dt><dd>{raca}</dd></>}{funcao && <><dt>Função</dt><dd>{funcao}</dd></>}{classe && <><dt>Classe</dt><dd>{classe}</dd></>}</dl></>;
  return (
    <form ref={formulario} action={salvar} onSubmit={avancar} noValidate aria-describedby={erroEtapa || erro ? `${id}-erro` : undefined}>
      <div className="vtt-criacao-progresso">
        <label htmlFor={`${id}-progresso`}>Etapa {etapa + 1} de {etapas.length}</label>
        <progress id={`${id}-progresso`} max={etapas.length} value={etapa + 1} />
      </div>
      <h2 ref={titulo} tabIndex={-1}>{etapas[etapa]}</h2>
      <div className={styles.etapa} data-etapa={0} hidden={etapa !== 0}>
        <CadernoDupla esquerda={<>
        <label>Nome do personagem<input name="Nome" maxLength={80} required /></label>
        <input type="hidden" name="Nível" value="1" />
        </>} direita={<>
{resumo}
        </>}/> 
      </div>
      <div className={styles.etapa} data-etapa={1} hidden={etapa !== 1}>
        <CadernoDupla esquerda={<>
        <EtapaAtributos campanhaId={campanhaId} rolagens={rolagens} distribuicao={distribuicao} aoRolar={(indice, dados, comprovante) => {
          definirComprovantes(anteriores => anteriores.map((valor, posicao) => posicao === indice ? comprovante : valor));
          definirRolagens(anteriores => anteriores.map((valor, posicao) => posicao === indice ? dados : valor));
        }} aoDistribuir={(indice, novo) => {
          definirDistribuicao(anteriores => anteriores.map((valor, posicao) =>
            posicao === indice ? novo : valor === novo ? anteriores[indice] : valor));
        }} />
        </>} direita={<>
<h3>Resultados dos atributos</h3><div className="vtt-caderno-ficha-atributos">{atributos.map((nome,i)=>{
          const dados=rolagens[distribuicao[i]];
          const total=dados?somarDados(dados).total:null;
          return <div key={nome}><strong>{total===null?"—":total>0?"+"+total:total}</strong><span>{nome}</span></div>;
        })}</div>
        </>}/> 
      </div>
      <div className={styles.etapa} data-etapa={2} hidden={etapa !== 2}>
        <CadernoDupla esquerda={<>
        <CartoesEspecie sistema="yacidia" titulo="Escolha uma raça" valor={raca}
          opcoes={racas.map(nome => ({ id: dadosRacas[nome].id, valor: nome, nome }))}
          aoEscolher={valor => {
            const escolhida = racas.find(nome => nome === valor);
            if (escolhida) definirRaca(escolhida);
            if (escolhida === "Elfo negro" && classe === "Mestre de feitiços") definirClasse("");
          }} />
        <input type="hidden" name="Raça" value={raca} />

        </>} direita={<>
        {raca ? <><h3>{raca}</h3><p className={styles.beneficios}>{dadosRacas[raca].descricao}</p></> : <p>Selecione uma raça para ver seus benefícios.</p>}
        <CamposRaca key={raca} raca={raca} criacao />
        </>}/> 
      </div>
      <div className={styles.etapa} data-etapa={3} hidden={etapa !== 3}>
        <CamposAntecedente criacao />
      </div>
      <div className={styles.etapa} data-etapa={4} hidden={etapa !== 4}>
        <CamposFuncao criacao valor={funcao} aoEscolher={definirFuncao} />
      </div>
      <div className={styles.etapa} data-etapa={5} hidden={etapa !== 5}>
        <CadernoDupla esquerda={<>
        <CartoesEspecie sistema="yacidia" titulo="Escolha sua classe" valor={classe}
          opcoes={[{ id: "sem-classe", valor: "", nome: "Sem classe" }, ...classes.map(nome => ({
            id: nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll(" ", "-"),
            valor: nome, nome, desabilitada: raca === "Elfo negro" && nome === "Mestre de feitiços",
          }))]} aoEscolher={valor => {
            const escolhida = classes.find(opcao => opcao === valor) ?? "";
            definirClasse(escolhida);
            atualizarLegados(escolhida);
          }} categoria="classes" />
        <input type="hidden" name="Classe" value={classe} />

        </>} direita={<>
        {classe && (
          <div className={styles.beneficios}>
            <h3>{classe}</h3>
            <p>{dadosClasses[classe].descricao}</p>
            <p><strong>Perícias:</strong> {resumoMaestrias(dadosClasses[classe].pericias)}</p>
            <p><strong>Bônus de Vida por nível:</strong> +{dadosClasses[classe].vida}</p>
            <div className={styles.habilidadeInicial}>
              <h4>{habilidadesIniciais[classe][0]} <small>· Nível 1</small></h4>
              <p>{habilidadesIniciais[classe][1]}</p>
            </div>
          </div>
        )}
        {!classe && <p>Sem classe — escolha uma classe para consultar seus benefícios.</p>}
        {classe && legados.length > 1 && <label>Legado
          <select name="Legado escolhido" value={legados.includes(legado) ? legado : legados[0]} onChange={evento => definirLegado(evento.target.value)}>
            {legados.map(nome => <option key={nome}>{nome}</option>)}
          </select>
        </label>}
        </>}/> 
      </div>
      <div className={styles.etapa} data-etapa={6} hidden={etapa !== 6}>
        <CamposTecnica criacao elfoNegro={raca === "Elfo negro"} />
      </div>
      <div className={styles.etapa} data-etapa={7} hidden={etapa !== 7}>
        <CadernoDupla esquerda={<>
        <label>Movimento base (m, se definido pelo mestre)
          <input type="number" name="Movimento" min={0} max={999999} placeholder="A definir" disabled={raca === "Unicórnio"}/>
          {raca === "Fada" && <small>+6 m de bônus racial aplicado automaticamente.</small>}
        </label>
        <CamposDetalhes />
        </>} direita={<>
{resumo}
        </>}/> 
      </div>
      {maestrias.map(nome=><input type="hidden" key={nome} name="maestriaInicial" value={nome}/>)}
      {etapa===8 && baseMaestrias && <div className={styles.etapa} data-etapa={8}>
        <CadernoDupla esquerda={<SeletorMaestrias ficha={baseMaestrias} quantidade={2} escolhidas={maestrias} aoEscolher={definirMaestrias}/>} direita={resumo}/>
      </div>}
      {ultimaEtapa && plano && <div className={styles.etapa} data-etapa={9}>
        <CadernoDupla esquerda={<EtapaVida plano={plano} vida={vida?.vida ?? null} rolando={rolandoVida} aoRolar={rolarVida} aoTerminar={terminarRolagem} />} direita={resumo}/>
      </div>}
      {(erroEtapa || erro) && <p role="alert" id={`${id}-erro`} className={styles.erro}>{erroEtapa || erro}</p>}
      <div className="vtt-caderno-navegacao">
      {etapa > 0 && (
        <button type="button" disabled={pendente || preparando || rolandoVida} onClick={() => {
          definirEtapa(etapa - 1);
          definirErroEtapa("");
        }}>Voltar</button>
      )}
      <button type="submit" disabled={pendente || preparando || rolandoVida || ultimaEtapa && !vida || etapa===8 && !!baseMaestrias && maestrias.length!==Math.min(2,nomesElegiveis(baseMaestrias).length)}>
        {pendente || preparando ? "Criando…" : ultimaEtapa ? "Criar personagem" : "Continuar"}
      </button>
      </div>
    </form>
  );
}
