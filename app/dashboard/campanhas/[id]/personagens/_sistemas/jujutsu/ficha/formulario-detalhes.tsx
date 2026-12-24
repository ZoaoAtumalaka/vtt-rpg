"use client";

import { useActionState, useRef, useState } from "react";
import { editarDetalhesPersonagem } from "../criacao/actions";
import { camposDetalhes, type CampoDetalhe, type DetalhesPersonagem } from "../criacao/detalhes-personagem";
import styles from "./diario-personagem.module.css";

type Props = {
  campanhaId: string;
  personagemId: string;
  versao: number;
  detalhes: DetalhesPersonagem;
};

function Seta({ esquerda = false }: { esquerda?: boolean }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {esquerda ? <path d="M19 12H5m6-6-6 6 6 6"/> : <path d="M5 12h14m-6-6 6 6-6 6"/>}
  </svg>;
}

export default function FormularioDetalhes({ campanhaId, personagemId, versao, detalhes }: Props) {
  const [erro, salvar, salvando] = useActionState(
    editarDetalhesPersonagem.bind(null, campanhaId, personagemId),
    "",
  );
  const estante = useRef<HTMLDivElement>(null);
  const [rascunho, setRascunho] = useState(detalhes);
  const [pagina, setPagina] = useState<0 | 1>(0);
  const [virada, setVirada] = useState(0);
  const [direcao, setDirecao] = useState<"avancar" | "voltar">("avancar");

  function virar(destino: 0 | 1) {
    if (destino === pagina) return;
    setDirecao(destino > pagina ? "avancar" : "voltar");
    setPagina(destino); // A próxima dupla aparece imediatamente; o efeito é apenas visual.
    setVirada(atual => atual + 1);
    // Nas páginas empilhadas, a seta fica abaixo do livro: mostre o início da nova dupla.
    const livro = estante.current;
    if (livro && livro.clientWidth <= 624) livro.scrollIntoView({ block: "start", behavior: "instant" });
  }

  function campo(id: CampoDetalhe) {
    const nome = camposDetalhes.find(c => c.id === id)!.nome;
    return (
      <div className={styles.campo}>
        <label htmlFor={`detalhe-${id}`}>{nome}</label>
        {id === "aliados" && (
          <details className={styles.regras}>
            <summary>Como funcionam os Aliados</summary>
            <ul>
              <li>Registre nome, Apoio, Habilidade e Complicação de cada aliado. Ele atua através do feiticeiro que acompanha e usa o custo descrito na Habilidade.</li>
              <li>Na primeira exposição à Complicação em cada cena, role 1d6. Com 1 ou 2, o aliado fica Incapacitado até o fim da cena e perde Apoio e Habilidade nesse período.</li>
            </ul>
          </details>
        )}
        <textarea
          id={`detalhe-${id}`}
          name={`detalhe-${id}`}
          placeholder={id === "aliados" ? "Nome, Apoio, Habilidade e Complicação…" : "Escreva aqui…"}
          value={rascunho[id]}
          onChange={e => setRascunho(atual => ({ ...atual, [id]: e.target.value }))}
          rows={id === "anotacoes" || id === "aliados" ? 5 : 12}
          readOnly={salvando}
        />
      </div>
    );
  }

  return (
    <form action={salvar} className={styles.formulario} aria-busy={salvando}>
      <input type="hidden" name="versaoFichaFeiticeiro" value={versao} />
      <div ref={estante} className={styles.estante}>
        <div className={styles.livro}>
          {/* Ocultar, nunca desmontar: o formulário envia todos os cinco textos, mesmo os da outra dupla. */}
          <div className={styles.dupla} hidden={pagina !== 0}>
            <section className={`${styles.pagina} ${styles.esquerda}`}>
              {campo("historia")}
              <span className={styles.numero} aria-hidden="true">1</span>
            </section>
            <section className={`${styles.pagina} ${styles.direita}`}>
              {campo("personalidade")}
              <span className={styles.numero} aria-hidden="true">2</span>
            </section>
          </div>
          <div className={styles.dupla} hidden={pagina !== 1}>
            <section className={`${styles.pagina} ${styles.esquerda}`}>
              {campo("aparencia")}
              <span className={styles.numero} aria-hidden="true">3</span>
            </section>
            <section className={`${styles.pagina} ${styles.direita} ${styles.dividida}`}>
              {campo("anotacoes")}
              {campo("aliados")}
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
      {erro && <p role="alert" className={styles.erro}>{erro}</p>}
      <button type="submit" disabled={salvando} className={styles.salvar}>{salvando ? "Salvando…" : "Salvar detalhes"}</button>
    </form>
  );
}
