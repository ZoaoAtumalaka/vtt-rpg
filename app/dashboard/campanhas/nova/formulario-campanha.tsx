"use client";

import { useActionState, useRef, useState } from "react";
import { criarCampanha } from "./actions";
import styles from "../[id]/personagens/_sistemas/generico/generico.module.css";
import { sistemasCampanha } from "./sistemas-campanha";

export default function FormularioCampanha() {
  const [mensagem, enviar, criando] = useActionState(criarCampanha, "");
  const [sistemaId, setSistemaId] = useState<string>(sistemasCampanha[0].id);
  const janela = useRef<HTMLDialogElement>(null);
  const sistema = sistemasCampanha.find(({ id }) => id === sistemaId);

  return (
    <form action={enviar} className="vtt-auth-formulario">
      <div className="grid gap-2">
        <label htmlFor="nome">Nome da campanha</label>
        <input id="nome" name="nome" type="text" required className="vtt-auth-campo" />
      </div>

      <div className="grid gap-2">
        <label htmlFor="sistema">Sistema</label>
        <select
          id="sistema"
          name="sistema"
          value={sistemaId}
          onChange={(evento) => { setSistemaId(evento.target.value); if (evento.target.value === "Generico") janela.current?.showModal(); }}
          aria-describedby="sistema-campanha-status"
          className="vtt-auth-campo"
          required
        >
          {sistemasCampanha.map(({ id, nome, disponivel }) => (
            <option key={id} value={id}>
              {nome}{disponivel ? "" : " — Em desenvolvimento"}
            </option>
          ))}
        </select>
        <p id="sistema-campanha-status" role="status" className="text-sm text-[#ffe0a1] empty:hidden">
          {sistema && !sistema.disponivel
            ? `${sistema.nome} ainda está em desenvolvimento. Selecione um sistema disponível para criar a campanha.`
            : ""}
        </p>
      </div>

      <dialog ref={janela} className={styles.dialogo} aria-labelledby="explicacao-generico">
        <header className={styles.modalTopo}><h2 id="explicacao-generico">Crie seu próprio sistema</h2><button type="button" onClick={() => janela.current?.close()}>Fechar ×</button></header>
        <div className={styles.introCorpo}>
          <p>O mestre constrói o modelo de ficha usado por todos os personagens da campanha.</p>
          <ol>
            <li><strong>Monte o modelo.</strong> Adicione retratos, atributos, recursos, abas, inventário e cards nas três colunas.</li>
            <li><strong>Configure os testes.</strong> Escolha os dados, como calcular os resultados e quais campos entram como modificadores.</li>
            <li><strong>Publique a ficha.</strong> O código de convite ficará bloqueado até você salvar e publicar o modelo.</li>
            <li><strong>Jogue.</strong> Os jogadores preenchem a ficha diretamente, com histórico de testes, temas e dados livres.</li>
          </ol>
          <button type="button" className={styles.primario} onClick={() => janela.current?.close()}>Entendi, criar campanha</button>
        </div>
      </dialog>
      <div className="grid gap-2">
        <label htmlFor="sinopse">Sinopse</label>
        <textarea
          id="sinopse"
          name="sinopse"
          rows={4}
          className="vtt-auth-campo resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={criando || !sistema?.disponivel}
        className="vtt-auth-botao"
      >
        {criando ? "Criando campanha…" : "Criar campanha"}
      </button>
      {mensagem && <p role="alert" className="text-sm text-rose-200">{mensagem}</p>}
    </form>
  );
}
