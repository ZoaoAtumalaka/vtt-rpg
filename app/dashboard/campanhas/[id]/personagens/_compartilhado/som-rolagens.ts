const caminhoRolagem = "/sons/rolagem-dado.mp3";
let audio: AudioContext | undefined;
let arquivo: Promise<ArrayBuffer | null> | undefined;
let amostra: Promise<AudioBuffer | null> | undefined;

export function prepararSomRolagem() {
  arquivo ??= fetch(caminhoRolagem)
    .then(resposta => {
      if (!resposta.ok) throw new Error("Som de rolagem indisponível");
      return resposta.arrayBuffer();
    })
    .catch(() => {
      arquivo = undefined;
      return null;
    });
  return arquivo;
}

function contextoSom() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  return audio;
}

export function desbloquearSomRolagem() {
  try {
    const contexto = contextoSom();
    if (contexto && contexto.state !== "running") void contexto.resume().catch(() => {});
  } catch {
    // A ficha continua funcionando se o navegador bloquear o áudio.
  }
}

export function tocarSomRolagem(inicioMs: number, duracaoMs: number) {
  let cancelado = false;
  let fonte: AudioBufferSourceNode | undefined;

  async function tocar() {
    const contexto = contextoSom();
    if (!contexto || contexto.state !== "running") return;
    amostra ??= prepararSomRolagem()
      .then(bytes => bytes ? contexto.decodeAudioData(bytes.slice(0)) : null)
      .catch(() => null);
    const buffer = await amostra;
    if (!buffer) {
      amostra = undefined;
      return;
    }
    if (cancelado || contexto.state !== "running") return;

    // Encaixa a gravação no fim do lançamento e pula o trecho já passado em eventos atrasados.
    const atraso = (performance.now() - inicioMs - Math.max(0, duracaoMs - buffer.duration * 1000)) / 1000;
    if (atraso >= buffer.duration) return;
    fonte = contexto.createBufferSource();
    const volume = contexto.createGain();
    fonte.buffer = buffer;
    volume.gain.value = .38;
    fonte.connect(volume).connect(contexto.destination);
    fonte.onended = () => {
      fonte?.disconnect();
      volume.disconnect();
      fonte = undefined;
    };
    fonte.start(contexto.currentTime + Math.max(0, -atraso), Math.max(0, atraso));
  }

  void tocar().catch(() => {});
  return () => {
    cancelado = true;
    fonte?.stop();
  };
}
