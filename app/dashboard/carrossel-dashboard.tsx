"use client";

import Link from "next/link";
import { useState } from "react";
import { arteDashboard, atalhosDashboard } from "./atalhos-dashboard";
import styles from "./dashboard.module.css";

export default function CarrosselDashboard() {
  const [indice, selecionar] = useState(0);
  const destaque = atalhosDashboard[indice];
  const total = atalhosDashboard.length;

  function mover(delta: number) {
    selecionar(atual => (atual + delta + total) % total);
  }

  return (
    <section aria-label="Destaques" aria-roledescription="carrossel">
      <div className={styles.faixaDestaques}>
        <div className={styles.destaqueCentral} aria-live="polite" aria-atomic="true">
          <div key={destaque.href} className={styles.destaque} data-tom={destaque.tom}>
            <span className={styles.fundo} aria-hidden="true" style={{ backgroundImage: arteDashboard(destaque.banner) }} />
            <span className={styles.motivo} aria-hidden="true">{destaque.simbolo}</span>
            <div className={styles.destaqueTexto}>
              <h1>{destaque.chamada}</h1>
              <p>{destaque.descricao}</p>
              <Link href={destaque.href} className={styles.botao}>{destaque.titulo} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>

        {[-1, 1].map(delta => {
          const vizinho = atalhosDashboard[(indice + delta + total) % total];
          return (
            <button type="button" key={delta} className={styles.previaDestaque}
              data-lado={delta} data-tom={vizinho.tom} aria-label={`Mostrar destaque: ${vizinho.titulo}`}
              onClick={() => mover(delta)}>
              <span className={styles.fundo} aria-hidden="true" style={{ backgroundImage: arteDashboard(vizinho.banner) }} />
              <span className={styles.previaSimbolo} aria-hidden="true">{vizinho.simbolo}</span>
              <span className={styles.previaTitulo}>{vizinho.titulo}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.controles}>
        <button type="button" aria-label="Destaque anterior" onClick={() => mover(-1)}>‹</button>
        {atalhosDashboard.map((item, posicao) => (
          <button type="button" key={item.href} aria-label={`Mostrar destaque: ${item.titulo}`}
            aria-pressed={posicao === indice} className={styles.ponto} onClick={() => selecionar(posicao)} />
        ))}
        <button type="button" aria-label="Próximo destaque" onClick={() => mover(1)}>›</button>
      </div>
    </section>
  );
}
