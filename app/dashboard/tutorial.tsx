"use client";

import { useEffect, useRef, useState } from "react";
import { ferramentas, nomes } from "./campanhas/[id]/mesa/atalhos";
import css from "./tutorial.module.css";

type Papel = "Jogador" | "Mestre";
const passos = [
  ["Sua primeira sessão", "Em Minhas Campanhas, entre com o código do mestre ou crie sua própria campanha. Abra a campanha e selecione Mesa virtual."],
  ["Coloque o token em jogo", "Na mesa, use Selecionar (V) e arraste um token sob seu controle. Aqui, toque em uma casa ou arraste a peça. A simulação não altera sua campanha."],
  ["Meça uma distância", "Na mesa, arraste com a Régua (R). Aqui, escolha um destino para ver a distância em linha reta. Cada casa vale 1,5 m."],
  ["Ajuste sua visão", "Em Exibição, você pode esconder a grade sem mudar a tela dos outros. Experimente aqui. Na mesa, use também G para alternar a grade."],
  ["Pronto pra jogar", "Abra os guias de jogador e mestre na barra da mesa quando quiser. Clique no mapa e pressione ? para consultar as ferramentas e os atalhos."],
];
const jogador = [
  ["Ficha e dados", "Escolha o personagem no painel lateral. Clique em um teste para rolar ou abra Dados para montar uma rolagem livre. Histórico mostra os resultados ao vivo. Use Atualizar após editar a ficha completa."],
  ["Navegação", "Arraste o fundo ou use Mover. A roda do mouse aproxima o ponto sob o cursor. Em telas de toque, use + e −. Enquadrar recupera a visão geral."],
  ["Tokens e turno", "Selecione e arraste um token autorizado. Solte para sincronizar. O aro azul indica o turno. Se não conseguir mover, confirme o controle com o mestre."],
  ["Régua e ping", "Arraste a régua para medir em linha reta. Clique com Ping para chamar atenção na cena ao vivo. O ponto some sozinho."],
  ["Exibição", "Grade, opacidade, desenhos, áreas, pings e destaque de turno são preferências pessoais deste navegador. Seguir a cena recupera a grade definida pelo mestre."],
  ["Cenas e névoa", "Só a cena publicada aparece. Se a tela estiver preta, o mestre pode estar preparando a cena ou usando névoa. Tokens não entram em regiões cobertas."],
];
const mestre = [
  ["Dados e histórico", "No painel lateral, escolha os dados e clique em Rolar. Marque Rolagem secreta para esconder o resultado dos jogadores. Acompanhe os testes na aba Histórico."],
  ["Preparação e publicação", "Escolha uma das três cenas, adicione o mapa e os tokens. Mostrar aos jogadores troca a cena pública. Alterações na cena ao vivo aparecem para a mesa. Limpar cena apaga o conteúdo da cena escolhida."],
  ["Grade e escala", "Em Configurar, alinhe o tamanho do quadrado em pixels, defina os metros por casa e escolha o encaixe. Em Exibição, ajuste só a sua tela."],
  ["Controle e combate", "Adicione uma ficha ou NPC, ou carregue uma imagem. Selecione o token para ajustar controle, tamanho e giro. Iniciar iniciativa segue a ordem de Combate. O destaque não aplica efeitos de turno."],
  ["Camadas e névoa", "Em Camadas, escolha Só mestre antes de inserir segredos. Em Névoa, cubra tudo e revele com pincel ou retângulo. O centro do token determina sua visibilidade. Revelar tudo preserva os segredos."],
  ["Áreas e desenhos", "Arraste com Área para medir círculo, cone, linha ou quadrado. Desenhar cria traços públicos ou privados conforme a camada. O tracejado marca segredos. Remova áreas e desenhos pelos controles da ferramenta."],
];
export function Guia({papel, fechar}: {papel: Papel; fechar: () => void}) {
  const [treino, praticar] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (treino) return;
    const dialogo = ref.current!;
    dialogo.showModal();
    return () => dialogo.close();
  }, [treino]);
  if (treino) return <Treino fechar={() => praticar(false)} />;
  return <dialog ref={ref} className={css.dialogo} aria-label={"Guia do " + papel} onCancel={fechar}>
    <header><small>MESA VIRTUAL</small><button onClick={fechar} aria-label="Fechar guia">✕</button></header>
    <h2>Guia do {papel.toLowerCase()}</h2>
    {(papel === "Mestre" ? mestre : jogador).map(([titulo,texto]) => <section key={titulo}><h3>{titulo}</h3><p>{texto}</p></section>)}
    <h3>Atalhos com o mapa em foco</h3>
    <div className={css.teclas}>
      {nomes.filter(n => papel === "Mestre" || !ferramentas[n].mestre).map(n => <span key={n}><kbd>{ferramentas[n].tecla}</kbd> {n}</span>)}
      {["G Grade","F Tela cheia","± Zoom","0 Enquadrar","? Ajuda","Esc Selecionar"].map(s => <span key={s}><kbd>{s.split(" ")[0]}</kbd>{s.slice(s.indexOf(" "))}</span>)}
    </div>
    <footer><button onClick={() => praticar(true)}>Praticar no mapa</button><button className={css.ouro} onClick={fechar}>Voltar ao mapa</button></footer>
  </dialog>;
}

function Treino({fechar}: {fechar: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [passo, mudar] = useState(0);
  const [casa, mover] = useState(8);
  const [alvo, medir] = useState<number>();
  const [grade, mostrar] = useState(true);
  useEffect(() => {
    const dialogo = ref.current!;
    dialogo.showModal();
    return () => dialogo.close();
  }, []);

  const distancia = alvo === undefined ? null : Math.hypot(alvo%7-casa%7,Math.floor(alvo/7)-Math.floor(casa/7))*1.5;
  return <dialog className={css.dialogo} ref={ref} aria-label="Treino do mapa" onCancel={fechar}>
    <header><small>VTTETAS · {passo + 1} / {passos.length}</small><button onClick={fechar}>Voltar ao guia</button></header>
    <progress aria-label="Progresso do tutorial" value={passo+1} max={passos.length}/>
    <section aria-live="polite"><h2>{passos[passo][0]}</h2><p>{passos[passo][1]}</p></section>
    {passo > 0 && passo < 4 && <>
      <div className={css.treino} data-grade={grade || passo !== 3}>
        {Array.from({length:21},(_,i) => <button key={i} aria-label={casa === i ? "Seu token" : "Casa " + (i+1)}
          draggable={passo === 1 && casa === i} onDragStart={e => e.dataTransfer.setData("text/plain","token")}
          onDragOver={e => e.preventDefault()} onDrop={e => {e.preventDefault(); if (passo === 1) mover(i);}}
          onClick={() => passo === 1 ? mover(i) : passo === 2 ? medir(i) : mostrar(!grade)}>
          {casa === i ? <b>✦</b> : alvo === i && passo === 2 ? "◎" : ""}
        </button>)}
      </div>
      {passo === 2 && <p role="status">{distancia === null ? "Escolha uma casa" : distancia.toLocaleString("pt-BR",{maximumFractionDigits:2}) + " m"}</p>}
      {passo === 3 && <button onClick={() => mostrar(!grade)}>{grade ? "Ocultar grade" : "Mostrar grade"}</button>}
    </>}
    <footer>
      {passo > 0 && <button onClick={() => mudar(passo-1)}>Voltar</button>}
      <button className={css.ouro} onClick={() => passo === passos.length-1 ? fechar() : mudar(passo+1)}>
        {passo === passos.length-1 ? "Concluir" : "Continuar →"}
      </button>
    </footer>
  </dialog>;
}
