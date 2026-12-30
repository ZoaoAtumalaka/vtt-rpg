export type Registro = {
  id: string;
  nome: string;
  usuarioId?: string;
  foto?: string | null;
  tipo?: string;
  vida?: number;
  vidaMax?: number;
  defesa?: number;
};

export async function retrato(registro: Registro): Promise<Blob> {
  if (registro.foto) {
    const r = await fetch(registro.foto);
    if (r.ok) return r.blob();
  }
  const tela = document.createElement("canvas");
  tela.width = tela.height = 256;
  const ctx = tela.getContext("2d")!;
  const cor = registro.usuarioId ? "#94d4ff" : registro.tipo === "Inimigo" ? "#ff9382" : "#efc174";
  ctx.fillStyle = "#211d20";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = cor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 115, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = cor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 92px system-ui";
  const iniciais = registro.nome.trim().split(/\s+/).slice(0, 2).map(s => s[0]).join("");
  ctx.fillText(iniciais.toUpperCase(), 128, 132, 190);
  return new Promise((resolve, reject) => tela.toBlob(b => b ? resolve(b) : reject(), "image/webp", .92));
}
