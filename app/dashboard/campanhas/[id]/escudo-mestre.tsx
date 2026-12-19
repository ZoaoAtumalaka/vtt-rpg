import { condicoesJujutsu } from "./condicoes-jujutsu";
import type { ReactNode } from "react";

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <details>
      <summary>{titulo}</summary>
      <div className="vtt-escudo-regras">{children}</div>
    </details>
  );
}

function Tabela({ colunas, linhas }: { colunas: string[]; linhas: string[][] }) {
  return (
    <table>
      <thead><tr>{colunas.map(coluna => <th key={coluna} scope="col">{coluna}</th>)}</tr></thead>
      <tbody>
        {linhas.map(([nome, ...valores]) => (
          <tr key={nome}><th scope="row">{nome}</th>{valores.map((valor, indice) => <td key={colunas[indice + 1]}>{valor}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export default function EscudoMestre({ sistema }: { sistema?: string }) {
  if (sistema === "Yacidia") return (
    <section className="vtt-painel-mestre-cartao vtt-escudo-mestre" aria-labelledby="escudo-mestre-titulo">
      <h2 id="escudo-mestre-titulo">Escudo do Mestre</h2>
      <p className="vtt-painel-mestre-legenda">Yacidia RPG</p>
      <Secao titulo="Testes e dificuldade">
        <p><strong>1d20 + modificador de atributo + dado de maestria.</strong> Os dados de maestria vão de d4 a d12. Em vantagem ou desvantagem, role o teste inteiro duas vezes e use o maior ou o menor total.</p>
        <Tabela colunas={["Teste", "DT sugerida"]} linhas={[
          ["Geral", "10–15"], ["Sobrevivência", "12–18"], ["Exploração ou investigação", "16–22"], ["Charme", "14–22"],
        ]} />
        <p>Risco direto aumenta a DT em 5. Vinte natural é crítico e um natural é desastre.</p>
      </Secao>
      <Secao titulo="Combate e reações">
        <ul>
          <li><strong>Iniciativa.</strong> Usa o modificador de Agilidade.</li>
          <li><strong>Ataque.</strong> Usa Poder no corpo a corpo. Armas de longa distância e de fogo usam Agilidade com Mira.</li>
          <li><strong>Reagir.</strong> Contra-ataque usa Poder, bloqueio usa Resiliência e esquiva usa Agilidade.</li>
          <li><strong>Escudo.</strong> Absorve dano antes da Vida.</li>
        </ul>
      </Secao>
      <Secao titulo="Magia e progressão">
        <p>Conjuração usa Mente ou Poder. Defina os custos de Brasa de cada habilidade com o jogador.</p>
        <p>Um fator de motivação pode ser gasto antes de um teste para adicionar 1d8. O mestre determina quando aplicar os fatores de desespero.</p>
        <p>A progressão depende dos feitos do Legado e das metas da Função. A passagem ao nível 2 pede três feitos. Cada nível seguinte pede mais dois.</p>
      </Secao>
    </section>
  );
  return (
    <section className="vtt-painel-mestre-cartao vtt-escudo-mestre" aria-labelledby="escudo-mestre-titulo">
      <h2 id="escudo-mestre-titulo">Escudo do Mestre</h2>
      <p className="vtt-painel-mestre-legenda">KEGARE v0.2 beta</p>

      <Secao titulo="Testes e investigação">
        <h3>Testes</h3>
        <p><strong>1d20 + atributo + perícia ≥ DT.</strong> Padrão 12 · Difícil 16 · Severo 20 · Impossível 25.</p>
        <ul>
          <li><strong>Quando rolar.</strong> Quando houver chance de falhar e a falha tiver consequências.</li>
          <li><strong>Testes opostos.</strong> O maior total vence. Em empate, compare o treinamento da perícia ou o valor do atributo.</li>
          <li><strong>Vantagem e desvantagem.</strong> Role 2d20 e use o maior ou o menor, respectivamente. Fontes iguais contam uma vez. Uma anula a outra.</li>
          <li><strong>20 natural.</strong> Sucesso automático. <strong>1 natural.</strong> Falha automática com penalidade adicional definida pelo mestre.</li>
          <li><strong>Ajudar.</strong> Some 1d6 + atributo pertinente ao próximo teste do aliado. Some dados de itens e habilidades até o limite de 4 dados por teste.</li>
          <li>Arredonde para baixo. +1 dado transforma 1d8 em 2d8. Subir um degrau muda o tipo de dado, como passar de d8 para d10.</li>
        </ul>
        <h3>Atributos e perícias</h3>
        <Tabela colunas={["Atributo", "Perícias"]} linhas={[
          ["Vigor", "Atletismo, Fortitude, Luta"],
          ["Agilidade", "Acrobacia, Furtividade, Pontaria, Reflexos, Roubo"],
          ["Intelecto", "Máquinas, Medicina, Ocultismo, Percepção, Saber, Sobrevivência"],
          ["Emoção", "Performance, Diplomacia, Enganação, Vontade, Intimidação, Intuição"],
        ]} />
        <p>Sem treino +0 · Treinado +2 · Especialista +4 · Mestre +6 · Lendário +8.</p>
        <h3>Cena de investigação</h3>
        <ol>
          <li>Apresente os pontos de interesse. Cada personagem tem até 1 ação por rodada.</li>
          <li>O personagem pode interagir livremente com um ponto ou analisá-lo. Para analisar, justifique uma perícia treinada e alcance a DT definida pelo mestre.</li>
          <li>Repita até o grupo decidir parar ou a busca ser interrompida. Uma pista essencial pode aparecer na falha com um custo, como perder tempo ou atrair atenção.</li>
        </ol>
        <h3>Relógios de progresso e perigo</h3>
        <p>4 fatias para 1 ou 2 cenas · 6 para uma sessão · 8 para várias sessões.</p>
        <ul>
          <li><strong>Progresso.</strong> Sucesso relevante +1, crítico +2. Uma boa ideia pode render fatia extra, mesmo sem rolar.</li>
          <li><strong>Perigo.</strong> Falha relevante +1, desastre +2. Tempo perdido também pode avançar o relógio.</li>
          <li>Defina o que acontece quando cada relógio fechar. Mostre o de Perigo à mesa. Os dois podem correr em paralelo.</li>
        </ul>
        <h3>Aliados</h3>
        <p>Oferecem Apoio e Habilidade pelo feiticeiro, sem PV, PEA ou turno próprio. Na primeira exposição direta à Complicação na cena, role 1d6. Em 1–2, perde Apoio e Habilidade até o fim da cena. Em 3–6, segue disponível.</p>
      </Secao>

      <Secao titulo="Combate e ações">
        <h3>Iniciativa e turno</h3>
        <p><strong>1d20 + Agilidade + Reflexos.</strong> O maior total age primeiro. Empates seguem a regra de testes opostos.</p>
        <p><strong>3 ações por turno e 1 reação por rodada.</strong> Talentos e habilidades marcados como Reação gastam esse limite quando respondem a um gatilho fora do turno. A reação volta no início do seu turno.</p>
        <Tabela colunas={["Ação", "Custo", "Resolução"]} linhas={[
          ["Atacar", "1", "Teste de Luta ou Pontaria."],
          ["Movimentar", "1", "Até seu Movimento, 9 m de base."],
          ["Esconder", "1", "Teste de Furtividade."],
          ["Preparar", "1", "+1d6 ao seu próximo teste."],
          ["Manobra", "1", "Derrubar, agarrar ou empurrar com teste oposto de Vigor."],
          ["Ajudar", "1", "+1d6 + atributo pertinente ao próximo teste de um aliado."],
          ["Usar item", "1", "Use um item à sua escolha."],
          ["Interagir", "1–2", "Abrir porta, sacar arma ou recarregar, por exemplo."],
          ["Ação simples", "0", "Falar brevemente ou largar um item."],
          ["Usar técnica", "Ficha", "Custo em ações ou reação e PEA da ficha. A 0 PEA, fica sem técnica."],
        ]} />
        <h3>Ataque</h3>
        <ul>
          <li><strong>Corpo a corpo.</strong> 1d20 + Vigor + Luta. Até 1,5 m.</li>
          <li><strong>À distância.</strong> 1d20 + Agilidade + Pontaria. Use o alcance da arma, ou 15 m se omitido. Técnicas usam o alcance da ficha.</li>
          <li><strong>Ataques no mesmo turno.</strong> 1º +0 · 2º −5 · 3º −10.</li>
        </ul>
        <h3>Defesa e dano</h3>
        <p>Defender custa 0 ações, é ilimitado e preserva a reação. Compare o teste de defesa com o de ataque.</p>
        <ul>
          <li><strong>Desviar.</strong> Agilidade + Reflexos. Se vencer, evita o golpe.</li>
          <li><strong>Bloquear.</strong> Vigor + Fortitude. Se vencer, reduza em 3 o dano que sobrou após a Defesa, até 0. Se falhar, aplique o dano que sobrou após a Defesa.</li>
          <li>Ataques mentais podem pedir Vontade. Dano em área permite Reflexos para reduzir à metade. Esses testes de resistência preservam a reação.</li>
        </ul>
        <p><strong>Dano final = dano do golpe + Ataque − Defesa − redução do Bloqueio.</strong> Use Ataque e Defesa do tipo do golpe, Físico ou Amaldiçoado.</p>
        <p><strong>Flash Negro.</strong> Com 20 natural no ataque, aplique o dano máximo do golpe e recupere 1d20 em PV ou PEA, à escolha, com mínimo de 5.</p>
        <h3>Cobertura e barreiras</h3>
        <ul>
          <li><strong>Cobertura parcial.</strong> Desvantagem em Pontaria contra o alvo.</li>
          <li><strong>Cobertura total.</strong> Impede ataque à distância até ter linha de ataque ou usar habilidade que ignore a cobertura.</li>
          <li><strong>Choque de barreiras e domínios.</strong> Teste oposto de Barreira ou Anti-Domínio.</li>
        </ul>
      </Secao>

      <Secao titulo="Condições e Rasgos">
        <h3>Condições</h3>
        <Tabela colunas={["Condição", "Efeito"]} linhas={condicoesJujutsu.map(({ nome, efeito }) => [nome, efeito])} />
        <ul>
          <li><strong>Resistência.</strong> Fortitude para condições do corpo e Vontade para as da mente. Use a DT da habilidade, 10 + bônus do atributo escolhido.</li>
          <li><strong>Duração padrão.</strong> Até o fim do próximo turno do alvo, salvo duração indicada no efeito.</li>
          <li><strong>Reaplicação.</strong> Vale a versão mais forte ou longa da mesma condição. Condições diferentes coexistem. Desvantagem repetida conta uma vez, inclusive com Rasgos.</li>
          <li><strong>Remoção.</strong> Descanso Relaxante remove todas. Ocupado remove uma com Medicina DT 10.</li>
        </ul>
        <h3>Ao chegar a 0 PV</h3>
        <p>Role 1d4 para rasgar um atributo intacto. O feiticeiro fica de pé com 1 PV e tem desvantagem nos testes desse atributo.</p>
        <p>1 Vigor · 2 Agilidade · 3 Intelecto · 4 Emoção.</p>
        <ul>
          <li>Se o golpe causar dano igual ou maior que os PV máximos e levar a 0 PV, rasgue 2 atributos. Atributos de Técnica ficam fora da rolagem.</li>
          <li>O terceiro Rasgo causa morte definitiva. Enquanto vivo, qualquer cura remove 1 Rasgo. Descanso Relaxante remove todos. Ocupado remove 1 com Medicina DT 12.</li>
        </ul>
        <h3>Pós-morte</h3>
        <p>No começo de cada rodada, o jogador do feiticeiro morto escolhe outro jogador e rola 1d6 para beneficiá-lo.</p>
        <Tabela colunas={["1d6", "Benefício"]} linhas={[
          ["1–2", "+5 no próximo teste."],
          ["3–4", "Recupera PV ou PEA. Role tantos d8 quanto o nível do feiticeiro morto."],
          ["5–6", "Encerra os efeitos negativos e ganha 1 ação extra no próximo turno."],
        ]} />
      </Secao>

      <Secao titulo="Descanso, inimigos e EXP">
        <h3>Descanso</h3>
        <ul>
          <li><strong>Relaxante.</strong> Recupera 2/3 dos PV e PEA máximos e remove todas as condições e Rasgos.</li>
          <li><strong>Ocupado.</strong> Recupera 1/3 dos PV e PEA máximos e permite 1 tarefa. Medicina DT 10 remove uma condição. Medicina DT 12 remove um Rasgo.</li>
          <li><strong>Tarefas.</strong> Limpar a Mente dá +1 PD. Treinar dá PV temporários iguais a 1/3 dos máximos. Manufaturar melhora ou conserta um item. Na Base, aplique os defeitos e melhorias ativos (p. 23).</li>
        </ul>
        <h3>Determinação</h3>
        <p>Após uma falha e antes da consequência, gaste 1 PD para rolar de novo e usar o melhor resultado. Impactos perturbadores tiram 1 PD, horríveis tiram 2 e traumáticos tiram 3. Recupere com Limpar a Mente ou em momentos significativos a critério do mestre. Máximo padrão de 10 PD.</p>
        <p><strong>Colapso.</strong> A 0 PD, role 1d4. Após o efeito, volte a 1 PD.</p>
        <Tabela colunas={["1d4", "Efeito"]} linhas={[
          ["1", "Sem efeito."],
          ["2", "−8 PEA máximos permanentes."],
          ["3", "−8 PV máximos permanentes."],
          ["4", "−1 PD máximo permanente e consequência psicológica definida com o jogador."],
        ]} />
        <h3>Inimigos</h3>
        <p><strong>Normal.</strong> Ataque e Defesa fixos substituem suas rolagens. O atacante iguala ou supera a Defesa fixa. Jogadores ainda rolam para se defender. Tem 1 ou 2 habilidades. A 0 PV, quem o derrubou decide se morre ou é poupado, sem Rasgos.</p>
        <Tabela colunas={["Grau", "Def./Atq.", "Dano por acerto", "PV/PEA"]} linhas={[
          ["4", "12", "1d6 + 1", "8–15"],
          ["3", "16", "1d8 + 3", "20–35"],
          ["2", "20", "1d10 + 6", "40–65"],
          ["1", "24", "2d8 + 8", "70–110"],
          ["Especial", "28", "2d10 + 12", "120–150"],
        ]} />
        <p><strong>Vilão.</strong> Rola como um feiticeiro. Para vilões com fases, o livro sugere nova tática ou habilidade a 65% dos PV e a ameaça mais forte abaixo de 33%.</p>
        <h3>Fim de sessão</h3>
        <p>Some 1 EXP por “sim” na lista da p. 63. Respostas individuais valem para o respectivo feiticeiro. Coletivas valem para todos. A cada 10 EXP, suba 1 nível e zere a EXP.</p>
        <ul>
          <li><strong>Individuais.</strong> Entender a técnica ou a energia, usar emoção intensa para sobreviver ou reforçar um golpe, mudar a cena com um Voto, acertar Flash Negro, expandir domínio ou arriscar tudo, agir conforme a Origem ou o Estilo (cada um vale), ter problema por defeito, vício ou crença, ou passar por algo que mude o personagem.</li>
          <li><strong>Coletivos.</strong> Enfrentar uma ameaça maior, salvar alguém da morte com custo, lidar com alguém à beira da morte ou avançar de verdade na trama principal.</li>
        </ul>
      </Secao>
    </section>
  );
}
