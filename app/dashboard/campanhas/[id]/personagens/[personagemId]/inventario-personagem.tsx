"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { totalEspacos, validarItensInventario, type ItemInventario } from "../novo/equipamentos-jujutsu";
import { salvarInventarioPersonagem } from "./inventario-actions";

type Linha = Omit<ItemInventario, "quantidade" | "espacos"> & {
  quantidade: string;
  espacos: string;
};

type Props = {
  campanhaId: string;
  personagemId: string;
  itens: ItemInventario[];
  versao: number;
  capacidade: number | null;
};

const classeCampo = "w-full rounded-md border border-zinc-600 bg-zinc-950 p-2 text-white";
const formatar = new Intl.NumberFormat("pt-BR");

function prepararItens(linhas: Linha[]) {
  return validarItensInventario(linhas.map((linha) => ({
    ...linha,
    quantidade: /^\d+$/.test(linha.quantidade.trim()) ? Number(linha.quantidade) : NaN,
    espacos: /^\d+([.,]5|[.,]0)?$/.test(linha.espacos.trim())
      ? Number(linha.espacos.replace(",", "."))
      : NaN,
  })));
}

export default function InventarioPersonagem({
  campanhaId, personagemId, itens, versao, capacidade,
}: Props) {
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    itens.map((item) => ({
      ...item,
      quantidade: String(item.quantidade),
      espacos: String(item.espacos).replace(".", ","),
    })),
  );
  const [confirmado, setConfirmado] = useState(() => ({ linhas, versao }));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<{ texto: string; conflito?: boolean } | null>(null);
  const emEnvio = useRef(false);
  const pendente = linhas !== confirmado.linhas;
  const itensValidos = prepararItens(linhas);
  const usados = itensValidos ? totalEspacos(itensValidos) : null;
  const pesado = capacidade !== null && usados !== null && usados > capacidade;

  const salvar = useCallback(async (tentarNovamente = false) => {
    if (emEnvio.current || !pendente || erro?.conflito || (erro && !tentarNovamente)) return;

    const itensParaSalvar = prepararItens(linhas);
    if (!itensParaSalvar) return;

    emEnvio.current = true;
    setSalvando(true);
    setErro(null);

    try {
      const resultado = await salvarInventarioPersonagem(
        campanhaId, personagemId, confirmado.versao, itensParaSalvar,
      );

      if ("erro" in resultado) {
        setErro({ texto: resultado.erro, conflito: resultado.conflito });
      } else {
        setConfirmado({ linhas, versao: resultado.versao });
      }
    } catch {
      setErro({ texto: "Falha ao salvar o inventário. Tente novamente." });
    } finally {
      emEnvio.current = false;
      setSalvando(false);
    }
  }, [campanhaId, personagemId, confirmado.versao, erro, linhas, pendente]);

  useEffect(() => {
    if (!pendente || salvando || erro || !itensValidos) return;
    const timer = window.setTimeout(() => void salvar(), 500);
    return () => window.clearTimeout(timer);
  }, [pendente, salvando, erro, itensValidos, salvar]);

  useEffect(() => {
    if (!pendente) return;

    const avisar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
      evento.returnValue = "";
    };

    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [pendente]);

  function editarLinha(id: string, campo: Exclude<keyof Linha, "id">, valor: string) {
    setLinhas((atuais) => atuais.map(
      (linha) => (linha.id === id ? { ...linha, [campo]: valor } : linha),
    ));
    if (!erro?.conflito) setErro(null);
  }

  function adicionarItem() {
    const item = {
      id: crypto.randomUUID(), nome: "Novo item", quantidade: "1", espacos: "0", notas: "",
    };
    setLinhas((atuais) => [...atuais, item]);
    if (!erro?.conflito) setErro(null);
  }

  function removerItem(id: string) {
    setLinhas((atuais) => atuais.filter((linha) => linha.id !== id));
    if (!erro?.conflito) setErro(null);
  }

  return (
    <section className="mt-6" aria-labelledby="titulo-inventario">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titulo-inventario" className="text-xl font-bold">Inventário</h2>

        <button
          type="button"
          onClick={adicionarItem}
          className="rounded-md bg-white px-3 py-2 text-sm font-semibold text-black"
        >
          Adicionar item
        </button>
      </div>

      {usados !== null && (
        <p className="mt-2 text-sm" aria-live="polite">
          {formatar.format(usados)}{capacidade !== null && ` / ${formatar.format(capacidade)}`} espaços
          {pesado && (
            <span className="ml-2 text-amber-300">
              Pesado · Desvantagem em testes de Vigor e Agilidade.
            </span>
          )}
        </p>
      )}

      {linhas.length === 0 && <p className="mt-3">Nenhum item no inventário.</p>}

      <div className="mt-3 grid gap-3">
        {linhas.map((linha, indice) => (
          <div
            key={linha.id}
            aria-label={linha.nome || `Item ${indice + 1}`}
            role="group"
            className="grid gap-3 rounded-lg bg-zinc-900/90 p-4 text-white"
            onBlur={(evento) => {
              if (!evento.currentTarget.contains(evento.relatedTarget)) void salvar();
            }}
          >
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <label className="grid gap-1 text-sm">
                Nome
                <input className={classeCampo} value={linha.nome}
                  onChange={(evento) => editarLinha(linha.id, "nome", evento.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                Quantidade
                <input className={classeCampo} inputMode="numeric" value={linha.quantidade}
                  onChange={(evento) => editarLinha(linha.id, "quantidade", evento.target.value)} />
              </label>
              <label className="grid gap-1 text-sm">
                Espaços por unidade
                <input className={classeCampo} inputMode="decimal" value={linha.espacos}
                  onChange={(evento) => editarLinha(linha.id, "espacos", evento.target.value)} />
              </label>
            </div>

            <label className="grid gap-1 text-sm">
              Notas
              <textarea
                rows={2}
                className={classeCampo}
                value={linha.notas}
                onChange={(evento) => editarLinha(linha.id, "notas", evento.target.value)}
              />
            </label>

            <button
              type="button"
              aria-label={`Remover ${linha.nome || `item ${indice + 1}`}`}
              className="justify-self-start text-sm text-rose-300 underline"
              onClick={() => removerItem(linha.id)}
            >
              Remover
            </button>
          </div>
        ))}
      </div>

      <p className="mt-3 text-sm text-zinc-300" role="status">
        {salvando ? "Salvando inventário…"
          : erro ? "Há alterações não salvas."
          : pendente && !itensValidos ? "Informe nome, quantidade inteira a partir de 1 e espaços em passos de 0,5."
          : pendente ? "Alterações pendentes…" : "Inventário salvo."}
      </p>

      {erro && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="text-sm text-amber-300" role="alert">{erro.texto}</p>
          {!erro.conflito && (
            <button type="button" className="text-sm underline" onClick={() => void salvar(true)}>
              Tentar novamente
            </button>
          )}
        </div>
      )}
    </section>
  );
}