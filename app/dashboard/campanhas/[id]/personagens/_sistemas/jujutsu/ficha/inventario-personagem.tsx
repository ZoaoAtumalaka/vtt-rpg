"use client";
import SimboloItem from "../../../_compartilhado/simbolo-item";
import AlcaItem from "../../../_compartilhado/alca-item";
import { moverVisivel } from "../../../_compartilhado/ordem-itens";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { totalEspacos, validarItensInventario, type ItemInventario } from "../criacao/equipamentos-jujutsu";
import { salvarInventarioPersonagem } from "./inventario-actions";
import { CategoriaItem, CampoDano, RolarDano } from "../../../_compartilhado/dano-arma";
import SaldoDinheiro from "./saldo-dinheiro";
import PainelRecolhivel from "../../../_compartilhado/painel-recolhivel";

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
  dinheiro: { saldo: number; versao: number };
};

const formatar = new Intl.NumberFormat("pt-BR");

function textoDeBusca(valor: string) {
  return valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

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
  campanhaId, personagemId, itens, versao, capacidade, dinheiro,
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
  const [busca, setBusca] = useState("");
  const [abertos, setAbertos] = useState<string[]>([]);
  const [editando, setEditando] = useState<string | null>(null);
  const prefixo = useId();
  const emEnvio = useRef(false);
  const pendente = linhas !== confirmado.linhas;
  const itensValidos = prepararItens(linhas);
  const usados = itensValidos ? totalEspacos(itensValidos) : null;
  const pesado = capacidade !== null && usados !== null && usados > capacidade;
  const termo = textoDeBusca(busca);
  const visiveis = linhas.filter(linha => linha.id === editando || textoDeBusca(linha.nome).includes(termo));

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
    setBusca("");
    setAbertos(atuais => [...atuais, item.id]);
    setEditando(item.id);
    if (!erro?.conflito) setErro(null);
  }

  function removerItem(id: string) {
    setLinhas((atuais) => atuais.filter((linha) => linha.id !== id));
    setAbertos(atuais => atuais.filter(aberto => aberto !== id));
    setEditando(atual => atual === id ? null : atual);
    if (!erro?.conflito) setErro(null);
  }

  function alternarItem(id: string) {
    setAbertos(atuais => atuais.includes(id)
      ? atuais.filter(aberto => aberto !== id)
      : [...atuais, id]);
  }

  return (
    <PainelRecolhivel titulo="Inventário" className="vtt-ficha-inventario">
      <SaldoDinheiro key={`${dinheiro.versao}-${dinheiro.saldo}`} campanhaId={campanhaId} personagemId={personagemId} {...dinheiro} />
      <div className="vtt-inventario-barra">
        <input type="search" aria-label="Filtrar itens" placeholder="Filtrar itens"
          className="vtt-inventario-campo" value={busca} onChange={evento => setBusca(evento.target.value)} />
        <button
          type="button"
          onClick={adicionarItem}
          className="vtt-inventario-adicionar"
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

      {visiveis.length === 0 ? (
        <p className="mt-3">{linhas.length ? "Nenhum item encontrado." : "Nenhum item no inventário."}</p>
      ) : (
        <ul className="vtt-inventario-lista">
          {visiveis.map((linha, indice) => {
            const aberto = abertos.includes(linha.id);
            const emEdicao = editando === linha.id;
            const conteudoId = `${prefixo}-${linha.id}`;
            const nome = linha.nome.trim() || "Item sem nome";
            return (
              <li data-card-item data-categoria-item={linha.categoria || "Equipamento"} key={linha.id} className="vtt-inventario-item" onBlur={evento => {
                if (!evento.currentTarget.contains(evento.relatedTarget)) void salvar();
              }}>
                <AlcaItem nome={nome} indice={indice} total={visiveis.length}
                  mover={(de, para) => setLinhas(moverVisivel(linhas, visiveis, de, para))}/>
                <button type="button" className="vtt-inventario-resumo" aria-expanded={aberto}
                  aria-controls={conteudoId} onClick={() => alternarItem(linha.id)}>
                  <span aria-hidden="true" className="vtt-inventario-seta" />
                  <span>
                    <strong><SimboloItem categoria={linha.categoria || "Equipamento"}/>{nome}</strong>
                    <small>{linha.quantidade || "—"} un. · {linha.espacos || "—"} espaços por unidade</small>
                  </span>
                </button>
                <div id={conteudoId} className="vtt-inventario-detalhes" hidden={!aberto}>
                  {aberto && (
                    <>
                      {emEdicao ? (
                        <div className="vtt-inventario-edicao">
                          <label className="vtt-inventario-largo">Nome
                            <input autoFocus className="vtt-inventario-campo" value={linha.nome}
                              onChange={evento => editarLinha(linha.id, "nome", evento.target.value)} />
                          </label>
                          <CategoriaItem valor={linha.categoria} mudar={v=>editarLinha(linha.id, "categoria", v)}/>
                          {linha.categoria === "Arma" && <CampoDano valor={linha.dano || ""} mudar={v=>editarLinha(linha.id, "dano", v)}/>}
                          <label>Quantidade
                            <input className="vtt-inventario-campo" inputMode="numeric" value={linha.quantidade}
                              onChange={evento => editarLinha(linha.id, "quantidade", evento.target.value)} />
                          </label>
                          <label>Espaços por unidade
                            <input className="vtt-inventario-campo" inputMode="decimal" value={linha.espacos}
                              onChange={evento => editarLinha(linha.id, "espacos", evento.target.value)} />
                          </label>
                          <label className="vtt-inventario-largo">Notas
                            <textarea rows={2} className="vtt-inventario-campo" value={linha.notas}
                              onChange={evento => editarLinha(linha.id, "notas", evento.target.value)} />
                          </label>
                        </div>
                      ) : <p className="vtt-inventario-notas">{linha.notas.trim() || "Sem notas."}</p>}
                      {!emEdicao && <small>{linha.categoria || "Equipamento"}{linha.categoria === "Arma" && linha.dano && " · "+linha.dano}</small>}
                      {!emEdicao && linha.categoria === "Arma" && <RolarDano nome={nome} dano={linha.dano}/>}
                      <div className="vtt-inventario-acoes">
                        <button type="button" aria-label={`Remover ${nome}`} className="text-rose-300"
                          onClick={() => removerItem(linha.id)}>Remover</button>
                        <button type="button" onClick={() => {
                          setEditando(emEdicao ? null : linha.id);
                          if (emEdicao) void salvar();
                        }}>{emEdicao ? "Concluir edição" : "Editar"}</button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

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
    </PainelRecolhivel>
  );
}
