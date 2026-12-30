"use client";
import Compendio from "../../../sistemas/compendio";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { padraoNevoa } from "./nevoa";
import { coberto } from "./dados";
import { inicial, Motor, type Ferramenta } from "./motor";
import { Sessao } from "./sincronizar";
import { abrirBanco, ler, type Cena } from "./armazenamento";
import { retrato, type Registro } from "./elenco";
import { bytesImagens, type Estado } from "./dados";
import { SincronizarRecursosMestre, useRecursosDoPainel, useCondicoesDoPainel } from "../recursos-ao-vivo";
import { regraCondicao } from "../condicoes-jujutsu";
import { lerVida, ordenarTokens, proximo, type Indicador } from "./combate";
import type { Forma } from "./armazenamento";
import { lerExibicao, mostrarGrade, padrao, type Exibicao } from "./exibicao";
import { Guia } from "../../../tutorial";
import { acaoTecla, ferramentas, nomes } from "./atalhos";
import { MesaTestes } from "../personagens/_compartilhado/mesa-testes";
import { Lateral, type Aba } from "./lateral";
import type { Compacta } from "./resumo";
import css from "./mesa.module.css";

const dicas = {
  Selecionar: "Arraste um token ou o fundo. Use o scroll para aproximar.",
  Mover: "Arraste para navegar, mesmo sobre os tokens.",
  Régua: "Arraste entre dois pontos para medir em linha reta.",
  Área: "Arraste para definir o alcance. O quadrado usa a distância como lado.",
  Desenhar: "Arraste para desenhar na cena. Os traços ficam visíveis quando a cena está ao vivo.",
  Névoa: "Arraste para pintar ou selecionar um retângulo. O centro do token determina se ele aparece.",
  Ping: "Clique para destacar um ponto nesta tela.",
};

type Props = {
  chave: string; campanha: string; mestre: boolean; encerrada: boolean;
  fichas: Compacta[]; publicado:boolean; sistema:"Jujutsu"|"Yacidia"|"Generico";
  controles: Registro[]; npcs: Registro[];
};

export default function Tabuleiro(props: Props) {
  const mesa = <Mapa {...props} />;
  return props.mestre && !props.encerrada
    ? <SincronizarRecursosMestre campanhaId={props.campanha}>{mesa}</SincronizarRecursosMestre>
    : mesa;
}

function Mapa({ fichas, publicado, sistema, chave, campanha, mestre, encerrada, controles, npcs }: Props) {
  const [aba, abrirAba] = useState<Aba|null>(null);
  const chaveFicha = "vtt:ficha-mesa:" + chave;
  const [selecionado, selecionarFicha] = useState(() => {
    try { return localStorage.getItem(chaveFicha) ?? ""; } catch { return ""; }
  });
  const [nucleo, mudarNucleo] = useState<1|2|3>(1);
  function trocar(id:string) {
    selecionarFicha(id);
    mudarNucleo(1);
    try { localStorage.setItem(chaveFicha,id); } catch {}
  }
  const atual = fichas.find(f => f.id === selecionado) ?? fichas[0];
  const ativo = !encerrada && publicado;
  const armazenamento = "vtt:exibicao:" + chave;
  const [preferencias, definirPreferencias] = useState<Exibicao>(() => {
    try { return lerExibicao(localStorage.getItem(armazenamento)); }
    catch { return padrao; }
  });
  const [guia, abrirGuia] = useState<"Mestre" | "Jogador" | null>(null);
  const [menu, abrirMenu] = useState<"camadas" | "grade" | "opcoes" | null>(null);
  const opcoes = menu === "opcoes", camadas = menu === "camadas";
  const [temporario, avisarTemporario] = useState(false);
  const [nevoa, configurarNevoa] = useState(padraoNevoa);
  const [secreto, definirSecreto] = useState(false);

  const [tinta, corPincel] = useState("#ffc760");
  const [largura, larguraPincel] = useState(6);
  const sessao = useRef<Sessao | null>(null);
  const [estado, mostrar] = useState<Estado>({numero: 1, ativa: 0, revisao: -1, dados: null});
  const [salvando, salvar] = useState(false);
  const [local, guardar] = useState<Cena>();
  const aoVivo = estado.numero === estado.ativa && !!estado.ativa;
  const editar = mestre && !encerrada;
  const painel = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const motor = useRef<Motor | null>(null);
  const [cena, atualizar] = useState(inicial);
  const [id, selecionar] = useState<string>();
  const [modo, definir] = useState<Ferramenta>("Selecionar");
  const [forma, escolherForma] = useState<Forma>("Círculo");
  const [consultando, consultar] = useState(false);
  const recursos = useRecursosDoPainel();
  const { estados } = useCondicoesDoPainel();
  const indicadores = useMemo(() => {
    const mapa = new Map<string, Indicador>();
    for (const [id, ficha] of Object.entries(recursos)) {
      const vida = ficha.recursos?.pv ?? lerVida(ficha.recursosYacidia ?? ficha.recursosGenericos);
      mapa.set(id, { vida, condicoes: estados[id]?.ativas.map(c => c.id) ?? [] });
    }
    for (const n of npcs) {
      if (n.vidaMax && n.vida !== undefined) mapa.set(n.id, { vida: {atual: n.vida, maximo: n.vidaMax}, condicoes: [] });
    }
    return mapa;
  }, [recursos, estados, npcs]);
  const [zoom, ampliar] = useState(1);
  const [status, aviso] = useState("Abrindo mesa…");
  const [erro, informar] = useState("");
  const [ocupado, aguardar] = useState(true);
  const [inteira, expandir] = useState(false);
  const gradeVisivel = mostrarGrade(preferencias, cena.grade);
  const tracos = cena.desenhos ?? [];
  const token = cena.tokens.find(t => t.id === id);
  const info = token?.personagem ? indicadores.get(token.personagem) : undefined;
  const destaque = cena.tokens.find(t => t.id === cena.turno);
  const npc = token?.npc && npcs.find(n => n.id === token.npc);
  const ficha = token?.personagem && controles.find(c => c.id === token.personagem);
  const peso = useMemo(() => (bytesImagens(cena) / 1024 ** 2).toLocaleString("pt-BR", {maximumFractionDigits: 2}), [cena]);

  useEffect(() => {
    const m = new Motor(tela.current!, editar, encerrada, (dados, alvo, origem) => {
      if (!encerrada) sessao.current?.gravar(dados, alvo, undefined, origem);
    }, (dados, alvo) => {
      atualizar(dados);
      selecionar(alvo);
    }, ampliar, p => sessao.current?.ping(p));
    motor.current = m;
    const sala = new Sessao(campanha, mestre, m, mostrar, aviso, informar, aguardar, salvar);
    sessao.current = sala;
    sala.iniciar();
    if (editar) void abrirBanco().then(async db => {
      try {
        const antiga = await ler(db, chave);
        if (sessao.current === sala && antiga && (antiga.mapa || antiga.tokens.length)) guardar(antiga);
      } finally { db.close(); }
    }).catch(() => undefined);
    const sincronizar = () => expandir(document.fullscreenElement === painel.current);
    document.addEventListener("fullscreenchange", sincronizar);
    return () => {
      document.removeEventListener("fullscreenchange", sincronizar);
      sala.fechar();
      sessao.current = null;
      motor.current = null;
    };
  }, [chave, campanha, mestre, editar, encerrada]);

  useEffect(() => {
    motor.current?.informar(indicadores);
  }, [indicadores]);

  useEffect(() => {
    const m = motor.current;
    if (!m) return;
    m.configurar(preferencias);
    m.configurarNevoa(nevoa);
    m.secreto = secreto;
    m.larguraPincel = largura;
    m.corPincel = tinta;
  }, [nevoa, secreto, preferencias, largura, tinta, chave, editar, encerrada, mestre, campanha]);

  function configurar(mudanca: Partial<Exibicao>) {
    const novas = {...preferencias, ...mudanca};
    definirPreferencias(novas);
    try {
      localStorage.setItem(armazenamento, JSON.stringify(novas));
      avisarTemporario(false);
    } catch { avisarTemporario(true); }
  }

  async function avancar() {
    const m = motor.current;
    if (!editar || !m || consultando) return;
    consultar(true);
    try {
      const ordem = await sessao.current?.ordem();
      if (!ordem) return informar("Iniciativa indisponível.");
      if (m !== motor.current || m.cena !== cena || m.arrastando) return;
      m.mudar({ turno: proximo(ordenarTokens(cena.tokens, ordem), cena.turno) });
    } catch {
      informar("Não foi possível consultar a iniciativa.");
    } finally { consultar(false); }
  }

  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    if (guia || ocupado || estado.revisao < 0 || e.defaultPrevented || e.nativeEvent.isComposing ||
      e.ctrlKey || e.metaKey || e.altKey || e.repeat ||
      (e.target as HTMLElement).closest("input,select,textarea,[contenteditable],dialog")) return;
    const acao = acaoTecla(e.key, editar);
    if (!acao) return;
    e.preventDefault();
    const m = motor.current;
    if (!m) return;
    if (acao === "cancelar") {
      m.cancelar();
      ferramenta("Selecionar");
      return;
    }
    if (m.arrastando) return;
    switch (acao) {
      case "ajuda": abrirGuia(mestre ? "Mestre" : "Jogador"); break;
      case "grade": configurar({grade: !gradeVisivel}); break;
      case "tela": void telaCheia(); break;
      case "aproximar": m.aproximar(1.25); break;
      case "afastar": m.aproximar(.8); break;
      case "enquadrar": m.ajustar(); break;
      default: ferramenta(acao);
    }
  }

  function ferramenta(f: Ferramenta) {
    abrirMenu(null);
    if (motor.current) {
      motor.current.ferramenta = f;
      if (f === "Área" || f === "Desenhar" || f === "Névoa") {
        motor.current.selecao = undefined;
        selecionar(undefined);
      }
    }
    definir(f);
  }

  async function inserir(registro?: Registro) {
    const m = motor.current;
    if (!registro || !m || !editar || ocupado || cena.tokens.length >= 100) return;
    aguardar(true);
    try {
      const personagem = !!registro.usuarioId;
      const existente = cena.tokens.find(t => (personagem ? t.personagem : t.npc) === registro.id);
      const imagem = existente?.imagem ?? await retrato(registro);
      await m.prepararFicha(imagem);
      if (m !== motor.current) return;
      m.inserirFicha(imagem, {
        nome: registro.nome, dono: registro.usuarioId,
        personagem: personagem ? registro.id : undefined, npc: personagem ? undefined : registro.id,
      });
      ferramenta("Selecionar");
    } catch {
      informar("Não foi possível adicionar este token.");
    } finally { aguardar(false); }
  }

  function limpar() {
    const aviso = aoVivo ? " A cena também sairá da tela dos jogadores." : "";
    if (!confirm(`Limpar a Cena ${estado.numero}? O mapa, os tokens, os desenhos, a névoa e as áreas serão excluídos permanentemente.${aviso} As fichas e as outras cenas serão preservadas.`)) return;
    ferramenta("Selecionar");
    void sessao.current?.limpar();
  }

  function escolher(tipo: string) {
    if (!arquivo.current) return;
    arquivo.current.dataset.tipo = tipo;
    arquivo.current.click();
  }

  async function importar(file: File, mapa: boolean) {
    if (!mapa && cena.tokens.length >= 100) return informar("Limite de 100 tokens por cena.");
    if (mapa && cena.mapa && !confirm("Substituir o mapa atual? Os tokens permanecem nas mesmas posições.")) return;
    aguardar(true);
    informar("");
    try {
      await motor.current?.importar(file, mapa);
      ferramenta("Selecionar");
    } catch (e) {
      informar(e instanceof Error && e.message.startsWith("Use PNG") ? e.message : "Não consegui abrir a imagem. Tente outro arquivo.");
    } finally {
      aguardar(false);
    }
  }

  async function telaCheia() {
    try {
      if (inteira) await document.exitFullscreen();
      else await painel.current?.requestFullscreen();
    } catch {
      informar("Tela cheia indisponível neste navegador.");
    }
  }

  const visuais = <>
      <button className={css.fim} aria-expanded={opcoes} aria-controls="opcoes-mesa" onClick={() => abrirMenu(opcoes ? null : "opcoes")}>Exibição {opcoes ? "▴" : "▾"}</button>
      <button onClick={telaCheia}>{inteira ? "Sair da tela cheia" : "Tela cheia"}</button>
  </>;

  return <div className={css.mesa} ref={painel} onKeyDown={teclado}>
    <MesaTestes nucleo={atual?.nucleos ? nucleo : 1} compacto={aba ?? "fechado"} campanhaId={campanha} sistema={sistema} personagemId={ativo ? atual?.id : undefined}
      temaPersonagemId={atual?.id} dadosLivres={ativo} podeRolarSecreto={mestre}>
    {guia && <Guia papel={guia} fechar={() => abrirGuia(null)}/>}
    <div className={css.cabecalho}>
    {!mestre && <strong className={css.identidade}>{aoVivo ? "● Mesa ao vivo" : "Mesa virtual"}</strong>}
    {mestre && <fieldset className={css.cenas} disabled={ocupado || salvando || consultando}>
      {[1,2,3].map(n => <button key={n} aria-pressed={estado.numero === n}
        onClick={() => { if (n !== estado.numero) sessao.current?.trocar(n); }}>
        Cena {n}{estado.ativa === n && <span className={css.vivo}> ● Ao vivo</span>}
      </button>)}
      {editar && <button className={css.destaque} disabled={estado.revisao <= 0}
        onClick={() => sessao.current?.gravar(undefined, undefined, !aoVivo)}>
        {aoVivo ? "Ocultar dos jogadores" : "Mostrar aos jogadores"}
      </button>}
      {editar && local && estado.revisao === 0 && <button onClick={async () => {
        aguardar(true);
        try {
          await motor.current?.carregar(local, true);
          sessao.current?.gravar(local);
        } catch { informar("Não foi possível importar o mapa local."); }
        finally { aguardar(false); }
      }}>Importar mesa local</button>}
      <span className={css.contexto}>{aoVivo ? "Edição ao vivo" : "Preparação privada"}</span>
    </fieldset>}
    <button className={css.destaque} aria-expanded={!!aba} onClick={()=>abrirAba(aba ? null : mestre ? "Dados" : "Ficha")}>
      {aba ? "Recolher painel" : mestre ? "Dados e histórico" : "Ficha e dados"}
    </button>
    <Compendio sistema={sistema}/>
    <div className={css.guias}>
      <button onClick={() => abrirGuia("Jogador")}>Guia do jogador</button>
      <button onClick={() => abrirGuia("Mestre")}>Guia do mestre</button>
      {!editar && visuais}
    </div>
    </div>
    <input hidden type="file" ref={arquivo} accept="image/jpeg,image/png,image/webp" onChange={e => {
      const file = e.target.files?.[0];
      if (file) void importar(file, e.target.dataset.tipo === "mapa");
      e.target.value = "";
    }}/>
    {editar && <fieldset disabled={ocupado || estado.revisao < 0} className={css.barra}>
      <button className={css.destaque} onClick={() => escolher("mapa")}>{cena.mapa ? "Trocar mapa" : "+ Mapa"}</button>
      <button className={secreto ? css.secreta : undefined} aria-expanded={camadas} onClick={() => abrirMenu(camadas ? null : "camadas")}>
        {secreto ? "Camada do mestre" : "Camadas"} ▾
      </button>
      <button onClick={() => escolher("token")}>{secreto ? "+ Token secreto" : "+ Token"}</button>
      {(controles.length > 0 || npcs.length > 0) && <select aria-label="Adicionar personagem ou NPC" value=""
        disabled={cena.tokens.length >= 100} onChange={e => {
          const id = e.target.value;
          void inserir(controles.find(c => c.id === id) ?? npcs.find(n => n.id === id));
        }}>
        <option value="" disabled>+ Personagem ou NPC</option>
        <optgroup label="Personagens">{controles.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</optgroup>
        <optgroup label="NPCs e inimigos">{npcs.map(n => <option key={n.id} value={n.id}>{n.nome}</option>)}</optgroup>
      </select>}
      {editar && <button aria-expanded={menu === "grade"} onClick={() => abrirMenu(menu === "grade" ? null : "grade")}>Configurar ▾</button>}
      {editar && modo === "Área" && <select aria-label="Formato da área" value={forma} onChange={e => {
        const nova = e.target.value as Forma;
        escolherForma(nova);
        if (motor.current) motor.current.forma = nova;
      }}>
        {["Círculo","Cone","Linha","Quadrado"].map(f => <option key={f}>{f}</option>)}
      </select>}
      {editar && cena.area && <button onClick={() => motor.current?.mudar({area: undefined})}>Remover área</button>}
      {editar && modo === "Área" && !preferencias.areas && <button onClick={() => configurar({areas:true})}>Mostrar áreas ocultas</button>}
      {editar && !!cena.tokens.length && <>
        {destaque && <b className={css.turno} title={destaque.nome}>Turno de {destaque.nome}</b>}
        <button disabled={consultando || salvando} title="Destaque visual na ordem de iniciativa. Não aplica efeitos."
          onClick={avancar}>{consultando ? "Consultando…" : destaque ? "Próximo turno" : "Iniciar iniciativa"}</button>
        {destaque && <button onClick={() => motor.current?.mudar({turno: undefined})}>Fim do destaque</button>}
      </>}
      {visuais}
    </fieldset>}
    {editar && camadas && <fieldset className={css.barra} disabled={ocupado || estado.revisao < 0}>
      <label>Novos tokens e desenhos
        <select value={secreto ? "mestre" : "publica"} onChange={e => definirSecreto(e.target.value === "mestre")}>
          <option value="publica">Camada pública</option>
          <option value="mestre">Só mestre</option>
        </select>
      </label>
      <span>Tracejado indica segredo · {cena.tokens.filter(t => t.secreto).length} tokens secretos</span>
      {(["npc", "todos"] as const).map(grupo => {
        const alvos = cena.tokens.filter(t => grupo === "todos" || npcs.some(n => n.id === t.npc && n.tipo === "Inimigo"));
        if (!alvos.length) return null;
        const nome = grupo === "npc" ? "inimigos" : "todos os tokens";
        const alterar = (ocultar: boolean) => {
          if (!ocultar && !confirm(`Tornar públicos ${nome} desta cena? A névoa permanece.`)) return;
          motor.current?.mudar({tokens: cena.tokens.map(t => alvos.includes(t) ? {...t, secreto: ocultar} : t)});
        };
        return <div className={css.escolhas} key={grupo}>
          {alvos.some(t => !t.secreto) && <button onClick={() => alterar(true)}>Ocultar {nome}</button>}
          {alvos.some(t => t.secreto) && <button onClick={() => alterar(false)}>Revelar {nome}</button>}
        </div>;
      })}
    </fieldset>}
    {editar && modo === "Névoa" && <fieldset className={css.barra} disabled={ocupado || estado.revisao < 0}>
      <button onClick={() => {
        if (!cena.nevoa?.recortes.length || confirm("Cobrir toda a cena e substituir os recortes anteriores?"))
          motor.current?.mudar({nevoa:{coberta:true,recortes:[]}});
      }}>Cobrir tudo</button>
      <button disabled={!cena.nevoa} onClick={() => {
        if (confirm("Remover toda a névoa? Os tokens e desenhos secretos continuam privados."))
          motor.current?.mudar({nevoa:undefined});
      }}>Revelar tudo</button>
      <button aria-pressed={!nevoa.cobrir} onClick={() => configurarNevoa({...nevoa,cobrir:false})}>Revelar</button>
      <button aria-pressed={nevoa.cobrir} onClick={() => configurarNevoa({...nevoa,cobrir:true})}>Esconder</button>
      <select aria-label="Ferramenta de névoa" value={nevoa.retangulo ? "retangulo" : "pincel"}
        onChange={e => configurarNevoa({...nevoa,retangulo:e.target.value === "retangulo"})}>
        <option value="pincel">Pincel</option><option value="retangulo">Retângulo</option>
      </select>
      {!nevoa.retangulo && <label>Raio <input type="range" min={8} max={320} step={4} value={nevoa.raio}
        onChange={e => configurarNevoa({...nevoa,raio:e.target.valueAsNumber})}/>{nevoa.raio} px</label>}
      <label>Opacidade do mestre <input type="range" min={10} max={85} step={5} value={nevoa.opacidade}
        onChange={e => configurarNevoa({...nevoa,opacidade:e.target.valueAsNumber})}/>{nevoa.opacidade}%</label>
      <span>{cena.nevoa?.recortes.length ?? 0}/150 recortes</span>
      {cena.nevoa && cena.nevoa.recortes.length >= 150 && <span>Limite atingido. Use Cobrir tudo ou Revelar tudo para reiniciar.</span>}
    </fieldset>}
    {opcoes && <div id="opcoes-mesa" className={css.preferencias}>
      <div className={css.titulo}>
        <strong>Só na minha tela</strong>
        <span>{temporario ? "Preferências temporárias" : "Neste navegador · todas as cenas desta campanha"}</span>
        <button onClick={() => configurar(padrao)}>Restaurar padrões</button>
      </div>
      <div className={css.escolhas}>
        <label><input type="checkbox" checked={gradeVisivel} onChange={e => configurar({grade: e.target.checked})}/> Mostrar grade</label>
        <label>Opacidade <input disabled={!gradeVisivel} type="range" min={5} max={100} value={preferencias.opacidade}
          onChange={e => configurar({opacidade: e.target.valueAsNumber})}/> {preferencias.opacidade}%</label>
        {preferencias.grade !== null && <button onClick={() => configurar({grade: null})}>Seguir a cena</button>}
      </div>
      <div className={css.escolhas}>
        {([["turno","Destaque do turno"], ["areas","Áreas de habilidade"], ["desenhos","Desenhos"], ["pings","Pings"],
          ["vida","Barras de vida"], ["condicoes","Ícones de condições"]] as const).map(([campo, nome]) =>
            (mestre || (campo !== "vida" && campo !== "condicoes")) &&
            <label key={campo}><input type="checkbox" checked={preferencias[campo]}
              onChange={e => configurar({[campo]: e.target.checked})}/> {nome}</label>)}
      </div>
    </div>}
    {editar && modo === "Desenhar" && <fieldset className={css.barra} disabled={ocupado}>
      <label className={secreto ? css.secreta : undefined}><input type="checkbox" checked={secreto}
        onChange={e => definirSecreto(e.target.checked)}/> Só mestre · novos desenhos e tokens</label>
      <label>Cor <input type="color" value={tinta} onChange={e => corPincel(e.target.value)}/></label>
      <label>Traço <select value={largura} onChange={e => larguraPincel(Number(e.target.value))}>
        <option value="3">Fino</option><option value="6">Médio</option><option value="12">Grosso</option>
      </select></label>
      {!!tracos.length && <button onClick={() => motor.current?.mudar({
        desenhos:tracos.map((t,i) => i === tracos.length-1 ? {...t,secreto:!t.secreto} : t)
      })}>{tracos.at(-1)?.secreto ? "Revelar último traço" : "Ocultar último traço"}</button>}
      <button disabled={!tracos.length} onClick={() => motor.current?.mudar({desenhos: tracos.slice(0,-1)})}>Desfazer traço</button>
      <button className={css.excluir} disabled={!tracos.length} onClick={() => {
        if (confirm("Apagar todos os desenhos desta cena para todos?")) motor.current?.mudar({desenhos: []});
      }}>Apagar desenhos</button>
      <span>{tracos.length}/40 traços{tracos.length >= 40 && " · Apague um traço para continuar"}</span>
      {!preferencias.desenhos && <button onClick={() => configurar({desenhos:true})}>Mostrar desenhos ocultos</button>}
    </fieldset>}
    {mestre && menu === "grade" && <fieldset className={css.barra} disabled={ocupado || !editar || estado.revisao < 0} key={estado.numero + ":" + (estado.revisao < 0)}>
      <label><input type="checkbox" checked={cena.grade} onChange={e => motor.current?.mudar({ grade: e.target.checked })}/> Grade padrão da cena</label>
      <input aria-label="Cor da grade" type="color" value={cena.cor} onChange={e => motor.current?.mudar({ cor: e.target.value })}/>
      <label>Quadrado <input type="number" key={String(ocupado)} defaultValue={cena.passo} min={8} max={512}
        onBlur={e => {
          const passo = e.target.validity.valid && e.target.value ? e.target.valueAsNumber : cena.passo;
          e.target.value = String(passo);
          motor.current?.mudar({ passo });
        }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}/> px</label>
      <label>Escala <input type="number" key={String(ocupado)} min={0.01} max={10000} step="any" defaultValue={cena.metros}
        onBlur={e => {
          const metros = e.target.validity.valid && e.target.value ? e.target.valueAsNumber : cena.metros;
          e.target.value = String(metros);
          motor.current?.mudar({ metros });
        }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}/> m</label>
      <label><input type="checkbox" disabled={!cena.grade} checked={cena.aderir} onChange={e => motor.current?.mudar({ aderir: e.target.checked })}/> Encaixar</label>
    </fieldset>}
    <div className={css.jogo}>
    <div className={css.area}>
      <fieldset className={css.ferramentas} aria-label="Ferramentas da mesa" disabled={ocupado || estado.revisao < 0}>
        {nomes.filter(f => editar || !ferramentas[f].mestre).map(f => {
          const {tecla, caminho} = ferramentas[f];
          return <button key={f} aria-label={f} aria-keyshortcuts={tecla} aria-pressed={modo === f} title={dicas[f]}
            onClick={() => ferramenta(f)}>
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={caminho}/>
            </svg>
            <span>{f} <kbd>{tecla}</kbd></span>
          </button>;
        })}
      </fieldset>
      <canvas ref={tela} tabIndex={0} aria-label="Mapa da campanha" style={{ cursor: modo === "Mover" ? "grab" : modo === "Selecionar" ? "default" : "crosshair", pointerEvents: ocupado || estado.revisao < 0 ? "none" : "auto" }}
        onPointerDown={e => { e.currentTarget.focus({preventScroll:true}); motor.current?.iniciarGesto(e.nativeEvent); }}
        onPointerMove={e => motor.current?.mover(e.nativeEvent)}
        onPointerUp={e => motor.current?.terminar(e.nativeEvent)}
        onLostPointerCapture={e => motor.current?.terminar(e.nativeEvent, true)}
        onPointerCancel={e => motor.current?.terminar(e.nativeEvent, true)}/>
      {(ocupado || (!mestre && !estado.ativa) || (mestre && !cena.mapa && !cena.tokens.length && !cena.area && !tracos.length && !cena.nevoa && modo === "Selecionar")) &&
        <div className={css.vazio}>{ocupado ? "Preparando mesa…" : !mestre ? "Aguardando o mestre mostrar uma cena…" : <><strong>Monte sua mesa</strong>Adicione um mapa ou comece com um token.<br/>PNG, JPEG ou WebP · até 20 MB</>}</div>}
      <fieldset className={css.zoom} disabled={ocupado}>
        <button aria-label="Afastar" onClick={() => motor.current?.aproximar(.8)}>−</button>
        {Math.round(zoom * 100)}%
        <button aria-label="Aproximar" onClick={() => motor.current?.aproximar(1.25)}>+</button>
        <button onClick={() => motor.current?.ajustar()}>Enquadrar</button>
      </fieldset>
    </div>
    <Lateral sistema={sistema} nucleo={nucleo} mudarNucleo={mudarNucleo} aba={aba} abrir={abrirAba} fichas={fichas} atual={atual} trocar={trocar} campanha={campanha} mestre={mestre} ativo={ativo}/>
    </div>
    <fieldset className={css.barra} disabled={ocupado}>
      <strong className={css.modo}>{modo} <kbd>{ferramentas[modo].tecla}</kbd></strong>
      {token && editar ? <>
        <label>Controle
          <select value={token.dono ?? ""} onChange={e => motor.current?.editar({ ...token, dono: e.target.value || undefined })}>
            <option value="">Só mestre</option>
            {controles.map((c,i) => <option key={i} value={c.usuarioId}>Jogador de {c.nome}</option>)}
          </select>
        </label>
        <b title={token.nome}>{token.nome}</b>
        <button className={token.secreto ? css.secreta : undefined} onClick={() => motor.current?.mudar({
          tokens: cena.tokens.map(t => t.id === token.id ? {...t,secreto: !t.secreto} : t)
        })}>{token.secreto ? "Tornar público" : "Ocultar dos jogadores"}</button>
        {coberto(cena.nevoa, token.x, token.y) && <span>Encoberto pela névoa</span>}
        {token.id !== cena.turno && <button onClick={() => motor.current?.mudar({turno: token.id})}>Destacar turno</button>}
        {info?.vida && <span>Vida {info.vida.atual}/{info.vida.maximo}</span>}
        {info?.condicoes.map(id => <span key={id} title={regraCondicao(id)?.efeito}>{regraCondicao(id)?.nome}</span>)}
        {ficha && <a className={css.ficha} href={`/dashboard/campanhas/${campanha}/personagens/${ficha.id}`} target="_blank" rel="noopener noreferrer">Abrir ficha ↗</a>}
        {npc && <span>Vida {npc.vida}/{npc.vidaMax} · Defesa {npc.defesa}</span>}
        <label>Tamanho
          <select value={token.casas} onChange={e => motor.current?.editar({ ...token, casas: Number(e.target.value) })}>
            {[.5, 1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n}×</option>)}
          </select>
        </label>
        <button onClick={() => motor.current?.editar({ ...token, giro: (token.giro + 315) % 360 })}>↶ 45°</button>
        <button onClick={() => motor.current?.editar({ ...token, giro: (token.giro + 45) % 360 })}>↷ 45°</button>
        <button disabled={cena.tokens.length >= 100} onClick={() => motor.current?.editar(token, "duplicar")}>Duplicar</button>
        <button className={css.excluir} onClick={() => motor.current?.editar(token, "excluir")}>Excluir</button>
      </> : <span>{modo === "Ping" && aoVivo ? "Clique para destacar um ponto para a mesa." : dicas[modo]}</span>}
      {erro && <button onClick={() => { informar(""); void sessao.current?.ler(); }}>{erro} · Atualizar</button>}
      <span role="status" className={css.estado}>{status}</span>
    </fieldset>
    {editar && <div className={css.rodape}>
      <button className={css.excluir} disabled={ocupado || salvando || estado.revisao <= 0 || (!cena.mapa && !cena.tokens.length && !cena.area && !tracos.length && !cena.nevoa)}
        onClick={limpar}>Limpar cena</button>
      <span>Cena {estado.numero} · {cena.tokens.length}/100 tokens · Imagens e mapa · {peso} MB</span>
    </div>}
    </MesaTestes>
  </div>;
}
