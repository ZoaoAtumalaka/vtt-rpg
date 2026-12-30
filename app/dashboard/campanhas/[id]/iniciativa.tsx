"use client";

import { createBrowserClient } from "@supabase/ssr";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent as EventoPonteiro } from "react";
import { alterarIniciativa, lerIniciativa, type MudancaIniciativa } from "./iniciativa-actions";
import { lerValor, moverItem, ordenarPorValor, type ItemIniciativa } from "./iniciativa-ordem";
import styles from "./iniciativa.module.css";

type Npc = { id: string; nome: string; tipo: string };
type Arrasto = { chave: string; de: number; para: number; dy: number; vaga: number; soltando: boolean };

export default function Iniciativa({ campanhaId, inicial, npcs, editavel }: {
  campanhaId: string; inicial: ItemIniciativa[]; npcs: Npc[]; editavel: boolean;
}) {
  const [itens, definirItens] = useState(inicial);
  const [arrasto, definirArrasto] = useState<Arrasto | null>(null);
  const [erro, definirErro] = useState("");
  const [salvando, definirSalvando] = useState(false);
  const lista = useRef<HTMLOListElement>(null);
  const fila = useRef(Promise.resolve());
  const pendentes = useRef(0);
  const arrastando = useRef(false);
  const versao = useRef(0);
  const encerrarArrasto = useRef<() => void>(() => undefined);

  // Uma resposta antiga nunca sobrescreve o que o mestre acabou de fazer.
  const atualizar = useCallback(async () => {
    if (pendentes.current || arrastando.current) return;
    const pedido = ++versao.current;
    try {
      const resposta = await lerIniciativa(campanhaId);
      if (pedido === versao.current && !pendentes.current && !arrastando.current && "itens" in resposta) definirItens(resposta.itens);
    } catch {
      // O próximo aviso ou o retorno à aba tenta de novo.
    }
  }, [campanhaId]);

  useEffect(() => {
    const cliente = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    let ativo = true, ligado = false;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const agendar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => { if (ativo && !document.hidden) void atualizar(); }, 120);
    };
    const canal = cliente.channel(`vtt-iniciativa:${campanhaId.toLowerCase()}`, { config: { private: true } })
      .on("broadcast", { event: "iniciativa" }, agendar);
    void cliente.realtime.setAuth().then(() => {
      if (ativo) canal.subscribe(estado => { ligado = estado === "SUBSCRIBED"; if (ligado) agendar(); });
    }).catch(() => undefined);
    // Reserva: se o tempo real não conectar, consulta de tempos em tempos.
    const reserva = setInterval(() => { if (!ligado) agendar(); }, 10000);
    document.addEventListener("visibilitychange", agendar);
    window.addEventListener("online", agendar);
    agendar();
    return () => {
      ativo = false;
      clearTimeout(espera);
      clearInterval(reserva);
      document.removeEventListener("visibilitychange", agendar);
      window.removeEventListener("online", agendar);
      encerrarArrasto.current();
      void cliente.removeChannel(canal);
    };
  }, [campanhaId, atualizar]);

  // As gravações seguem em fila, na ordem em que o mestre fez.
  function salvar(mudanca: MudancaIniciativa) {
    pendentes.current++;
    versao.current++;
    definirSalvando(true);
    definirErro("");
    fila.current = fila.current.then(async () => {
      let falha = "Não foi possível salvar. Confira a conexão.";
      try {
        const resposta = await alterarIniciativa(campanhaId, mudanca);
        if ("itens" in resposta) {
          falha = "";
          if (pendentes.current === 1 && !arrastando.current) definirItens(resposta.itens);
        } else falha = resposta.erro;
      } catch {}
      pendentes.current--;
      if (!pendentes.current) definirSalvando(false);
      if (falha) { definirErro(falha); void atualizar(); }
    });
  }

  function reordenar(nova: ItemIniciativa[]) {
    definirItens(nova);
    salvar({ tipo: "ordem", chaves: nova.map(item => item.chave) });
  }

  function definirValor(chave: string, texto: string) {
    const valor = lerValor(texto);
    if (valor === undefined) { definirErro("Use um número inteiro entre -9999 e 9999."); return; }
    if (itens.find(item => item.chave === chave)?.valor === valor) return;
    definirItens(atuais => atuais.map(item => item.chave === chave ? { ...item, valor } : item));
    salvar({ tipo: "valor", chave, valor });
  }

  function segurar(evento: EventoPonteiro<HTMLLIElement>, de: number) {
    const alvo = evento.target as HTMLElement;
    if (!editavel || arrastando.current || evento.button !== 0 || alvo.closest("input, button")) return;
    // No toque, só a alça arrasta, para a página continuar rolando normalmente.
    if (evento.pointerType !== "mouse" && !alvo.closest("[data-alca]")) return;
    evento.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();

    const cartoes = [...lista.current!.children] as HTMLElement[];
    const medidas = cartoes.map(c => ({ topo: c.offsetTop, altura: c.offsetHeight }));
    const vaga = medidas[de].altura + (parseFloat(getComputedStyle(lista.current!).rowGap) || 0);
    const chave = itens[de].chave, ponteiro = evento.pointerId;
    const inicio = evento.clientY + window.scrollY;
    let y = evento.clientY, para = de, quadro = 0;
    arrastando.current = true;
    versao.current++;
    definirArrasto({ chave, de, para, vaga, dy: 0, soltando: false });

    const posicionar = () => {
      const dy = y + window.scrollY - inicio;
      const centro = medidas[de].topo + medidas[de].altura / 2 + dy;
      para = medidas.filter((m, i) => i !== de && m.topo + m.altura / 2 < centro).length;
      definirArrasto({ chave, de, para, vaga, dy, soltando: false });
    };
    // Rola a página quando o card chega perto da borda da tela.
    const rolar = () => {
      const passo = y < 70 ? -9 : y > window.innerHeight - 70 ? 9 : 0;
      quadro = 0;
      const antes = window.scrollY;
      if (passo) window.scrollBy(0, passo);
      posicionar();
      if (antes !== window.scrollY) quadro = requestAnimationFrame(rolar);
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== ponteiro) return;
      y = e.clientY;
      if (!quadro) quadro = requestAnimationFrame(rolar);
    };
    const limpar = () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", cancelar);
    };
    const cancelar = () => { limpar(); arrastando.current = false; definirArrasto(null); };
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== ponteiro) return;
      limpar();
      y = e.clientY;
      posicionar();
      // Desliza até a vaga e só então troca a ordem de verdade.
      const destino = medidas[para], origem = medidas[de];
      const dy = para > de ? destino.topo + destino.altura - origem.altura - origem.topo : destino.topo - origem.topo;
      definirArrasto({ chave, de, para, vaga, dy, soltando: true });
      const fim = setTimeout(() => {
        arrastando.current = false;
        definirArrasto(null);
        if (para !== de) reordenar(moverItem(itens, de, para));
        else void atualizar();
      }, 180);
      encerrarArrasto.current = () => clearTimeout(fim);
    };
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", cancelar);
    encerrarArrasto.current = limpar;
    quadro = requestAnimationFrame(rolar);
  }

  function deslocamento(indice: number) {
    if (!arrasto) return 0;
    if (indice === arrasto.de) return arrasto.dy;
    const { vaga } = arrasto;
    if (indice > arrasto.de && indice <= arrasto.para) return -vaga;
    if (indice < arrasto.de && indice >= arrasto.para) return vaga;
    return 0;
  }

  return <section className={styles.iniciativa} aria-label="Iniciativa">
    <div className={styles.topo}>
      <p role="status">{salvando ? "Salvando…" : editavel ? "Segure um card e arraste para mudar a ordem." : "A ordem é definida pelo mestre."}</p>
      {editavel && <div>
        <button type="button" className="vtt-campanha-acao" disabled={!!arrasto} onClick={() => reordenar(ordenarPorValor(itens))}>Ordenar por valor</button>
        <Adicionar npcs={npcs} salvar={salvar} />
      </div>}
    </div>
    {erro && <p role="alert" className={styles.erro}>{erro}</p>}
    {!itens.length && <p>Nenhum card na iniciativa ainda.</p>}
    <ol ref={lista} className={styles.lista} data-arrastando={!!arrasto}>
      {itens.map((item, indice) => <li key={item.chave} className={styles.cartao}
        data-segurado={arrasto?.chave === item.chave} data-soltando={arrasto?.soltando}
        data-editavel={editavel} data-tipo={item.tipo ?? undefined}
        style={arrasto ? { transform: `translateY(${deslocamento(indice)}px)${arrasto.chave === item.chave && !arrasto.soltando ? " scale(1.02)" : ""}` } : undefined}
        onPointerDown={evento => segurar(evento, indice)}>
        {editavel && <span className={styles.alca} data-alca aria-hidden="true">⠿</span>}
        <span className={styles.foto}>
          {item.foto ? <Image src={item.foto} alt="" fill unoptimized draggable={false} /> : <span aria-hidden="true">{Array.from(item.nome.trim())[0] || "?"}</span>}
        </span>
        <span className={styles.nome}><strong>{item.nome}</strong>{item.tipo && <small>{item.tipo}</small>}</span>
        {editavel && <span className={styles.acoes}>
          <button type="button" aria-label={`Subir ${item.nome}`} disabled={!indice || !!arrasto} onClick={() => reordenar(moverItem(itens, indice, indice - 1))}>↑</button>
          <button type="button" aria-label={`Descer ${item.nome}`} disabled={indice === itens.length - 1 || !!arrasto} onClick={() => reordenar(moverItem(itens, indice, indice + 1))}>↓</button>
          {!item.personagem && <button type="button" aria-label={`Remover ${item.nome}`} disabled={!!arrasto} onClick={() => {
            definirItens(itens.filter(outro => outro.chave !== item.chave));
            salvar({ tipo: "remover", chave: item.chave });
          }}>✕</button>}
        </span>}
        {editavel
          ? <input key={item.valor ?? "vazio"} className={styles.valor} inputMode="numeric" maxLength={5} placeholder="—"
              aria-label={`Iniciativa de ${item.nome}`} defaultValue={item.valor ?? ""}
              onBlur={e => definirValor(item.chave, e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          : <output className={styles.valor} aria-label={`Iniciativa de ${item.nome}`}>{item.valor ?? "—"}</output>}
      </li>)}
    </ol>
  </section>;
}

function Adicionar({ npcs, salvar }: { npcs: Npc[]; salvar: (mudanca: MudancaIniciativa) => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [passo, definirPasso] = useState<"escolha" | "criado" | "vazio">("escolha");
  const fechar = () => janela.current?.close();
  return <>
    <button type="button" className="vtt-campanha-primario" onClick={() => { definirPasso("escolha"); janela.current?.showModal(); }}>+ Adicionar NPC/Inimigo</button>
    <dialog ref={janela} className={styles.janela} aria-label="Adicionar à iniciativa">
      <header><h3>Adicionar à iniciativa</h3><button type="button" onClick={fechar} aria-label="Fechar">✕</button></header>
      {passo === "escolha" ? <div className={styles.opcoes}>
        <button type="button" onClick={() => definirPasso("criado")}><strong>NPC/Inimigo já criado</strong><small>Escolher da aba NPCs e aliados</small></button>
        <button type="button" onClick={() => definirPasso("vazio")}><strong>Card vazio</strong><small>Só o nome e a iniciativa</small></button>
      </div> : passo === "criado" ? <>
        {npcs.length ? <ul className={styles.npcs}>{npcs.map(npc => <li key={npc.id}>
          <button type="button" onClick={() => { salvar({ tipo: "npc", npcId: npc.id }); fechar(); }}><span>{npc.nome}</span><small>{npc.tipo}</small></button>
        </li>)}</ul> : <p>Nenhum NPC ou inimigo cadastrado ainda.</p>}
      </> : <form className="vtt-identidade-form" onSubmit={evento => {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget);
        const nome = String(dados.get("nome") ?? "").trim(), valor = lerValor(dados.get("valor"));
        if (!nome || valor === undefined) return;
        salvar({ tipo: "avulso", nome, valor });
        evento.currentTarget.reset();
        fechar();
      }}>
        <label>Nome<input name="nome" required maxLength={100} pattern=".*\S.*" autoFocus /></label>
        <label>Iniciativa (opcional)<input name="valor" type="number" min={-9999} max={9999} /></label>
        <button className="vtt-campanha-primario">Criar card</button>
      </form>}
      {passo !== "escolha" && <button type="button" className="vtt-campanha-acao" onClick={() => definirPasso("escolha")}>← Voltar</button>}
    </dialog>
  </>;
}
