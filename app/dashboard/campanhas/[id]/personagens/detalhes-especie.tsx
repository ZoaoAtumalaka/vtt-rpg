import type { especies } from "./novo/especies-jujutsu";

type Props = {
  especie: (typeof especies)[number];
};

export default function DetalhesEspecie({ especie }: Props) {
  return (
    <div className="grid gap-4 rounded-lg bg-zinc-900/90 p-4 text-white">
      <div>
        <h3 className="font-bold">{especie.nome}</h3>
        <p className="mt-1">{especie.descricao}</p>
        <p className="mt-2">
          PV base: <strong>{especie.pvBase}</strong> · PEA base:{" "}
          <strong>{especie.peaBase}</strong>
        </p>
      </div>

      <div>
        <h4 className="font-semibold">Habilidades da espécie</h4>

        {especie.habilidades.map((habilidade) => (
          <div key={habilidade.nome} className="mt-3">
            <h5 className="font-semibold">{habilidade.nome}</h5>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-zinc-200">
              {habilidade.regras.map((regra) => (
                <li key={regra}>{regra}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}