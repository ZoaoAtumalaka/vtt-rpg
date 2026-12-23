"use client";

import { useEffect, useRef } from "react";
import styles from "./progressao-visual.module.css";

export type RecompensaEvolucao = { nivel: number; pv: number; energia: string; energiaGanho: number };

// Energia procedural: silhuetas escuras, veios ciano e brasas. Sem arquivos de vídeo ou rede.
function ChamasAmaldicoadas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const movimento = window.matchMedia("(prefers-reduced-motion: reduce)");
    let w = 1, h = 1, raf = 0, inicio = 0, ultimo = 0, tempo = 0;
    const sementes = Array.from({ length: 23 }, (_, i) => ({
      x: (i + .5) / 23, fase: i * 2.39996, altura: .50 + ((i * 37) % 101) / 180,
    }));
    function desenhar(t: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const base = h * 1.04;
      for (const {x, fase, altura} of sementes) {
        const borda = Math.pow(Math.abs(x - .5) * 2, 1.5);
        const alto = h * (.22 + borda * .73) * altura * (.92 + .08 * Math.sin(t * 2.8 + fase));
        const cx = x * w;
        const largura = Math.max(24, w / 16) * (.8 + .3 * Math.sin(fase + t));
        const curva = largura * (.8 * Math.sin(t * 2.1 + fase));
        // Cada língua é uma silhueta irregular com versões menores no seu interior.
        for (const [escala, cor, ponta] of [[1, "#01070b", "#031117"], [.76, "#07535e", "#093e49"], [.5, "#159d9f", "#247fa8"], [.28, "#bafeef", "#5ee9e9"]] as const) {
          const a = alto * escala, l = largura * escala, c = curva * escala;
          const y = base - a;
          const grad = ctx.createLinearGradient(cx, base, cx, y);
          grad.addColorStop(0, cor); grad.addColorStop(.43, cor); grad.addColorStop(1, ponta);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx - l * .73, base);
          ctx.bezierCurveTo(cx - l * 1.03 + c * .2, base - a * .29, cx - l * .12 - c * .8, base - a * .56, cx + c, y);
          ctx.bezierCurveTo(cx + c * .35 - l * .22, y + a * .27, cx + l * .78 + c, y + a * .33, cx + l * .44, y + a * .57);
          ctx.bezierCurveTo(cx + l * .19 - c * .8, y + a * .76, cx + l * 1.05, base - a * .12, cx + l * .72, base);
          ctx.closePath(); ctx.fill();
        }
      }
      // Faíscas determinísticas: não há criação de nós a cada frame.
      ctx.fillStyle = "#adfdf2";
      for (let i = 0; i < 55; i++) {
        const fase = ((i * 71) % 113) / 113;
        const p = (fase + t * (.11 + (i % 5) * .012)) % 1;
        const x = ((i * 137.507) % 100) / 100 * w + Math.sin(i + p * 7) * 17;
        const y = h - p * h * .98;
        ctx.globalAlpha = Math.sin(p * Math.PI) * (.25 + (i % 4) * .13);
        ctx.fillRect(x, y, i % 4 === 0 ? 2 : 1, 3 + i % 4);
      }
      ctx.globalAlpha = 1;
    }
    function redimensionar() {
      if (!canvas || !ctx) return;
      w = canvas.clientWidth || 1; h = canvas.clientHeight || 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      desenhar(tempo);
    }
    function quadro(agora: number) {
      inicio ||= agora;
      if (agora - ultimo >= 33) {
        tempo = Math.min(6, (agora - inicio) / 1000);
        desenhar(tempo); ultimo = agora;
      }
      if (tempo < 6 && !movimento.matches) raf = requestAnimationFrame(quadro);
    }
    function iniciar() {
      cancelAnimationFrame(raf);
      if (!movimento.matches) { inicio = 0; ultimo = 0; raf = requestAnimationFrame(quadro); }
      else { tempo = 0; desenhar(0); }
    }
    redimensionar(); iniciar();
    const obs = new ResizeObserver(redimensionar);
    obs.observe(canvas);
    movimento.addEventListener("change", iniciar);
    return () => { cancelAnimationFrame(raf); obs.disconnect(); movimento.removeEventListener("change", iniciar); };
  }, []);
  return <canvas ref={ref} className={styles.chamas} aria-hidden="true" />;
}

export default function CelebracaoEvolucao({ recompensa, fechar }: { recompensa: RecompensaEvolucao; fechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialogo.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog ref={dialogo} className={styles.celebracao} aria-labelledby="jujutsu-nivel-conquistado" onCancel={e => { e.preventDefault(); fechar(); }}>
      <div className={styles.aura} aria-hidden="true" />
      <ChamasAmaldicoadas />
      <div className={styles.vinheta} aria-hidden="true" />
      <div className={styles.conquista}>
        <div className={styles.selo} aria-hidden="true"><span /><span /><span /></div>
        <p className={styles.chamada}>Evolução concluída</p>
        <h2 id="jujutsu-nivel-conquistado">Nível <strong>{recompensa.nivel}</strong></h2>
        <div className={styles.recompensas}>
          <div><span>PV máximo</span><strong>+{recompensa.pv}</strong></div>
          <div><span>{recompensa.energia} máxima</span><strong>+{recompensa.energiaGanho}</strong></div>
        </div>
        <button type="button" className={styles.continuar} onClick={fechar} autoFocus>Continuar aventura <span aria-hidden="true">→</span></button>
      </div>
    </dialog>
  );
}
