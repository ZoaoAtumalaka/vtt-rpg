export type HabilidadeClasse = { nivel: number; nome: string; efeito: string };
export const habilidadesClasse: Record<string, HabilidadeClasse[]> = {
  "Atirador": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (atirador)",
      "efeito": "Condição: se você ou um aliado for atacado por um ataque a longa distância, você pode reagir com um único disparo e cancelar a ação do oponente. Essa habilidade pode ser usada como reação uma vez por combate."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 no status de agilidade ( e também aumenta o limite do status em +2 permanentemente  ). Além disso, você recebe um ataque extra."
    },
    {
      "nivel": 5,
      "nome": "Gatilho rápido",
      "efeito": "Você pode transformar qualquer arma de longa distância em sua posse em uma arma com “velocidade de ataque” melhorada. Isso significa que armas de disparo único se tornam armas de rajada, armas de rajada se tornam metralhadoras e metralhadoras têm seu número de dados de disparo dobrado."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (atirador)",
      "efeito": "A Partir de agora, todos os seus testes de mira tem no mínimo o resultado 10 e não podem ser um desastre, e acertar um ataque crítico garante o máximo de disparos possíveis por arma."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe + 5 de movimento, 10 de dano físico e seu alcance agora é equivalente ao cenário inteiro."
    },
    {
      "nivel": 9,
      "nome": "Dupla dinâmica",
      "efeito": "Você pode escolher um aliado seu como sua dupla dinâmica ( de preferência um aliado bem amigo seu, que compartilhe uma relação de confiança e parceria ). Agora, você e sua dupla dinâmica recebem vantagem em testes de resistência que tenham que fazer juntos ao mesmo tempo. Por fim, por último na iniciativa terá um turno extra onde os dois podem realizar somente uma ação em conjunto ( deve ser uma ação em conjunto, e se isso não for possível, esse turno é passado )."
    },
    {
      "nivel": 10,
      "nome": "Headshot",
      "efeito": "Todo terceiro tiro seu contra um alvo é um headshot. Esses disparos causam todo o valor como dano verdadeiro e caso eliminem o alvo."
    }
  ],
  "Inventor": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Inventor)",
      "efeito": "CONDIÇÃO: uma armadura ou equipamento aliado deve ser destruído em combate.\nAssim, você pode remendar os pedaços em uma versão melhor, porém temporária. Ela possui os mesmo efeitos que a armadura original, mas concede 50% a mais de resistência."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em qualquer status de sua escolha ( e também aumenta o limite do status em +2 permanentemente ). Além disso, você e aliados que usarem armaduras criadas por você recebem +1d8 em testes de bloqueio."
    },
    {
      "nivel": 5,
      "nome": "Bugigangas e apetrechos",
      "efeito": "Você ganha a possibilidade de criar um desses itens por descanso se tiver em um ambiente que permite você trabalhar em oficina ( sempre que você perder ou quebrar o item escolhido, você pode trocar por outro dessa lista ):\n>Bolsa de espaço infinito\n>Visor perfeito ( permite que você consiga enxergar qualquer tipo de magia com o visor )\n>Bola de cristal ( permite que você veja através do orbe uma coisa qualquer de sua escolha, como uma espécie de localizador / câmera ).\n>Pedras da comunicação ( 1 pra cada aliado )\n>Lanterna da cegueira: Apontar para um oponente que possa enxergar a luz emitida por essa lanterna o deixa cego por 1 rodada. Após isso, você não pode usar esse efeito de novo no mesmo alvo.\n>Botas anti-gravidade: Essas botas permitem que você mude a direção a qual a gravidade te puxa, mas receber dano desativa as botas por 3 rodadas.\n>Amuleto protetor: Esse amuleto é um item de sua escolha que concede a você 4 + 2d6 de Escudo. O Escudo permanece ativo até ser destruído, e só se refaz quando você descansar.\n>Tiara da proteção mental: Impede que o usuário sofra dano de sanidade.\n>Vassoura voadora"
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Inventor)",
      "efeito": "Você se tornou tão inteligente que consegue deduzir os próximos movimentos inimigos. Você tem vantagem em testes de reação, e pode gastar uma ação de movimento para fazer um teste de mente para tentar adivinhar qual será a próxima ação inimiga."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe + 10 de vida, 7 de força adaptativa e 9 de resistência base."
    },
    {
      "nivel": 9,
      "nome": "Servo mecânico",
      "efeito": "Você pode criar um construto que vai te ajudar com ordens simples. Ele pode ter habilidades especiais, mas ele não consegue pensar sozinho direito. Possui 10x o seu nível em vida e em resistências. Pode possuir uma habilidade especial com base em seu projeto, e pode ser melhorado durante descansos longos."
    },
    {
      "nivel": 10,
      "nome": "Conjurar mecha",
      "efeito": "Durante seus descansos, você conseguiu terminar um projeto de super armadura que combina tecnologia com magia de seu próprio design, podendo seguir uma das seguintes funções e características a sua escolha:\n> Tanque: O mecha tem cerca de 2,30 metros de altura, alta resistência e garante total proteção ao piloto até que sua vida seja destruída. Possui 100 de vida, causa o seu nível em d6s de dano físico e tem 100 de armadura e resistência mágica.\n> Combatente: O mecha é uma armadura especial que funciona como um tipo de exoesqueleto aprimorado. Garante a você 50 de armadura e resistência mágica, 100 de Escudo e garante a habilidade de que todo ataque físico do usuário recebe um bônus igual a metade do seu nível em d4s e todos os ataques mágicos são acompanhados de explosivos que causam 6d6s de dano mágico bônus.\n> Suporte: A armadura se dispõe de maneira leve sobre seu corpo, com uma mochila em suas costas. Essa mochila amplifica todas as curas e Escudos em 2x, além de ter um sistema “antiaéreo”, onde magias / projéteis disparados contra você ou seus aliados em até 8 metros de distância de você são totalmente interceptados.\nOs mechas podem ser convocados 1 vez por dia."
    }
  ],
  "Larápio": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Larápio)",
      "efeito": "CONDIÇÃO: Você deve tirar um desastre em um teste de ataque furtivo. Caso isso aconteça, você pode passar isso para um aliado em seu próximo teste sem revelar a ele, em troca de garantir um resultado igual a 16 no teste."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em agilidade ( e também aumenta o limite do status em +2 permanentemente ). Além disso, você recebe 6 de movimento e pode escolher mais duas perícias para ser treinado ou melhorar sua maestria."
    },
    {
      "nivel": 5,
      "nome": "Prioridade do ardiloso",
      "efeito": "Estar acima de um oponente na iniciativa garante a você 50% a mais de dados de dano contra ele."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Larápio)",
      "efeito": "Agora, sua velocidade e agilidade são excepcionais. Você sempre será o primeiro na iniciativa ( disputando apenas com outras pessoas que tenham essa habilidade ou algo equivalente )."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Recebe o valor do seu movimento em dano físico e ações como desengajar e disparada custam apenas uma ação bônus agora."
    },
    {
      "nivel": 9,
      "nome": "Manobras velocistas",
      "efeito": "Sempre que você conseguir passar em uma esquiva você também pode contra atacar."
    },
    {
      "nivel": 10,
      "nome": "Rompe armaduras",
      "efeito": "Acertar oponentes com ataques furtivos cujo resultado total supera 25 nega metade da armadura do alvo contra seu ataque."
    }
  ],
  "Guerreiro": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (guerreiro)",
      "efeito": "CONDIÇÃO: estar em desvantagem numérica em combate.\nVocê rompe seus limites e agora recebe sua vida máxima como Escudo."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em poder ( e também aumenta o limite do status em +2 permanentemente ). Além disso, armaduras concedem 25% de resistências bônus e ataques armados tem os dados de dano da arma melhorados em 1 nível (se a arma causa 2d8 de dano, causa 2d10 )."
    },
    {
      "nivel": 5,
      "nome": "Poderes implacáveis do habilidoso e invencível campeão da batalha",
      "efeito": "Você pode escolher aprender 1 dessas habilidades agora e 2 no nível 8:\n> Persistência do grande guerreiro: Uma vez por dia, você sobrevive ao primeiro ataque/ ação que for te deixar com 0 de vida, sobrevivendo com 1.\n> Golpe baixo: uma vez por combate, seu próximo ataque pode ser um golpe baixo, fazendo com que seu inimigo perca metade das resistências por 1d4 rodadas.\n> Contra ataque do vigia: se um aliado seu em até 5 metros receber um ataque corpo a corpo de um inimigo, você pode realizar um ataque de oportunidade contra o atacante.\n> Ataque de escudo: se você portar um escudo, você pode realizar ataques bônus com o escudo como se fossem socos, além de todos os ataques que você já possui.\n> Chamado para o duelo: escolhe um alvo que possa ver e ouvir: você pode, uma vez por combate, chamá-lo para um duelo. Fazer isso convoca os dois para um duelo por 3 rodadas. Neste duelo, os dois recebem metade de qualquer dano vindo de fontes externas e só podem atacar um ao outro. De tal forma, se um dos dois entrar em estado de morrendo durante o duelo, o oponente recebe 1 fator de motivação.\n> Avanço imparável: usar disparada agora te torna imune a grande maioria das imobilizações pelo trajeto, e passar por algum inimigo no trajeto causa 3d8 + metade do seu dano físico no alvo.\n> Motivação de combate: uma vez por combate, você pode motivar aliados próximos em até 18 metros, concedendo 6d6 de Escudo para todos eles."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Guerreiro)",
      "efeito": "A Partir de agora, todos os testes de resiliência que você tenha que fazer por conta de uma magia podem ser realizados com atletismo.\n> Exemplo: uma magia de ilusão pode ser resistida com um teste de força, uma magia de paralisação pode ser quebrada com um teste de atletismo."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe + 15 de vida máxima, 10 de dano físico, 10 de armadura e resistência mágica. Por fim, ataques críticos contra você causam ⅓ de dano a menos."
    },
    {
      "nivel": 9,
      "nome": "Ruína brutalmente colossal dos exorbitantemente fraudulentos e covardes",
      "efeito": "Se um oponente tentar fugir de um combate ou resolver esquivar de um de seus ataques, você tem seus dados de dano dobrados, o dobro de movimento e mais um ataque extra contra aquele alvo."
    },
    {
      "nivel": 10,
      "nome": "Soco miticamente supremo lendário messianico profetizado concretizador do julgamento dos vermes inferiores e subdesenvolvidos.",
      "efeito": "Você pode apenas uma vez por combate, usar esse ataque contra um alvo. Caso o soco cause dano diretamente na vida do alvo, ele perderá sua vez por 2 rodadas."
    }
  ],
  "Tropeiro": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Tropeiro)",
      "efeito": "CONDIÇÃO: Estar em um ambiente desfavorável e/ou estar em desvantagem numérica e não estar reunido de todos os seus aliados jogadores da sessão.\nVocê pode fazer um discurso motivacional / grito de guerra e realizar um teste de charme. O valor total do teste será multiplicado por 3 e todos os seus aliados receberão essa quantidade em Escudo."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em qualquer status de sua escolha ( e também aumenta o limite do status em +2 permanentemente ). Além disso, você não pode ser surpreendido em combates e pode melhorar permanentemente 1 nível de maestria a mais de uma perícia de sua escolha a cada 2 níveis."
    },
    {
      "nivel": 5,
      "nome": "Maestria ilimitada",
      "efeito": "Ataques usando perícias ou conjuração de magias de dano com perícias causam 4dx ( sendo X o dado do nível da perícia usado ) de dano mágico de um tipo de sua escolha."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Tropeiro)",
      "efeito": "Você agora você pode escolher:\n> 3 tipos de dano mágico elemental para se tornar resistente contra\n> Se torne imune a 2 condições/ efeitos."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe 10 de força adaptativa, o seu nível em d4 de regeneração de vida por rodada e +15 de vida máxima."
    },
    {
      "nivel": 9,
      "nome": "Renome do caçador",
      "efeito": "A Partir de agora, a natureza reconhece teu nome. Criaturas e entidades da natureza têm conhecimento sobre você e seus feitos, de forma que elas te temem ou respeitam, pelo menos até certo ponto. Assim, você recebe a benção da natureza, uma condição que te torna imune a doenças, venenos e condições mágicas negativas que não te limitem fisicamente ( congelamento, imobilização, etc)."
    },
    {
      "nivel": 10,
      "nome": "Adaptar e sobreviver",
      "efeito": "Toda vez que se alimentar de um inimigo morto em combate, +2d10 de vida máxima e 2d6 de dano físico permanentemente."
    }
  ],
  "Eremita": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Eremita)",
      "efeito": "CONDIÇÃO: estar com ⅓ ou menos de vida e ter um aliado, membro ou amigo caído durante o combate.\nVocê pode canalizar sua paz interior, e ser incapaz de receber ataques diretos cujo resultado dos testes seja inferior a 15."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +12 de vida máxima e um ataque extra. Além disso, você recebe bônus dobrado em testes de mente e sua mente inabalável não pode mais ser invadida ou dominada por quem você não permitir."
    },
    {
      "nivel": 5,
      "nome": "maestria do controle espiritual",
      "efeito": "Você agora pode dissipar / manipular a brasa de magias e do ambiente a sua volta através de uma concentração implacável e meditação. Isso se manifesta em você conseguir canalizar o poder de “elementos de dano mágico” em seus punhos, causando 3d8 de dano bônus por soco com aquele tipo de dano. É necessário um teste de elementalismo com DT definida pelo mestre em cada situação."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Eremita)",
      "efeito": "A partir de agora, projéteis não podem te acertar diretamente ( seja por que você vai esquivar deles ou por que vai defleti-los ), e além disso, contra ataques causam dano verdadeiro."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe 15 de dano físico, 10 de armadura e falhar em contra ataques reduz o dano recebido em ⅓."
    },
    {
      "nivel": 9,
      "nome": "Golpes incessantes",
      "efeito": "Acertar um golpe desarmado com o resultado do teste sendo 20 ou maior garante 1 ataque extra. Essa habilidade pode ser usada 3x em sequência, mas falhar no contra ataque interrompe a sequência."
    },
    {
      "nivel": 10,
      "nome": "Estilo do mestre tigre",
      "efeito": "Acertar 3 golpes que causem dano em um mesmo oponente o impede de usar reações pelo resto do combate."
    }
  ],
  "Santo": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Santo)",
      "efeito": "CONDIÇÃO: deve realizar uma reza intensa e barulhenta por 2 rodadas sem interrupções durante um combate.\nFazer isso garante ação divina e o despertar, mesmo que temporário, de uma intervenção divina gratuita sua ou de um aliado de sua escolha. Além disso é possível escolher entre:\n* Garantir um milagre para ( obrigatoriamente ) o próximo teste seu ou de um aliado.\n* Purificar um aliado de um efeito negativo ou uma maldição ( existe certo limite nessa possibilidade )."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em mente ( e também aumenta o limite do status em +2 permanentemente ). Além disso, você se torna incapaz de ter resultados de “desastre catastrófico” em testes."
    },
    {
      "nivel": 5,
      "nome": "Purificação sagrada",
      "efeito": "A Partir de agora, você pode gastar uma ação de movimento para canalizar poder divino e curar qualquer aliado de qualquer enfermidade, maldição ou efeito negativo, além de você mesmo ser imune a essas condições e ser um dos escolhidos do seu deus."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Santo)",
      "efeito": "Você pode, uma vez por dia, anunciar que um acontecimento recente não aconteceu ( por exemplo, um oponente desferiu um ataque letal em um aliado, e você anuncia que isso na verdade não aconteceu ). Dessa forma, seu deus irá encontrar uma forma de alterar o acontecimento para que de uma forma ou de outra aquilo seja evitado / postergado."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Efeitos positivos, proteções e similares recebem o dobro de duração em você. Além disso, você recebe 10 de vida máxima e 15 de resistência mágica."
    },
    {
      "nivel": 9,
      "nome": "Conjurar divindade",
      "efeito": "Você e mais 1 aliado de sua escolha se tornam imortais e invulneráveis por 2 rodadas, mas não podem causar mais de 40 de dano em um único ataque. Essa habilidade pode ser usada uma vez por dia."
    },
    {
      "nivel": 10,
      "nome": "Desejo",
      "efeito": "Você pode, uma vez por dia, pedir um desejo à sua santíssima entidade. O desejo será feito prontamente, mas dependendo do quão complicado seja fazer esse desejo acontecer, maior será o risco de algo de errado acontecer ( por exemplo, desejar que uma entidade muito poderosa e ancestral morra de repente ou desapareça pode falhar e apenas ferir seu alvo ). Ter um desejo realizado requer um teste de D20: tirar de 7 para baixo faz com que seu desejo provavelmente seja realizado, em troca de não poder usar essa habilidade nunca mais."
    }
  ],
  "Exorcista": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (exorcista)",
      "efeito": "CONDIÇÃO: Você deve receber metade da sua vida em dano direto.\nVocê ganha a capacidade de atrair todos os ataques de oponentes em até 9 metros para você, ao mesmo tempo que recebe o dobro de dados de medo pelo resto do combate."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em qualquer status de sua escolha ( e também aumenta o limite do status em +2 permanentemente ). Além disso, inimigos em combate não podem tirar sucessos críticos extremos contra você."
    },
    {
      "nivel": 5,
      "nome": "O diabo vai chorar",
      "efeito": "Combater oponentes que causam dano físico concede a você 50% de vampirismo. Combater oponentes que causam dano mágico concede a você +2d8 de Escudo para cada dano que causar."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Exorcista)",
      "efeito": "Enquanto você estiver sendo diretamente atingido pela luz da lua, você não pode morrer por danos físicos. Na luz do sol, você não pode morrer por danos mágicos."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe 10 de força adaptativa, 25 de vida máxima e 10 de resistências."
    },
    {
      "nivel": 9,
      "nome": "A soberania da luz",
      "efeito": "Você agora consegue banir mortos vivos e maus espíritos dessa realidade com uma ação principal, contanto que eles sejam de nível 5 ou menos. Isso faz com que eles tenham que fazer um teste de resiliência com DT 17, passar significa receber 6d6 de dano radiante e falhar significa receber 6d8 de dano verdadeiro."
    },
    {
      "nivel": 10,
      "nome": "Último sacrifício",
      "efeito": "Ao usar essa habilidade, você sacrifica sua alma aos antigos deuses se tornando seu eterno peão, mas ao mesmo tempo recebe poderes consideráveis daquele deus, além de uma melhora em seus status base."
    }
  ],
  "Bardo": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (bardo)",
      "efeito": "CONDIÇÃO: você deve ser capaz de falar e se mover livremente, ter mais da metade da vida, e em volta de você deve haver npcs racionais, não criaturas nem monstros.\n=> Uma vez por cena / combate, você pode fazer um teste de performance (charme) para realizar uma distração que força seus oponentes a participar de um show musical com você.\nA DT do teste é definida pelo mestre com base na situação em questão e se eles forem atacados, o show acaba."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em charme ( e também aumenta o limite do status em +2 permanentemente ). Além disso, você pode se sintonizar com a melodia do destino e ouvir uma música que o mestre colocar para “descrever seu futuro próximo” ( pode ser usado uma vez por dia com um teste de performance, quanto melhor o teste, mais facil de identificar contextos a música deve ser )."
    },
    {
      "nivel": 5,
      "nome": "Charme irresistível",
      "efeito": "Você pode tentar fazer uma criatura cair no seu charme através de algum tipo de performance com uma ação principal. Com base no resultado, haverá uma reação diferente:\n> Desastre: o alvo vai querer te matar.\n> Fracasso: o alvo odeia você\n> Sucesso: o alvo tá na sua.\n> Extremo: o alvo está apaixonado por você.\nAVISO: isso pode ser usado em criaturas."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Bardo)",
      "efeito": "Você pode escolher todo dia, um número no d20 ( não mantém de dia pra dia ). Esse número bruto, quando rolado por você em testes com d20, é um resultado crítico. Ao mesmo tempo, se um inimigo tirar aquele número bruto no dado contra você, é um desastre."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe +15 de vida máxima, 10 de dano mágico e imunidade contra efeitos negativos e debilitantes."
    },
    {
      "nivel": 9,
      "nome": "Adoração do povo",
      "efeito": "As pessoas te adoram, e por conta disso a população em geral fará o possível para ajudar você e seus aliados em um combate. A cada rodada de um combate em um ambiente público com pessoas que possam conhecer sobre você e sua história, role 1d10 e veja o'que elas farão a seu favor:\n1 - Todos vão torcer por você e seus aliados, concedendo a todos 1 fator de motivação.\n2 - O público irá jogar objetos contra seus inimigos para auxiliá-lo.\n3 - O público vai participar do combate: 3 lutadores vão entrar no combate como aliados seus.\n4 - As pessoas farão uma ordem geral que você dê a elas.\n5 - O público faz ações que distraem os oponentes. Isso pode colocar eles em risco, mas tira a atenção do inimigo de você ou seus aliados.\n6 - As pessoas formam uma barricada, impedindo que o inimigo saia/ fuja facilmente da batalha.\n7 - O público começa a xingar e jogar tomate contra o inimigo, causando dano de sanidade caso ele não passe em um teste de resiliência com DT 18.\n8 - As pessoas ajudam a evacuar um ou mais aliados que estejam nocauteados/ morrendo assim que tiverem a chance.\n9 - Alguns magos surpresa aparecem e conjuram um ritual de proteção em você e seus aliados, concedendo 30 de Escudo.\n10 - O público não vai deixar você e seus aliados desistirem. Sempre que um efeito negativo for aplicado a sua equipe, as pessoas a sua volta vão dar um jeito de ajudá-los e liberá-los desses efeitos ou condições negativas."
    },
    {
      "nivel": 10,
      "nome": "Bis do virtuoso",
      "efeito": "Se você começar um combate tocando uma música, você e todos os seus aliados que puderem escutar sua música recebem 30 de Escudo por 2 rodadas."
    }
  ],
  "Alquimista": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre (Alquimista)",
      "efeito": "CONDIÇÃO: Você precisa de um artefato raro adquirido do cadáver de uma entidade mística de ranque lua crescente ou superior.\n=> Você pode criar um elixir com base no artefato retirado da criatura morta. Elixires são um tipo de poção muito mais potente que o normal, podendo desafiar as leis da natureza e abusar do arcano ao seu favor. O mestre pode te dar uma ideia do que será o elixir que for produzido desse jeito. O processo de criação do elixir é instantâneo e sem falhas."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em mente ( e também aumenta o limite do status em +2 permanentemente ). Além disso, qualquer um que beba uma poção sua ( incluindo você ) recebe mais um nível de maestria em perícias pela duração da poção ( se for uma poção de uso instantâneo, é só para o próximo teste )"
    },
    {
      "nivel": 5,
      "nome": "O segredo da alquimia",
      "efeito": "Suas poções podem alterar o próprio espírito daqueles que as usam ou são subjugados por elas. Agora, você pode fabricar milagres sacrificando os espíritos que você conseguir usar para realizar sua alquimia, juntamente com a sua própria sanidade. Você pode vir a se tornar o próprio catalisador, mas tudo vem a um custo…"
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras (Alquimista)",
      "efeito": "A morte não é mais o fim, graças aos seus conhecimentos você se tornou incapaz de morrer naturalmente ao chegar aos 0 pontos de vida. Quando isso acontecer, você não fica mais inconsciente e pode continuar ativo com pontos de vida negativos até um máximo de 50% da sua vida em valor negativo. Se o dano superar esse valor, você morre definitivamente, e matar oponentes concede uma cura de 20% da sua vida máxima enquanto estiver com vida negativa."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe + 15 de vida máxima, +1d4 de vida máxima por nível e o seu nível em d4 de regeneração de vida por rodada."
    },
    {
      "nivel": 9,
      "nome": "Transmutação",
      "efeito": "Você ganha a capacidade de curar qualquer tipo de enfermidade ou condição negativa mágica através de um elixir da cura universal, além de criar suas próprias armas biológicas fora de combate."
    },
    {
      "nivel": 10,
      "nome": "Servo alquímico",
      "efeito": "Você conseguiu criar uma forma de vida através de experimentos que serve como um aliado que prioriza te ajudar com o que puder. O aliado tem 150 em vida máxima, e quando ele é morto ele pode ser recriado durante um descanso longo mas sem qualquer memória de sua vida anterior. Sua aparência pode ser definida pelo criador, geralmente um construto, mas levando em conta algo não é muito maior que um goblin. Ele possui habilidades criadas de acordo com sua vontade."
    }
  ],
  "Mestre de feitiços": [
    {
      "nivel": 3,
      "nome": "Desafiar o mestre ( mestre de feitiços )",
      "efeito": "CONDIÇÃO: Você deve ficar com 0 de brasa durante um combate\nVocê ganha 3 usos sem custo da sua técnica de assinatura ou intervenção divina até o fim do dia."
    },
    {
      "nivel": 4,
      "nome": "Melhora em status",
      "efeito": "Você recebe +2 em seu status de conjuração de magia ( e também aumenta o limite do status em +2 permanentemente ). Além disso, quando você fizer um uso bem sucedido da sua técnica de assinatura ( deve ser um efeito que possa errar ), você recebe 1 ataque extra que não seja uma conjuração de magia."
    },
    {
      "nivel": 5,
      "nome": "Narrador super conveniente",
      "efeito": "Você agora pode usar o conhecimento obtido através da narração do mestre de maneira totalmente permitida dentro de jogo. A explicação narrativa para isso é que as informações específicas obtidas somente pela narração são conclusões lógicas que seu personagem obteve graças ao seu grande conhecimento inato sobre magia ( exemplo: o narrador acaba narrando para os jogadores detalhes sobre a interação entre duas técnicas de assinatura, e agora seu personagem sabe exatamente tudo aquilo que foi narrado )."
    },
    {
      "nivel": 7,
      "nome": "Distorcer as regras ( Mestre de feitiços )",
      "efeito": "Sua intervenção divina ( ou técnica de assinatura, caso não tenha uma intervenção divina ) pode alterar diretamente a realidade à sua volta. Portanto, uma vez por combate, é possível usar sua intervenção divina para interromper uma ação ( negando-a completamente ) e reiniciar a iniciativa com todos re-rolando."
    },
    {
      "nivel": 8,
      "nome": "Melhora em status",
      "efeito": "Você recebe + 15 de dano mágico e ¼  de custo da técnica de assinatura reduzido."
    },
    {
      "nivel": 9,
      "nome": "Manifestação suprema de brasa",
      "efeito": "Você agora pode, uma vez por combate, ativar conscientemente um resultado POSSÍVEL da sua tabela de magia selvagem."
    },
    {
      "nivel": 10,
      "nome": "Anular condição",
      "efeito": "Você pode, uma vez por dia, se tornar totalmente imune a técnica de assinatura de um oponente. Esse efeito dura até você receber dano e deve ser ativado em sua ação de movimento."
    }
  ]
};
export const proficienciasClasse: Record<string,string> = {
  "Atirador": "Armas simples, Armas com duas mãos e de longa distância, armaduras leves",
  "Inventor": "Armas simples, todas as armaduras.",
  "Larápio": "Armas simples, Armas com duas mãos e de longa distância, armaduras leves",
  "Guerreiro": "todas as armas, Armas de duas mãos e armaduras.",
  "Tropeiro": "Armas simples, médias e de longo alcance, armaduras leves e médias.",
  "Eremita": "Armas simples, armaduras leves e médias.",
  "Santo": "Armaduras leves e médias, armas simples.",
  "Exorcista": "Armas simples e médias, Armas de duas mãos, armaduras leves e médias.",
  "Bardo": "Armas simples e Armaduras leves.",
  "Alquimista": "Armas simples e Armaduras leves.",
  "Mestre de feitiços": "Armas simples e armaduras leves"
};
export type Feito = { texto: string; peso: number };
export const tabelasLegado: Record<string, Feito[]> = {
  "O predador indomável": [
    {
      "texto": "Cace e abata uma criatura única da região.",
      "peso": 1
    },
    {
      "texto": "Obtenha 3 troféus de caça de criaturas diferentes ( artefatos raros vindos de criaturas da natureza ). Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Realize 3 armadilhas bem sucedidas contra criaturas de ranque lua crescente ou superior.",
      "peso": 1
    },
    {
      "texto": "Vença um duelo contra uma criatura de categoria “lua crescente”. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Dome uma besta de categoria lua crescente ou superior.",
      "peso": 1
    },
    {
      "texto": "Comprove ou desminta uma lenda sobre um monstro da região.",
      "peso": 1
    },
    {
      "texto": "Consuma o coração fresco de uma criatura de ranque lua crescente ou superior.",
      "peso": 1
    },
    {
      "texto": "Consuma um prato bem preparado que tenha como principal ingrediente um troféu de caça que você conquistou.",
      "peso": 1
    },
    {
      "texto": "Vença um combate contra uma criatura que te aleijou permanentemente. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Evite um combate contra uma criatura de ranque lua crescente ou superior através da intimidação.",
      "peso": 1
    },
    {
      "texto": "Utilize de camuflagem para escapar ou pegar uma criatura alvo de surpresa.",
      "peso": 1
    },
    {
      "texto": "Vença de uma criatura sem usar armas ou equipamentos de combate.",
      "peso": 1
    },
    {
      "texto": "Destrone um poderoso predador de seu próprio território. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Dê misericórdia a uma criatura oponente que se provou digna.",
      "peso": 1
    },
    {
      "texto": "Deixe sua marca em um território após um abate, garantido controle sobre aquele lugar.",
      "peso": 1
    },
    {
      "texto": "Encontre a toca de uma criatura seguindo seu rastro.",
      "peso": 1
    },
    {
      "texto": "Capture uma entidade de ranque lua crescente ou superior e venda/ troque com um negociador.",
      "peso": 1
    },
    {
      "texto": "Roube ou conquiste uma arma ou artefato de combate utilizado por uma criatura.",
      "peso": 1
    },
    {
      "texto": "Elimine um grupo de criaturas ofensivas estando em desvantagem numérica. Vale por 2.",
      "peso": 2
    },
    {
      "texto": "Ajude viajantes inexperientes a atravessar por um bioma com criaturas hostis.",
      "peso": 1
    },
    {
      "texto": "Ganhe em uma “competição” contra uma criatura para alcançar e abater uma presa.",
      "peso": 1
    },
    {
      "texto": "Traga misericórdia a uma criatura que não merece o destino imposto a ela, mesmo que isso signifique matá-la.",
      "peso": 1
    },
    {
      "texto": "Enfrente e vença contra outro caçador.",
      "peso": 1
    },
    {
      "texto": "Aprenda as técnicas de outro caçador experiente.",
      "peso": 1
    }
  ],
  "Sangue por justiça": [
    {
      "texto": "Em nome da justiça, elimine 3 alvos.",
      "peso": 1
    },
    {
      "texto": "Prenda 5 criminosos sem realizar crimes e deixar vítimas inocentes.",
      "peso": 1
    },
    {
      "texto": "Elimine 10 assassinos ou se sacrifique diretamente por uma entidade relevante para o governo / política. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Impeça um ataque contra o governo local ou derrube um membro importante de uma organização criminosa.",
      "peso": 1
    },
    {
      "texto": "De assistência ao treinamento de um novato.",
      "peso": 1
    },
    {
      "texto": "Recupere um artefato roubado e entre ao seu dono original.",
      "peso": 1
    },
    {
      "texto": "Treine com um militar mais experiente.",
      "peso": 1
    },
    {
      "texto": "Ganhe uma medalha de honra por seus feitos. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Realize uma execução pública. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Receba uma recompensa por um cartaz de “vivo ou morto” relacionado a um criminoso.",
      "peso": 1
    },
    {
      "texto": "Entregue um traidor da nação às autoridades.",
      "peso": 1
    },
    {
      "texto": "Tome a decisão difícil e perca algo que te ajudaria em particular para cumprir com seu dever.",
      "peso": 1
    },
    {
      "texto": "Apreenda uma quantidade consideravel de mercadoria ilegal e entregue as autoridades.",
      "peso": 1
    },
    {
      "texto": "Ajude na censura de encrenqueiros contra a lei.",
      "peso": 1
    },
    {
      "texto": "Encontre um ponto de venda ilegal escondido.",
      "peso": 1
    },
    {
      "texto": "Neutralize um agressor sem usar armas ou magias.",
      "peso": 1
    },
    {
      "texto": "Destrua os meios de produção de itens  do mercado negro.",
      "peso": 1
    },
    {
      "texto": "Se infiltre de forma disfarçada em um grupo criminoso ou local dominado pelo crime, e então mate alguém disfarçado. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Impeça um ataque terrorista que tem/ teria vítimas inocentes.",
      "peso": 1
    },
    {
      "texto": "Converta mais um indivíduo ao caminho da justiça.",
      "peso": 1
    },
    {
      "texto": "Traga vingança para um companheiro patriota que foi abatido em combate. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Honre seu pelotão com seguindo um juramento que fez a eles ( você não precisa estar mais no pelotão necessariamente ).",
      "peso": 1
    },
    {
      "texto": "Atenda ao chamado por socorro de um inocente.",
      "peso": 1
    },
    {
      "texto": "Mate quantas pessoas for necessário para libertar pessoas que foram presas injustamente.",
      "peso": 1
    }
  ],
  "O santíssimo dever": [
    {
      "texto": "Salve a vida de uma pessoa inocente ou verdadeiramente boa de coração, curando-a ou poupando-a.",
      "peso": 1
    },
    {
      "texto": "Sacrifique-se de alguma maneira para salvar a vida de alguém.",
      "peso": 1
    },
    {
      "texto": "cure um indivíduo de uma grave doença ou maldição.",
      "peso": 1
    },
    {
      "texto": "Ajude a salvar a vida de alguém que está em estado de morrendo sem usar qualquer tipo de magia.",
      "peso": 1
    },
    {
      "texto": "Realize um procedimento médico que melhore a qualidade de vida de uma pessoa sem cobrar nada.",
      "peso": 1
    },
    {
      "texto": "Produza uma cura ( mágica ou não ) e use-a para salvar uma criança. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Vença um combate sem deixar nenhum aliado morrer/ entrar em estado de morrendo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Faça o que for necessário para salvar a vida de um líder popular.",
      "peso": 1
    },
    {
      "texto": "Traga alguém de volta a vida depois de estar “presumidamente morta”. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Realize um milagre para salvar ou proteger alguém. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ajude refugiados a escapar de uma calamidade. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Prepare alimentos para que uma pessoa ferida tenha um descanso completo.",
      "peso": 1
    },
    {
      "texto": "Aprenda uma magia ou uma forma de cura com um médico mais experiente.",
      "peso": 1
    },
    {
      "texto": "Ensine um aprendiz de medicina seus caminhos.",
      "peso": 1
    },
    {
      "texto": "Salve a vida de um animal selvagem abandonado ou sem esperanças.",
      "peso": 1
    },
    {
      "texto": "Resolva um conflito violento diplomaticamente.",
      "peso": 1
    },
    {
      "texto": "Encontre e obtenha poções ou ervas medicinais especiais de determinada região",
      "peso": 1
    },
    {
      "texto": "Enfrente seus medos e traumas pessoais em prol de um bem maior.",
      "peso": 1
    },
    {
      "texto": "Destrua/ resolva a fonte de um problema de saúde local, como uma planta envenenando um poço.",
      "peso": 1
    },
    {
      "texto": "Busque ajuda com outro médico para resolver um problema que te afete.",
      "peso": 1
    },
    {
      "texto": "Presencie uma entidade sendo curada ou abençoada por um poder maior.",
      "peso": 1
    },
    {
      "texto": "Seja honrado por um líder local por seus feitos.",
      "peso": 1
    },
    {
      "texto": "Recupere um aliado de um aleijamento.",
      "peso": 1
    },
    {
      "texto": "Ajude uma entidade a impedir que inocentes sejam atacados.",
      "peso": 1
    }
  ],
  "A maior riqueza de todas": [
    {
      "texto": "Realize um roubo bem sucedido contra um nobre / rico da região ou o equivalente a 200 patacas.",
      "peso": 1
    },
    {
      "texto": "Saqueie um banco/ mercador da região e saia impune.",
      "peso": 1
    },
    {
      "texto": "Obtenha um grande tesouro da região, conhecido por ser uma lenda local e/ou por ser guardado por uma grande proteção/ guardião.",
      "peso": 1
    },
    {
      "texto": "Consiga um artefato ancião ( artefatos que são importantes ou valiosos e que são de épocas antes da existência de Yacidia )",
      "peso": 1
    },
    {
      "texto": "Roube de ricos/ nobres e entregue tudo que você saqueou a pessoas pobres em necessidade.",
      "peso": 1
    },
    {
      "texto": "Roube um inimigo durante um combate direto contra ele. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Venda um item roubado por um valor maior que o normal.",
      "peso": 1
    },
    {
      "texto": "Contrabande itens ou substâncias ilegais e saia impune.",
      "peso": 1
    },
    {
      "texto": "Saqueie um “chefão” após derrotá-lo em combate. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ultrapasse armadilhas de uma masmorra sem ser detectável, e consiga o artefato/ recompensa que elas estavam protegendo.",
      "peso": 1
    },
    {
      "texto": "Tenha, em dinheiro puro na sua conta/ posse, 5000 patacas.",
      "peso": 1
    },
    {
      "texto": "Trapaceie em uma competição e saia vencedor.",
      "peso": 1
    },
    {
      "texto": "Se infiltre em uma organização e saia sem ser descoberto.",
      "peso": 1
    },
    {
      "texto": "Trabalhe ao lado de um ladrão/ mercenário/ assassino mais experiente e aprenda com ele.",
      "peso": 1
    },
    {
      "texto": "Lute contra policiais diretamente e saia com vida sem receber dano. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Engane um nobre com sua lábia e faça-o colaborar com seus planos diretamente. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Roube um cofre de uma entidade poderosa do mundo do crime.",
      "peso": 1
    },
    {
      "texto": "Fuja de maneira bem sucedida de 3 combates.",
      "peso": 1
    },
    {
      "texto": "Consiga a recompensa por um serviço mercenário concluído por você.",
      "peso": 1
    },
    {
      "texto": "Roube documentos importantes com informações chaves para seus aliados.",
      "peso": 1
    },
    {
      "texto": "Elimine 6 alvos sem que eles tenham noção de como morreram.",
      "peso": 1
    },
    {
      "texto": "Mate um inimigo poderoso enquanto dorme, ou envenenado. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Escape de uma prisão.",
      "peso": 1
    },
    {
      "texto": "Supere uma masmorra sem acidentes e incidentes desnecessários.",
      "peso": 1
    }
  ],
  "A prova de fé": [
    {
      "texto": "sacrifique seu próprio sangue ( no mínimo metade da sua vida máxima ) para seu Deus e aguente a dor por 24 horas.",
      "peso": 1
    },
    {
      "texto": "Cure um indivíduo de uma grave doença ou maldição.",
      "peso": 1
    },
    {
      "texto": "Destrua um inimigo da sua fé: uma entidade que siga propositalmente o oposto de todos os seus princípios.",
      "peso": 1
    },
    {
      "texto": "Ouça sobre uma profecia não cumprida de sua religião.",
      "peso": 1
    },
    {
      "texto": "Aprenda com a sabedoria de um sacerdote mais experiente.",
      "peso": 1
    },
    {
      "texto": "Vença um combate declarando que sua luta é pela sua divindade no começo do combate.",
      "peso": 1
    },
    {
      "texto": "Proteja um símbolo ou estrutura da sua fé. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Proteja outros crentes de sua divindade.",
      "peso": 1
    },
    {
      "texto": "Conquiste um artefato ancião ( mais antigo que o regime ) para seu deus.",
      "peso": 1
    },
    {
      "texto": "Se comunique diretamente com seu deus em 3 instâncias diferentes.",
      "peso": 1
    },
    {
      "texto": "Supere a tentação imposta a você por alguma entidade para descumprir com os dogmas de sua fé.",
      "peso": 1
    },
    {
      "texto": "Realize um milagre.",
      "peso": 1
    },
    {
      "texto": "Receba ou conceda uma benção direta de seu deus 2 vezes.",
      "peso": 1
    },
    {
      "texto": "Passe os ensinamentos de sua divindade para outros aliados próximos.",
      "peso": 1
    },
    {
      "texto": "Invoque um “avatar” da sua divindade.",
      "peso": 1
    },
    {
      "texto": "Estude sobre as lendas envolvendo grandes nomes mortais da sua fé.",
      "peso": 1
    },
    {
      "texto": "Realize um feito extremamente arriscado como um teste de fé e seja bem sucedido. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Obtenha/ seja responsável por mais 5 seguidores de sua fé.",
      "peso": 1
    },
    {
      "texto": "Torne-se um símbolo local da sua religião. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Descubra os planos de sua divindade para você. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Receba uma visão de sua divindade.",
      "peso": 1
    },
    {
      "texto": "Espalhe o símbolo de sua fé em terras não conhecidas por ela.",
      "peso": 1
    },
    {
      "texto": "Visite 3 grandes igrejas diferentes.",
      "peso": 1
    },
    {
      "texto": "Sustente a punição com falhar com seu deus sem perder sua fé. Vale por 2 feitos.",
      "peso": 2
    }
  ],
  "A gratificação da jornada": [
    {
      "texto": "Viaje para no mínimo 3 das regiões da capital do estado em que você está.",
      "peso": 1
    },
    {
      "texto": "Faça uma boa amizade com 3 pessoas distintas de uma mesma região ( Nordeste, Sul, Sudeste, etc ).",
      "peso": 1
    },
    {
      "texto": "Viaje até um grande ponto turístico local e compre “brindes locais” ( no mínimo 2 diferentes ).",
      "peso": 1
    },
    {
      "texto": "Encontre 3 criaturas ou entidades mágicas “exóticas”.",
      "peso": 1
    },
    {
      "texto": "Encontre um tesouro escondido e esquecido.",
      "peso": 1
    },
    {
      "texto": "Receba a ajuda de um viajante mais experiente para se localizar em um novo lugar.",
      "peso": 1
    },
    {
      "texto": "Proteja uma espécie em extinção de caçadores.",
      "peso": 1
    },
    {
      "texto": "Aproveite um evento especial que está acontecendo na cidade onde você está.",
      "peso": 1
    },
    {
      "texto": "Receba um presente de uma pessoa que você ajudou de bom grado em sua jornada. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Realize um descanso completo em um lugar aberto fora das cidades.",
      "peso": 1
    },
    {
      "texto": "Veja o nascer do sol em dos lugares mais altos da sua região.",
      "peso": 1
    },
    {
      "texto": "Faça amizade com um mercador da região.",
      "peso": 1
    },
    {
      "texto": "Enfrente um grupo de encrenqueiros locais e saia vitorioso.",
      "peso": 1
    },
    {
      "texto": "compartilhe histórias de vida sobre uma fogueira em seu acampamento.",
      "peso": 1
    },
    {
      "texto": "Realize um descanso completo em uma hospedagem de luxo",
      "peso": 1
    },
    {
      "texto": "Consiga uma nova montaria ou companheiro animal para sua aventura",
      "peso": 1
    },
    {
      "texto": "Gaste o equivalente a 200 patacas em suprimentos.",
      "peso": 1
    },
    {
      "texto": "Faça as pazes com um velho inimigo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Festeje com um velho amigo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Vingue um aliado/ amigo/ membro familiar perdido. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Resolva uma questão que você evitou do seu passado.",
      "peso": 1
    },
    {
      "texto": "Descubra uma verdade sobre uma tragédia que aconteceu com você ou alguém que ama. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Abrace uma árvore mágica.",
      "peso": 1
    },
    {
      "texto": "Desfrute de drogas, narcóticos e bebidas mágicas intensas e saia com vida.",
      "peso": 1
    }
  ],
  "O segredo da trama": [
    {
      "texto": "Busque e investigue o mistério do arcano através das criaturas míticas e grandes magias que encontrar.",
      "peso": 1
    },
    {
      "texto": "Descubra os planos da trama sobre um aliado.",
      "peso": 1
    },
    {
      "texto": "Faça um estudo mais aprofundado sobre a trama e/ou a magia junto a magos renomados para descobrir mais sobre o arcano.",
      "peso": 1
    },
    {
      "texto": "Descubra sobre a história de uma entidade “mortal” lendária muito importante para a história do Brasil. Você precisa descobrir o seu nome, o'que ele representava e qual foi seu maior feito.",
      "peso": 1
    },
    {
      "texto": "Realize um ritual bem sucedido capaz de ver ou alterar diretamente o passado ou o futuro ( um ritual de previsão, por exemplo )",
      "peso": 1
    },
    {
      "texto": "Interaja de alguma forma com o Napepe.",
      "peso": 1
    },
    {
      "texto": "Use o baralho dos destinos. vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Contemple a revelação de um segredo importante relacionado ao funcionamento da magia.",
      "peso": 1
    },
    {
      "texto": "Descubra e realize um ritual de ranque lendário. Vale por 2  feitos",
      "peso": 2
    },
    {
      "texto": "Suba o ranque de sua técnica de assinatura.",
      "peso": 1
    },
    {
      "texto": "Consiga um foco arcano feito especialmente para você.",
      "peso": 1
    },
    {
      "texto": "Vença um mago em um duelo de magia. vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Estude e desenvolva através da narrativa a sua afinidade elemental.",
      "peso": 1
    },
    {
      "texto": "Avance no desenvolvimento de sua tese de mago. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Negue/ anule completamente uma magia de controle de campo oponente.",
      "peso": 1
    },
    {
      "texto": "Receba poder de um artefato encantado.",
      "peso": 1
    },
    {
      "texto": "Vá até uma biblioteca mágica da região e descubra mais sobre um aspecto da magia que você ainda não conhecia.",
      "peso": 1
    },
    {
      "texto": "Derrote um oponente com a afinidade elemental oposta a sua. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Descubra mais sobre o elemento nulo.",
      "peso": 1
    },
    {
      "texto": "Use um óculos escuro para interpretar a magia de um oponente em combate.",
      "peso": 1
    },
    {
      "texto": "Livre-se de um alquimista maligno.",
      "peso": 1
    },
    {
      "texto": "Seja bem reconhecido pelo conselho dos magos de Yacidia.",
      "peso": 1
    },
    {
      "texto": "Encontre um guaraná, uma pedra lunar ou uma pedra filosofal. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Explore uma região englobada pela magia.",
      "peso": 1
    }
  ],
  "Glória e talento": [
    {
      "texto": "faça uma grande performance/ importante estudo quanto a algo que você e seus aliados fizeram/ descobriram.",
      "peso": 1
    },
    {
      "texto": "obtenha 350 patacas por performances/ vendas que você realizou.",
      "peso": 1
    },
    {
      "texto": "Realize um feito relevante o suficiente para sair em um jornal. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ganhe uma disputa/ desafio ou campeonato que avalie seus talentos. Deve ser algo com recompensa material ou grande prestígio. Vale por  2 feitos.",
      "peso": 2
    },
    {
      "texto": "Conquiste o interesse de algum nobre ou governador e receba um elogio direto dele.",
      "peso": 1
    },
    {
      "texto": "Conquiste o coração de um oponente.",
      "peso": 1
    },
    {
      "texto": "Acabe com um combate usando seu charme, performance ou plano elaborado.",
      "peso": 1
    },
    {
      "texto": "Não quebre diante da pressão e sustente seus trabalhos/ performances diante de um intenso combate.",
      "peso": 1
    },
    {
      "texto": "Supere seus limites e vença um combate depois de cair em estado de morrendo.",
      "peso": 1
    },
    {
      "texto": "Receba uma grande recompensa por seus atos grandiosos.",
      "peso": 1
    },
    {
      "texto": "Enalteça um aliado e lhe conceda fama, mesmo que temporária. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Seja patrocinado por uma entidade poderosa/ popular da região.",
      "peso": 1
    },
    {
      "texto": "Feche um acordo com um oponente para encerrar um combate ou disputa.",
      "peso": 1
    },
    {
      "texto": "Compre equipamentos/ suprimentos melhores para exercer seu trabalho.",
      "peso": 1
    },
    {
      "texto": "Ganhe os créditos por um feito ou evento que você não fez sozinho.",
      "peso": 1
    },
    {
      "texto": "Prove para todos que você é capaz e vença um combate sozinho.",
      "peso": 1
    },
    {
      "texto": "Conquiste os sonhos que você prometeu para alguém tempos atrás. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Consiga lidar com uma magia que você nunca interagiu antes de primeira.",
      "peso": 1
    },
    {
      "texto": "Aprenda mais técnicas e meios de exercer seus talentos com um indivíduo mais experiente.",
      "peso": 1
    },
    {
      "texto": "Salve um aliado do desespero completo ou da “morte espiritual”.",
      "peso": 1
    },
    {
      "texto": "Faça estudos relevantes para o desenvolvimento do seu talento.",
      "peso": 1
    },
    {
      "texto": "Descubra uma forma anciã ( antes de Yacidia ) ou proibida de exercer seus talentos.",
      "peso": 1
    },
    {
      "texto": "Conquiste os aplausos de uma plateia considerável. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Seja consagrado o melhor em seus talentos de toda a região em que você está.",
      "peso": 1
    }
  ],
  "A paz das águas": [
    {
      "texto": "Faça um descanso longo ou completo perto de um grande corpo d'água da região  ( lagos, rios, mares ) após ter batalhado durante o dia. Lugares repetidos não contam e também é possível descansar dentro de uma piscina, banheira ou similar para subir de nível.",
      "peso": 1
    },
    {
      "texto": "Pesque 1 criatura rara da região.",
      "peso": 1
    },
    {
      "texto": "Enterre ou faça um rito em homenagem a alguém que se foi próximo a um grande corpo d'água. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "mate um inimigo afogado ( pode ser no próprio sangue ou em substâncias não muito convencionais ).",
      "peso": 1
    },
    {
      "texto": "Beba até cair inconsciente ( isso vai te deixar sobre o efeito de ressaca pelo próximo dia inteiro).",
      "peso": 1
    },
    {
      "texto": "Navegue pelo mar ou por um rio para alcançar seu objetivo.",
      "peso": 1
    },
    {
      "texto": "Pesque um peixe grande, cozinhe e coma o prato preparado com ele.",
      "peso": 1
    },
    {
      "texto": "Enfrente um monstro ou criaturas relacionado ao mar, rios, lagos ou pântanos. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Aproveite um momento livre para ir nadar em um rio, lago ou mar para se divertir.",
      "peso": 1
    },
    {
      "texto": "Vença um combate durante uma chuva ou tempestade. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ganhe dinheiro vendendo algo que você cozinhou.",
      "peso": 1
    },
    {
      "texto": "Consuma um prato especial preparado por outro pescador/ marinheiro mais experiente.",
      "peso": 1
    },
    {
      "texto": "Seja o capitão de um grupo viajando em uma embarcação.",
      "peso": 1
    },
    {
      "texto": "Encontre um velho amigo que você não via há anos e divida uma cerveja.",
      "peso": 1
    },
    {
      "texto": "Encontre um tesouro escondido que represente grande riqueza.",
      "peso": 1
    },
    {
      "texto": "Receba um artefato ancião ( antes de yacidia ) como recompensa por uma missão.",
      "peso": 1
    },
    {
      "texto": "Conclua uma missão de exploração de um lugar desconhecido pelo povo.",
      "peso": 1
    },
    {
      "texto": "Ganhe um desafio de jogo de bar enquanto estava bêbado.",
      "peso": 1
    },
    {
      "texto": "Vença um combate enquanto está bêbado. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ajude diretamente um aliado que está enfrentando uma grande fera.",
      "peso": 1
    },
    {
      "texto": "Realize um descanso completo durante uma tempestade.",
      "peso": 1
    },
    {
      "texto": "Conclua uma viagem a um lugar “mítico” e retorne a um lugar seguro.",
      "peso": 1
    },
    {
      "texto": "Conquiste o respeito de uma entidade mística.",
      "peso": 1
    },
    {
      "texto": "Ganhe uma aposta contra um pirata/ marinheiro/ capitão. Vale por 2 feitos.",
      "peso": 2
    }
  ],
  "As correntes do arcano": [
    {
      "texto": "Honre o contrato mesmo podendo desafiá-lo, ou encontre uma brecha nos pedidos do seu patrono.",
      "peso": 1
    },
    {
      "texto": "Descubra os próximos planos de seu patrono para você.",
      "peso": 1
    },
    {
      "texto": "Receba uma benção que te ajude a lidar com seu pacto ou receba uma promoção no acordo.",
      "peso": 1
    },
    {
      "texto": "destrua ou “avacalhe” com um símbolo de seu patrono ( material ou pessoa ) /  proteja ou honre seu patrono de desafiantes",
      "peso": 1
    },
    {
      "texto": "Supere seu patrono quando ele lhe cobrar ou receba sua graça por um grande feito.",
      "peso": 1
    },
    {
      "texto": "Encontre uma brecha no acordo ou explore os benefícios que ele pode te garantir. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Troque de patrono.",
      "peso": 1
    },
    {
      "texto": "Elimine um oponente ou solucione uma situação através do poder de seu patrono.",
      "peso": 1
    },
    {
      "texto": "Mate um oponente direto de seu patrono. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Aprenda mais sobre seu patrono através de alguém com maior conexão com ele.",
      "peso": 1
    },
    {
      "texto": "Salve a vida de seu patrono ou o machuque diretamente.",
      "peso": 1
    },
    {
      "texto": "Seja salvo pela ação direta de seu patrono para protege-lo.",
      "peso": 1
    },
    {
      "texto": "Roube algo importante para seu patrono, ou impeça que ele consiga algum artefato que deseja.",
      "peso": 1
    },
    {
      "texto": "Conquiste uma folga garantida por seu patrono.",
      "peso": 1
    },
    {
      "texto": "Faça um encontro/ reunião com seu patrono para discutir assuntos importantes, ou para descontrair.",
      "peso": 1
    },
    {
      "texto": "Receba um presente simbólico de seu patrono.",
      "peso": 1
    },
    {
      "texto": "Supere o poder de um crente através do poder seu patrono. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Ajude uma outra pessoa a se livrar de um pacto",
      "peso": 1
    },
    {
      "texto": "Convença outra pessoa a fazer um pacto com seu patrono ou servi-lo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Seja protegido por seu patrono por boa vontade dele.",
      "peso": 1
    },
    {
      "texto": "Consiga a façanha de fazer seu patrono te dever um favor. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Vá até o “lar” de seu patrono.",
      "peso": 1
    },
    {
      "texto": "Intimide um oponente anunciando o patrono a quem você serve.",
      "peso": 1
    },
    {
      "texto": "Vença um combate usando apenas poderes mágicos.",
      "peso": 1
    }
  ],
  "O sacrilégio do atormentado": [
    {
      "texto": "Faça o necessário para se manter vivo apesar de sua “condição”/ use-a para matar alguma entidade ou criatura",
      "peso": 1
    },
    {
      "texto": "Caia na tentação do instinto da “condição”, ou supere uma grande tentação. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Descubra mais sobre os limites e especificações da sua “condição”.",
      "peso": 1
    },
    {
      "texto": "Use sua “condição” para salvar um aliado ou sacrifique-se para impedir que um inocente sofra.",
      "peso": 1
    },
    {
      "texto": "Encontre/ entenda melhor  a fonte de sua “condição”.",
      "peso": 1
    },
    {
      "texto": "Encontre um artefato capaz de suprimir a “condição”.",
      "peso": 1
    },
    {
      "texto": "Evolua sua “condição”.",
      "peso": 1
    },
    {
      "texto": "Seja curado da sua “condição”, mesmo que parcialmente.",
      "peso": 1
    },
    {
      "texto": "Conquiste a confiança de um exorcista. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Vença um oponente que esteja tentando te “purificar”. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Alimente-se com o sangue daquele que te “amaldiçoou”/ é a razão de seu tormento. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Enfrente outro ser atormentado como você e vença.",
      "peso": 1
    },
    {
      "texto": "Faça amizade com outro atormentado.",
      "peso": 1
    },
    {
      "texto": "Sucumba a “condição” e consiga retornar a uma “normalidade” depois disso.",
      "peso": 1
    },
    {
      "texto": "Consiga um “remédio” capaz de suprimir ou amplificar as condições de sua “condição”",
      "peso": 1
    },
    {
      "texto": "Descubra um mito ou lenda local sobre você.",
      "peso": 1
    },
    {
      "texto": "Faça 5 vítimas para sustentar o controle sobre a “condição”. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Alimente-se de uma pessoa derrotada por você.",
      "peso": 1
    },
    {
      "texto": "Alimente-se de uma criatura feérica ou consiga sua magia para melhorar/ conter sua “condição”.",
      "peso": 1
    },
    {
      "texto": "Deixe sua marca em um ambiente para marcar território.",
      "peso": 1
    },
    {
      "texto": "Supere um demônio em combate.",
      "peso": 1
    },
    {
      "texto": "Liberte um companheiro de sua maldição / “condição”.",
      "peso": 1
    },
    {
      "texto": "Faça as pazes com aquele que lhe deu sua maldição / “condição”.",
      "peso": 1
    },
    {
      "texto": "Seja abençoado por um crente.",
      "peso": 1
    }
  ],
  "A suprema responsabilidade": [
    {
      "texto": "Saia do seu caminho para salvar / proteger inocentes de malfeitores e/ou criminosos e seja bem sucedido em impedi-los.",
      "peso": 1
    },
    {
      "texto": "Enfrente a injustiça e traga liberdade a escravos / detentos presos injustamente.",
      "peso": 1
    },
    {
      "texto": "Faça um serviço honrado bem sucedido que outros não fizeram por medo. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Traga esperança para aliados concedendo a eles um fator de motivação.",
      "peso": 1
    },
    {
      "texto": "Recupere um item importante que foi roubado de volta a seu verdadeiro dono.",
      "peso": 1
    },
    {
      "texto": "Derrote e prenda 5 super criminosos ou salve a vida de um oponente que não merece a morte.",
      "peso": 1
    },
    {
      "texto": "Prenda um criminoso procurado da região. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Sobreviva ao ataque direto de um grande vilão da região.",
      "peso": 1
    },
    {
      "texto": "Traga criminosos ao bom caminho.",
      "peso": 1
    },
    {
      "texto": "Inspire pessoas mais jovens a fazer o'que é certo/ inspire elas a ser como você.",
      "peso": 1
    },
    {
      "texto": "Vença um combate contra criminosos estando em desvantagem numérica. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Encontre seu grande rival / enfrente seu arqui - inimigo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Seja prestigiado pela população por seus feitos. Vale por 2 feitos",
      "peso": 2
    },
    {
      "texto": "Supere seus limites e realize sucesso crítico para salvar a vida de alguém.",
      "peso": 1
    },
    {
      "texto": "Obtenha um presente como “recompensa” por seus feitos heroicos.",
      "peso": 1
    },
    {
      "texto": "Descubra um mito ou lenda local sobre você.",
      "peso": 1
    },
    {
      "texto": "Vença uma luta de “chefão” sem causar dano.",
      "peso": 1
    },
    {
      "texto": "Faça uma aliança improvável com um oponente em prol de um objetivo maior.",
      "peso": 1
    },
    {
      "texto": "Derrote uma ameaça que tem como alvo uma cidade inteira.",
      "peso": 1
    },
    {
      "texto": "Proteja diretamente crianças de ataques letais.",
      "peso": 1
    },
    {
      "texto": "Traga paz a um inimigo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Supere a tentação da injustiça ou crueldade.",
      "peso": 1
    },
    {
      "texto": "Supere um fator de desespero e se livre dele.",
      "peso": 1
    },
    {
      "texto": "Traga justiça a um herói abatido em atividade.",
      "peso": 1
    }
  ],
  "Ambicioso": [
    {
      "texto": "Você precisa fazer 3 usos bem sucedidos de habilidades de classe durante combates ou realizar um grande feito diretamente relacionado com um dos seus antecedentes.",
      "peso": 1
    },
    {
      "texto": "Realize 2 usos bem sucedidos de “desafiar o mestre” ou enfrentar um oponente com um mesmo antecedente / classe que o seu e vencer.",
      "peso": 1
    },
    {
      "texto": "Receba conhecimento / treinamento de um indivíduo mais proficiente em sua própria classe.",
      "peso": 1
    },
    {
      "texto": "Descubra qual classe geralmente é melhor contra a sua em um confronto e qual classe a sua é geralmente melhor contra.",
      "peso": 1
    },
    {
      "texto": "Supere um oponente da mesma classe ou antecedente que você ( que não seja outro jogador ) em um combate, jogo, aposta ou desafio relacionado a tal classe/ antecedente. Vale por 3 feitos.",
      "peso": 3
    },
    {
      "texto": "Desenvolva sua técnica de assinatura uma vez.",
      "peso": 1
    },
    {
      "texto": "Consiga realizar um ritual em combate.",
      "peso": 1
    },
    {
      "texto": "Torne-se uma referência local em sua classe.",
      "peso": 1
    },
    {
      "texto": "Descubra mais sobre o estilo de vida de um antecedente seu com um indivíduo “mais experiente”.",
      "peso": 1
    },
    {
      "texto": "Vença 2 combates seguidos sem entrar no estado de morrendo. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Jogue um teste com 3 dados bonus.",
      "peso": 1
    },
    {
      "texto": "Realize um crítico extremo com 2 bônus de crítico. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Use 3 fatores de motivação em um único teste.",
      "peso": 1
    },
    {
      "texto": "Ajude diretamente um aliado a concluir um feito de seu legado que vale por 2.",
      "peso": 2
    },
    {
      "texto": "Viaje até um lugar muito relacionado com sua classe.",
      "peso": 1
    },
    {
      "texto": "Descubra um mito ou lenda local sobre você.",
      "peso": 1
    },
    {
      "texto": "Vença uma luta de “chefão” sem causar dano. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Faça uma aliança improvável com um oponente em prol de um objetivo maior.",
      "peso": 1
    },
    {
      "texto": "Supere uma masmorra conquistando um item encantado dela.",
      "peso": 1
    },
    {
      "texto": "Proteja aliados de dano direto oponente fora de combate.",
      "peso": 1
    },
    {
      "texto": "Compre 3 itens de um mesmo mercador com custo total superior a 100 patacas.",
      "peso": 1
    },
    {
      "texto": "Faça 3 usos bem sucedidos de habilidades de função dentro de combate.",
      "peso": 1
    },
    {
      "texto": "Supere um fator de desespero e se livre dele. Vale por 2 feitos.",
      "peso": 2
    },
    {
      "texto": "Receba novidades sobre uma pessoa importante para sua história que você não vê a certo tempo.",
      "peso": 1
    }
  ]
};
tabelasLegado["O segredo por trás da trama"] = tabelasLegado["O segredo da trama"];
