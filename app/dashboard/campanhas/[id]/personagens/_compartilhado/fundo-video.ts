/**
 * O Next.js pode ocultar a rota com Activity em vez de desmontá-la.
 * O cleanup libera a mídia mesmo quando o elemento continua no DOM.
 * Ao reabrir a ficha, o efeito configura a fonte novamente.
 */
export function conectarVideoFundo(video: HTMLVideoElement, fonte: string,
  documento: Pick<Document, "hidden" | "addEventListener" | "removeEventListener">) {
  video.src = fonte;
  const sincronizar = () => {
    if (documento.hidden) video.pause();
    else void video.play().catch(() => {});
  };
  documento.addEventListener("visibilitychange", sincronizar);
  sincronizar();
  return () => {
    documento.removeEventListener("visibilitychange", sincronizar);
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}
