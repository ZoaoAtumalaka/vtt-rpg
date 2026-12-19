"use client";

import { useActionState, useState } from "react";

import { salvarHabilidade, type DadosHabilidade } from "./habilidade-actions";

type Props = {
  campanhaId: string;
  personagemId: string;
  habilidade: DadosHabilidade;
  energia: "PE" | "PEA";
};

const campo = "w-full rounded-md border border-zinc-600 bg-zinc-950 p-2 text-white";

function FormularioHabilidade({ campanhaId, personagemId, habilidade, energia, cancelar, confirmar }:
Props & { cancelar: () => void; confirmar: () => void }) {
  const [nome, setNome] = useState(habilidade.evolucao?.nome ?? "");
  const [custo, setCusto] = useState(String(habilidade.evolucao?.custo ?? ""));
  const [descricao, setDescricao] = useState(habilidade.descricao);
  const [erro, editar, salvando] = useActionState(async (_anterior: string, formulario: FormData) => {
    const erro = await salvarHabilidade(campanhaId, personagemId, habilidade, formulario);
    if (!erro) confirmar();
    return erro;
  }, "");

  return (
    <form action={editar} className="mt-3 grid gap-3" aria-busy={salvando}>
      {habilidade.evolucao && (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <label className="grid gap-1 text-sm">
            Nome
            <input className={campo} name="nome" required value={nome}
              onChange={(evento) => setNome(evento.target.value)} />
          </label>
          <label className="grid gap-1 text-sm">
            Custo em {energia}
            <input className={campo} name="custo" type="number" min={0} step={1} required value={custo}
              onChange={(evento) => setCusto(evento.target.value)} />
          </label>
        </div>
      )}
      <label className="grid gap-1 text-sm">
        Descrição
        <textarea className={campo} name="descricao" rows={8} required value={descricao}
          onChange={(evento) => setDescricao(evento.target.value)} />
      </label>
      {erro && <p role="alert" className="text-sm text-amber-300">{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="vtt-inicio-botao" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar habilidade"}
        </button>
        <button type="button" disabled={salvando} onClick={cancelar}
          className="vtt-ficha-acao-secundaria">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export default function HabilidadeEditavel({ campanhaId, personagemId, habilidade, energia }: Props) {
  const [edicao, setEdicao] = useState<DadosHabilidade | null>(null);
  const [salvo, setSalvo] = useState(false);
  const expansao = habilidade.evolucao;

  function abrirEdicao() {
    setEdicao(habilidade);
    setSalvo(false);
  }

  return (
    <article className="vtt-ficha-item">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div>
          <h3 className="font-semibold">{expansao?.nome || "Habilidades iniciais"}</h3>
          {expansao && (
            <p className="text-sm text-zinc-300">
              Nível {expansao.indice + 2} · Expansão {expansao.tipo} · {expansao.custo} {energia}
              {expansao.modificador && ` · ${expansao.modificador}`}
            </p>
          )}
        </div>
        <button type="button" onClick={abrirEdicao} disabled={Boolean(edicao)}
          className="min-h-11 rounded-md border border-white/25 px-2 text-xs font-semibold hover:border-current focus-visible:outline-2 disabled:opacity-50">
          Editar Habilidade
        </button>
      </header>

      {edicao ? (
        <FormularioHabilidade
          campanhaId={campanhaId}
          personagemId={personagemId}
          habilidade={edicao}
          energia={energia}
          cancelar={() => setEdicao(null)}
          confirmar={() => {
            setEdicao(null);
            setSalvo(true);
          }}
        />
      ) : (
        <p className="mt-2 whitespace-pre-wrap break-words">
          {habilidade.descricao || "Nenhuma habilidade registrada."}
        </p>
      )}
      {salvo && <p role="status" className="mt-2 text-sm">Habilidade salva.</p>}
    </article>
  );
}
