// Preserva a proporção da arte e limita largura/altura e tráfego de Storage.
export async function comprimirArteCampanha(file:File):Promise<File>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>15*1024*1024)throw Error("Escolha JPG, PNG ou WebP de até 15 MB.");
  const img=await createImageBitmap(file);
  try{
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Navegador sem suporte à compressão.");
    for(const largura of [1600,1200,900,640]){
      const escala=Math.min(1,largura/Math.max(img.width,img.height));
      canvas.width=Math.max(1,Math.round(img.width*escala));canvas.height=Math.max(1,Math.round(img.height*escala));
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      for(const q of [.85,.7,.55]){
        const b=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/webp",q));
        if(b?.type==="image/webp"&&b.size<=300*1024)return new File([b],"arte.webp",{type:"image/webp"});
      }
    }
    throw Error("A imagem não coube em 300 KB. Escolha outra.");
  }finally{img.close();}
}
