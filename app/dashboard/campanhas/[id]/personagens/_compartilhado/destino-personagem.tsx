"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { alterarDestinoPersonagem } from "./destino-actions";

type Operacao = "matar" | "deletar";
type Props = {
  campanhaId: string;
  personagemId: string;
  nome: string;
  morto: boolean;
};

const classeCampo = "vtt-auth-campo";
const botaoSecundario =
  "min-h-11 rounded-lg border border-[#8b7150] px-4 py-2 font-semibold hover:bg-[#382a19] disabled:opacity-60";
const botaoPerigo =
  "min-h-11 rounded-lg border border-rose-400/60 bg-rose-950 px-4 py-2 font-semibold text-rose-100 hover:bg-rose-900 disabled:opacity-60";

function Confirmacao({
  campanhaId,
  personagemId,
  nome,
  operacao,
  fechar,
}: Omit<Props, "morto"> & { operacao: Operacao; fechar: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [nomeDigitado, setNomeDigitado] = useState("");
  const [campanhaDigitada, setCampanhaDigitada] = useState("");
  const [erro, confirmar, confirmando] = useActionState(
    alterarDestinoPersonagem.bind(null, campanhaId, personagemId),
    "",
  );

  useEffect(() => {
    const dialog = modal.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const deletando = operacao === "deletar";
  const titulo = deletando ? "Deletar personagem" : "Matar personagem";
  const confere = nomeDigitado.trim() === nome.trim() && campanhaDigitada.trim() === campanhaId;

  return (
    <dialog
      ref={modal}
      aria-labelledby="titulo-destino-personagem"
      aria-describedby="efeito-destino-personagem"
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-xl border border-[#8b7150] bg-[#211910] p-5 text-[#f7f2e8] shadow-2xl backdrop:bg-black/75 sm:p-7"
      onClose={fechar}
      onCancel={(evento) => { if (confirmando) evento.preventDefault(); }}
    >
      <h3 id="titulo-destino-personagem" className="text-xl font-bold">{titulo}</h3>
      <p id="efeito-destino-personagem" className="mt-2 text-sm text-[#dfcdb2]">
        {deletando
          ? "A ficha e seu retrato serão excluídos permanentemente."
          : "O personagem sai da lista da campanha e a ficha continua em Meus Personagens."}
      </p>

      <form action={confirmar} aria-busy={confirmando} className="mt-5 grid gap-4">
        <input type="hidden" name="operacao" value={operacao} />

        <div className="grid gap-2">
          <label htmlFor="confirmar-nome">Digite o nome do personagem</label>
          <p id="referencia-nome" className="break-words font-semibold text-[#ffe0a1]">{nome}</p>
          <input
            id="confirmar-nome"
            name="nome"
            aria-describedby="referencia-nome"
            className={classeCampo}
            autoComplete="off"
            spellCheck={false}
            required
            value={nomeDigitado}
            onChange={(evento) => setNomeDigitado(evento.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <label htmlFor="confirmar-campanha">Digite o ID da campanha</label>
          <code id="referencia-campanha" className="break-all text-sm text-[#ffe0a1]">{campanhaId}</code>
          <input
            id="confirmar-campanha"
            name="campanha"
            aria-describedby="referencia-campanha"
            className={classeCampo}
            autoComplete="off"
            spellCheck={false}
            required
            value={campanhaDigitada}
            onChange={(evento) => setCampanhaDigitada(evento.target.value)}
          />
        </div>

        {erro && <p role="alert" className="text-sm text-rose-200">{erro}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={botaoSecundario} disabled={confirmando} onClick={() => modal.current?.close()}>
            Cancelar
          </button>
          <button type="submit" disabled={!confere || confirmando} className={deletando ? botaoPerigo : botaoSecundario}>
            {confirmando ? "Confirmando…" : titulo}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default function DestinoPersonagem(props: Props) {
  const [operacao, setOperacao] = useState<Operacao | null>(null);

  return (
    <section className="mt-6 rounded-xl border border-rose-400/30 bg-[#1d1915] p-4 sm:p-6" aria-labelledby="titulo-acoes-personagem">
      <h2 id="titulo-acoes-personagem" className="text-xl font-bold">Ações do personagem</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {!props.morto && (
          <button type="button" className={botaoSecundario} onClick={() => setOperacao("matar")}>
            Matar personagem
          </button>
        )}
        <button type="button" className={botaoPerigo} onClick={() => setOperacao("deletar")}>
          Deletar personagem
        </button>
      </div>
      {operacao && (
        <Confirmacao {...props} operacao={operacao} fechar={() => setOperacao(null)} />
      )}
    </section>
  );
}
