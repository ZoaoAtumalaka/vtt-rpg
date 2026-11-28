import { ladoMaximoRetrato, limiteRetrato } from "./retrato-personagem";

const formatosAceitos = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function comprimirRetrato(original: File): Promise<File> {
  if (!formatosAceitos.has(original.type)) {
    throw new Error("Escolha uma imagem JPG, PNG ou WebP.");
  }

  if (original.size > 12 * 1024 * 1024) {
    throw new Error("Escolha uma imagem de até 12 MB.");
  }

  const imagem = await createImageBitmap(original).catch(() => {
    throw new Error("Não foi possível abrir essa imagem.");
  });

  try {
    const canvas = document.createElement("canvas");
    const contexto = canvas.getContext("2d");
    if (!contexto) throw new Error("O navegador não conseguiu preparar o retrato.");

    const ladoOriginal = Math.min(imagem.width, imagem.height);
    const x = (imagem.width - ladoOriginal) / 2;
    const y = (imagem.height - ladoOriginal) / 2;

    for (const tamanho of [ladoMaximoRetrato, 384, 256]) {
      const lado = Math.min(tamanho, ladoOriginal);
      canvas.width = lado;
      canvas.height = lado;

      contexto.drawImage(imagem, x, y, ladoOriginal, ladoOriginal, 0, 0, lado, lado);

      for (const qualidade of [0.88, 0.75, 0.6]) {
        const blob = await new Promise<Blob | null>((resolver) => {
          canvas.toBlob(resolver, "image/webp", qualidade);
        });

        if (!blob || blob.type !== "image/webp") {
          throw new Error("O navegador não conseguiu converter a imagem para WebP.");
        }

        if (blob.size <= limiteRetrato) {
          return new File([blob], "retrato.webp", { type: "image/webp" });
        }
      }
    }

    throw new Error("Essa imagem não coube em 100 KB. Tente outra.");
  } finally {
    imagem.close();
  }
}
