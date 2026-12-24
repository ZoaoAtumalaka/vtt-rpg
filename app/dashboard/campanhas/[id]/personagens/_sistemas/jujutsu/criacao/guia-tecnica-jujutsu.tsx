import { talentosDaTecnica, type ValoresTecnica } from "./atributos-tecnica-jujutsu";

const efeitosBase = [
  "Ataque simples · 1 PEA · 1 ação · 1d8 de dano",
  "Condição · a partir de 2 PEA · 1 ação",
  "Buff · 2 PEA · 1 ação",
  "Cura · 2 PEA por 1d6 em aliado ou 1d8 em si · 1 ação",
  "Passiva · custo variável no PEA máximo",
];

const modificadores = [
  "+1 PEA · Subir um dado de dano, ex. d8 → d10",
  "+2 PEA · Área, raio de 3–6 m",
  "+1 PEA · Ataque à distância, até 15 m",
  "+2 PEA · Condição ou buff por 4 rodadas",
  "+2 PEA · Acrescentar condição a um ataque",
];

function Referencias({ itens }: { itens: readonly string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {itens.map((item) => (
        <li key={item} className="vtt-guia-referencia rounded-md bg-zinc-800 px-2 py-1 text-sm text-zinc-100">
          {item}
        </li>
      ))}
    </ul>
  );
}

export function GuiaHabilidades({
  limite,
  energiaPositiva,
}: {
  limite: number;
  energiaPositiva: number;
}) {
  return (
    <div className="grid gap-3 rounded-lg bg-zinc-900/90 p-4 text-sm text-zinc-100">
      <p>
        No nível 1, esta ficha pode começar com{" "}
        {limite === 1 ? "1 habilidade" : "2 habilidades (Herdeiro)"}.
        Cada habilidade pode custar até <strong>5 PEA</strong>. O limite de habilidades sobe
        em 1 a cada nível par e o teto de custo sobe 2 PEA a cada dois níveis.
      </p>

      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <strong>Escolha um efeito base</strong> que venha do conceito da sua técnica.
          Um ataque simples usa Luta ou uma perícia que faça sentido. Um buff dá
          Vantagem no próximo teste ou +3 numa defesa até o fim do seu turno.
          Cura exige Energia Positiva +1. Nesta ficha, Energia Positiva está em {energiaPositiva > 0 ? `+${energiaPositiva}` : energiaPositiva}.
          Uma passiva tem custo definido com o mestre e compromete PEA máximo.
        </li>
        <li>
          <strong>Some o custo base e os modificadores em PEA.</strong> Um ataque de 1 PEA
          com alcance de 15 m (+1), dano aumentado para 1d10 (+1) e condição (+2)
          custa <strong>5 PEA e 1 ação</strong>.
        </li>
        <li>
          <strong>Escreva a regra inteira.</strong> Registre nome, ações ou reação, custo em PEA,
          alcance, alvo, teste, DT, dano ou efeito, duração e como o alvo resiste.
          Para uma condição, use DT = 10 + bônus do atributo escolhido e teste de
          Fortitude ou Vontade para resistir. Em dano em área, Reflexos pode reduzir
          o dano à metade.
        </li>
      </ol>

      <div>
        <h3 className="font-semibold">Efeitos base</h3>
        <Referencias itens={efeitosBase} />
      </div>
      <div>
        <h3 className="font-semibold">Modificadores</h3>
        <Referencias itens={modificadores} />
      </div>
    </div>
  );
}

export function GuiaVotos({ limite }: { limite: number }) {
  return (
    <div className="grid gap-3 rounded-lg bg-zinc-900/90 p-4 text-sm text-zinc-100">
      <p>
        Um Voto Vinculativo é um pacto consigo mesmo ou com outras pessoas.
        Escreva <strong>o que você aceita restringir e o que ganha em troca</strong>.
        Jogador e mestre combinam se o pacto é simples ou elaborado.
      </p>
      <p>
        Ao firmar o voto, desconte o custo do <strong>PEA máximo e atual</strong>.
        Se quebrar o voto, recupere o PEA máximo comprometido, mantenha o PEA atual
        e perca 1 Ponto de Determinação.
      </p>
      <p>
        Para cada voto, registre o nome, as partes, a restrição, o benefício, o custo
        e o que conta como quebra. Exemplo: gastar 3 ações explicando a técnica
        para ganhar +3 nos testes dela até o fim do combate.
      </p>
      <Referencias itens={["Simples · 3 PEA", "Elaborado · 6 PEA", `Até ${limite} votos ativos`]} />
    </div>
  );
}

export function TalentosDaTecnica({ valores }: { valores: ValoresTecnica }) {
  const talentos = talentosDaTecnica(valores);
  return (
    <section className="mt-4">
      <h3 className="font-semibold">Talentos da técnica</h3>
      {talentos.length ? (
        <ul className="mt-2 grid gap-2">
          {talentos.map(({ atributo, minimo, nome, descricao }) => (
            <li key={`${atributo}-${minimo}`} className="rounded-lg bg-zinc-900/90 p-3 text-zinc-100">
              <p className="font-semibold">{nome}</p>
              <p className="text-sm text-zinc-300">{atributo}</p>
              <p>{descricao}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm">Os talentos aparecem quando um atributo final chega a +1.</p>
      )}
    </section>
  );
}