"use client";

import { useActionState, useId, useRef, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import { camposDetalhes } from "./dados";
import styles from "./diario-personagem.module.css";

type Campo = typeof camposDetalhes[number];

function Seta({ esquerda = false }: { esquerda?: boolean }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {esquerda ? <path d="M19 12H5m6-6-6 6 6 6"/> : <path d="M5 12h14m-6-6 6 6-6 6"/>}
  </svg>;
}

export default function EditarDetalhes({ campanhaId, personagemId, versao, ficha, editavel }: {
  campanhaId: string; personagemId: string; versao: string; ficha: Record<string, string>; editavel: boolean;
}) {
  const [erro, salvar, pendente] = useActionState(salvarFichaYacidia.bind(null, campanhaId, personagemId), null);
  const estante = useRef<HTMLDivElement>(null);
  const historia = useRef<HTMLTextAreaElement>(null);
  const prefixo = useId();
  const [rascunho, setRascunho] = useState(() => Object.fromEntries(camposDetalhes.map(campo => [campo, ficha[campo] || ""])));
  const [pagina, setPagina] = useState<0 | 1>(0);
  const [virada, setVirada] = useState(0);
  const [direcao, setDirecao] = useState<"avancar" | "voltar">("avancar");
  const [erroLocal, setErroLocal] = useState("");

  function virar(destino: 0 | 1) {
    if (destino === pagina) return;
    setDirecao(destino > pagina ? "avancar" : "voltar");
    setPagina(destino);
    setVirada(atual => atual + 1);
    const livro = estante.current;
    if (livro && livro.clientWidth <= 624) livro.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function validar(evento: FormEvent<HTMLFormElement>) {
    if (!editavel || pendente) { evento.preventDefault(); return; }
    // História é obrigatória em Yacidia, inclusive quando a primeira dupla está oculta.
    if (!rascunho.História.trim()) {
      evento.preventDefault();
      setErroLocal("Preencha a história do personagem.");
      virar(0);
      requestAnimationFrame(() => historia.current?.focus());
      return;
    }
    setErroLocal("");
  }

  function campo(nome: Campo) {
    const id = `${prefixo}-${camposDetalhes.indexOf(nome)}`;
    const curto = nome === "Anotações gerais" || nome === "Aliados";
    return <div className={styles.campo}>
      <label htmlFor={id}>{nome}</label>
      <textarea
        id={id}
        ref={nome === "História" ? historia : undefined}
        name={nome}
        value={rascunho[nome]}
        placeholder={editavel ? "Escreva aqui…" : "Ainda não preenchido."}
        onChange={e => {
          setRascunho(atual => ({ ...atual, [nome]: e.target.value }));
          if (nome === "História") setErroLocal("");
        }}
        rows={curto ? 5 : 12}
        maxLength={4000}
        required={editavel && nome === "História"}
        aria-invalid={nome === "História" && !!erroLocal}
        readOnly={!editavel || pendente}
      />
    </div>;
  }

  return (
    <form action={editavel ? salvar : undefined} onSubmit={validar} noValidate className={styles.formulario} aria-busy={pendente}>
      <input type="hidden" name="edicao" value="detalhes" />
      <input type="hidden" name="versao" value={versao} />
      <div ref={estante} className={styles.estante}>
        <div className={styles.livro}>
          {/* As duas duplas ficam montadas. Todos os cinco textos são enviados juntos. */}
          <div className={styles.dupla} hidden={pagina !== 0}>
            <section className={`${styles.pagina} ${styles.esquerda}`}>
              {campo("História")}
              <span className={styles.numero} aria-hidden="true">1</span>
            </section>
            <section className={`${styles.pagina} ${styles.direita}`}>
              {campo("Personalidade")}
              <span className={styles.numero} aria-hidden="true">2</span>
            </section>
          </div>
          <div className={styles.dupla} hidden={pagina !== 1}>
            <section className={`${styles.pagina} ${styles.esquerda}`}>
              {campo("Aparência")}
              <span className={styles.numero} aria-hidden="true">3</span>
            </section>
            <section className={`${styles.pagina} ${styles.direita} ${styles.dividida}`}>
              {campo("Anotações gerais")}
              {campo("Aliados")}
              <span className={styles.numero} aria-hidden="true">4</span>
            </section>
          </div>
          {virada > 0 && <div key={virada} className={styles.folha} data-direcao={direcao} aria-hidden="true" />}
        </div>
        <nav className={styles.navegacao} aria-label="Páginas do diário">
          <button type="button" aria-label="Páginas anteriores" disabled={pagina === 0} onClick={() => virar(0)}><Seta esquerda /></button>
          <span aria-live="polite">{pagina === 0 ? "1–2" : "3–4"} / 4</span>
          <button type="button" aria-label="Próximas páginas" disabled={pagina === 1} onClick={() => virar(1)}><Seta /></button>
        </nav>
      </div>
      {(erroLocal || erro) && <p role="alert" className={styles.erro}>{erroLocal || erro}</p>}
      {editavel && <button type="submit" disabled={pendente} className={styles.salvar}>{pendente ? "Salvando…" : "Salvar detalhes"}</button>}
    </form>
  );
}
