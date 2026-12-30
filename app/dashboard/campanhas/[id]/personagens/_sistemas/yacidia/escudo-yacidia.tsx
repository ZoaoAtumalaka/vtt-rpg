import type { ReactNode } from "react";

function Secao({titulo,children}:{titulo:string;children:ReactNode}) {
  return <details><summary>{titulo}</summary><div className="vtt-escudo-regras">{children}</div></details>;
}
function Tabela({colunas,linhas}:{colunas:string[];linhas:string[][]}) {
  return <table><thead><tr>{colunas.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{linhas.map((l,i)=><tr key={i}>{l.map((c,j)=><td key={j}>{c}</td>)}</tr>)}</tbody></table>;
}
export default function EscudoYacidia() {
  return <section className="vtt-painel-mestre-cartao vtt-escudo-mestre" aria-labelledby="escudo-mestre-titulo">
    <h2 id="escudo-mestre-titulo">Escudo do Mestre</h2><p className="vtt-painel-mestre-legenda">Yacidia RPG · Regras de referência</p>
    {[...new Set(paginasYacidia.map(p => p.grupo))].map(grupo => (
        <Secao key={grupo} titulo={grupo}>
          {paginasYacidia.filter(p => p.grupo === grupo).map(p => (
            <div key={p.titulo}>{p.titulo !== grupo && <h3>{p.titulo}</h3>}{p.conteudo}</div>
          ))}
        </Secao>
      ))}
  </section>;
}

export const paginasYacidia = [
  { grupo: "Atributos, testes e maestria", titulo: "Atributos, testes e maestria", conteudo: <>
      <p><strong>1d20 + modificador + dado de maestria.</strong> Modificador = (base − 10) ÷ 2, arredondado para baixo.</p>
      <p>Maestrias: sem treino → d4 → d6 → d8 → d10 → d12. Duas perícias diferentes por nível. Vantagem/desvantagem: role todo o teste duas vezes, escolha o maior/menor.</p>
      <Tabela colunas={["Teste","DT recomendada"]} linhas={[["Geral","10–15"],["Sobrevivência","12–18"],["Exploração / investigação","16–22"],["Charme","14–22"]]}/>
      <p>Risco direto aumenta a DT em +5. Iniciativa é o modificador de Agilidade.</p>
      <p>Forçar teste físico: vantagem extra após falha, uma vez por cena; sucesso não é crítico, falha é desastre.</p>
    </> },
  { grupo: "Críticos e desastres", titulo: "Críticos e desastres", conteudo: <>
      <p>20 natural: crítico. Gaste dados bônus cuja soma corresponda à recompensa; cada dado só pode ser usado uma vez.</p>
      <Tabela colunas={["Soma","Recompensa"]} linhas={[["4","Vantagem no próximo teste"],["6","Dobro de modificadores ou dados no próximo teste/dano"],["8","+3 motivação (só sem técnica)"],["10","Cura 4d10 de Vida"],["12","Milagre"]]}/>
      <p>1 natural: desastre; cada dado bônus com resultado 1 pode agravar.</p>
      <Tabela colunas={["Dado","Agravação"]} linhas={[["d4","Desvantagem no próximo teste"],["d6","Sem modificadores no próximo teste/dano"],["d8","+1 desespero (só sem técnica)"],["d10","Aleijamento/incapacitação"],["d12","Desastre catastrófico"]]}/>
    </> },
  { grupo: "Motivação e desespero", titulo: "Motivação e desespero", conteudo: <>
      <p>Exclusivos de personagens sem técnica de assinatura, incluindo usuários de item encantado.</p>
      <p>Motivação: gaste antes do teste para ganhar 1d8 por fator. Acumula entre sessões.</p>
      <p>Desespero advém de trauma ou teste de sanidade (Resiliência). O mestre gasta 1 (desvantagem), 2 (falha) ou 3 (desastre) no teste escolhido. Dois fatores de motivação removem um de desespero.</p>
    </> },
  { grupo: "Vida e progressão", titulo: "Vida e progressão", conteudo: <>
      <p>Vida por nível: dados raciais + bônus de classe + modificador de Resiliência. Tanque recebe +1d12 por nível. Sem técnica ou elfo negro: dobro dos dados raciais de Vida; dano físico por nível dobrado.</p>
      <p>Nível 1: apenas meta de função. A partir do nível 2: 3 feitos para subir, +2 a cada nível posterior. Feitos de peso 2 ou 3 só uma vez por nível; um mesmo feito só uma vez por sessão. Um nível por sessão.</p>
      <Tabela colunas={["Função","Meta no nível 1"]} linhas={[["Combatente","20 de dano ou 2 oponentes"],["Tanque","Proteger aliado de 10 de dano"],["Suporte","Curar/mitigar 10 ou salvar aliado"]]}/>
      <p>Aumente metas numéricas em 50% por nível, arredondando para baixo. Nível máximo 10; multiclasse decidida no nível 3, teto de 5 por classe. Desafiar o mestre no 3, Distorcer as regras no 7, habilidades de função no 2 e 6 (ou aprimorada no 2 da segunda classe).</p>
    </> },
  { grupo: "Brasa, magia e conjuração", titulo: "Brasa, magia e conjuração", conteudo: <>
      <p>Conjuração usa Mente/Poder com Arcanismo, Espiritualidade (Religião nas regras) ou Elementalismo. DT para resistir = 10 + modificador + metade do dado de maestria máximo.</p>
      <Tabela colunas={["Brasa máxima","Ranque","Bônus conjuração"]} linhas={[["1–100","Baixo","+1"],["101–300","Intermediário","+2"],["301–800","Alto","+3"],["801–6400","Superior","+4"],["6401+","Lendário","+5 e vantagem"]]}/>
      <p>Na criação, limite superior; custos de usos são valores fixos calculados a partir da Brasa inicial. Elfo branco paga metade e tem vantagem em magia. Sem técnica tem 1 Brasa; elfo negro tem 0. Condição passiva ganha +1 conjuração a cada dois níveis.</p>
      <p>Rituais, pactos, encantamentos, milagres e magia selvagem devem ser arbitrados conforme requisitos e contexto.</p>
    </> },
  { grupo: "Equipamentos e Patacas", titulo: "Equipamentos e Patacas", conteudo: <>
      <Tabela colunas={["Armadura","Durabilidade","Armadura típica","Dado"]} linhas={[["Leve","3","6","d4"],["Média","5","10","d6"],["Pesada","7","15","d8"]]}/>
      <p>Armadura perde durabilidade ao sofrer dano cortante/concussivo igual ou superior à sua proteção; quebra ao zerar. Armas treinadas usam 100% do dano físico; não treinadas: pequenas 25%, médias 50%, grandes 75%, de fogo 66%.</p>
      <Tabela colunas={["Item","Patacas"]} linhas={[["Armadura leve","10–20"],["Armadura média","20–35"],["Armadura pesada","35–50"],["Escudo","20–35"],["Poção pequena","30–40"],["Poção média","40–50"],["Poção grande","50–75"]]}/>
    </> },
  { grupo: "Descanso e recuperação (referência)", titulo: "Descanso e recuperação (referência)", conteudo: <>
      <p>Incompleto (4h): recupera 25% de Brasa. Longo (8h): nível em d4 de Vida e 50% de Brasa. Completo (8h com alimentação e água): 50% de Vida e 100% de Brasa. Reduza exaustão conforme o descanso.</p>
    </> },
  { grupo: "Combate (somente consulta)", titulo: "Combate (somente consulta)", conteudo: <>
      <p>Armadura e resistência mágica reduzem dano físico e mágico respectivamente. Escudos absorvem dano antes da Vida. Ataques, bloqueios, reações, condições e iniciativa de combate são resolvidos pelo mestre; não automatizados nesta versão.</p>
    </> },
];
