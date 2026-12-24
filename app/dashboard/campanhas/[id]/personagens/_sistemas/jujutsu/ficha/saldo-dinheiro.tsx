"use client";

import { useId, useRef, useState } from "react";
import SimboloYacidia from "../../yacidia/simbolo-yacidia";
import { LIMITE_DINHEIRO, dinheiroValido } from "./dinheiro-jujutsu";
import { salvarDinheiroPersonagem } from "./inventario-actions";
import styles from "./saldo-dinheiro.module.css";

export default function SaldoDinheiro({ campanhaId, personagemId, saldo, versao }: {
  campanhaId: string; personagemId: string; saldo: number; versao: number;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const enviando = useRef(false);
  const titulo = useId();
  const [confirmado, setConfirmado] = useState({ saldo, versao });
  const [valor, setValor] = useState(String(saldo));
  const [erro, setErro] = useState("");
  const [conflito, setConflito] = useState(false);
  const [salvando, setSalvando] = useState(false);

  function abrir() {
    setValor(String(confirmado.saldo));
    setErro("");
    setConflito(false);
    dialogo.current?.showModal();
    campo.current?.focus();
  }

  function fechar() {
    dialogo.current?.close();
    botao.current?.focus();
  }

  async function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (enviando.current || conflito) return;
    const novo = /^\d+$/.test(valor.trim()) ? Number(valor) : NaN;
    if (!dinheiroValido(novo)) {
      setErro("Informe um número inteiro entre 0 e 999.999.");
      return;
    }
    if (novo === confirmado.saldo) { fechar(); return; }
    enviando.current = true;
    setSalvando(true);
    setErro("");
    try {
      const resultado = await salvarDinheiroPersonagem(campanhaId, personagemId, confirmado.versao, novo);
      if ("erro" in resultado) {
        setErro(resultado.erro);
        setConflito(Boolean(resultado.conflito));
      } else {
        setConfirmado({ saldo: novo, versao: resultado.versao });
        fechar();
      }
    } catch {
      setErro("Não foi possível salvar o saldo. Tente novamente.");
    } finally {
      enviando.current = false;
      setSalvando(false);
    }
  }

  return <>
    <div className={styles.saldo}>
      <SimboloYacidia nome="patacas" />
      <div><small>Dinheiro</small><strong aria-live="polite">{confirmado.saldo.toLocaleString("pt-BR")}</strong></div>
      <button ref={botao} type="button" className={styles.menu} aria-label="Ajustar dinheiro" title="Ajustar saldo" onClick={abrir}>
        <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg>
      </button>
    </div>
    <dialog ref={dialogo} className={styles.dialogo} aria-labelledby={titulo} onCancel={e => {
      e.preventDefault(); if (!salvando) fechar();
    }}>
      <header><SimboloYacidia nome="patacas" /><h2 id={titulo}>Ajustar dinheiro</h2></header>
      <form onSubmit={salvar}>
        <label>Saldo total
          <input ref={campo} type="number" inputMode="numeric" min={0} max={LIMITE_DINHEIRO} step={1} required
            value={valor} disabled={salvando || conflito} onChange={e => setValor(e.target.value)} />
        </label>
        {erro && <p role="alert" className={styles.erro}>{erro}</p>}
        <div className={styles.acoes}>
          <button type="button" disabled={salvando} onClick={fechar}>Cancelar</button>
          <button type="submit" disabled={salvando || conflito}>{salvando ? "Salvando…" : "Salvar saldo"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
