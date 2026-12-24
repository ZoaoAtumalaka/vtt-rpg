// A janela de recorte é definida no espaço original da imagem, não nos pixels da tela.
export function geometriaRecorte(w: number, h: number, proporcao: number, zoom: number, x: number, y: number) {
  const largura = Math.min(w, h * proporcao) / zoom;
  const altura = largura / proporcao;
  return { largura, altura, x: (w - largura) * x, y: (h - altura) * y };
}

