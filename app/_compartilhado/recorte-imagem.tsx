"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import "./recorte-imagem.css";

type Props = {
  id?: string; name?: string; required?: boolean; disabled?: boolean;
  className?: string; proporcao?: number; limiteMB?: number; rotulo?: string;
  onFile?: (arquivo: File) => void; accept?: string;
};

import { geometriaRecorte } from "./geometria-recorte";

export default function CampoImagem({ id, name, required, disabled, className, proporcao = 1, limiteMB = 12, rotulo = "Ajustar imagem", onFile, accept = "image/jpeg,image/png,image/webp" }: Props) {
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const quadro = useRef<HTMLDivElement>(null);
  const imagem = useRef<HTMLImageElement>(null);
  const aceita = useRef<File | null>(null);
  const arrasto = useRef<{ x:number; y:number; px:number; py:number } | null>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [dim, setDim] = useState({ w:0,h:0 });
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(.5);
  const [y, setY] = useState(.5);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    if (!arquivo || !imagem.current) return;
    const src = URL.createObjectURL(arquivo);
    imagem.current.src = src;
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
    return () => { URL.revokeObjectURL(src); if(d?.open) d.close(); };
  }, [arquivo]);
  function restaurar() {
    if(!input.current) return;
    input.current.value = "";
    if(name && aceita.current) {
      const dt = new DataTransfer();
      dt.items.add(aceita.current);
      input.current.files = dt.files;
    }
  }
  function cancelar() { if(ocupado) return; setArquivo(null); restaurar(); }
  function escolher(f?: File) {
    restaurar();
    if(!f) return;
    setErro("");
    if(!["image/jpeg","image/png","image/webp"].includes(f.type) || f.size > limiteMB * 1024 * 1024) {
      setErro(`Escolha JPG, PNG ou WebP de até ${limiteMB} MB.`); return;
    }
    setDim({w:0,h:0}); setZoom(1); setX(.5); setY(.5); setArquivo(f);
  }
  const geo = dim.w ? geometriaRecorte(dim.w,dim.h,proporcao,zoom,x,y) : null;
  const clamp = (v:number) => Math.max(0,Math.min(1,v));
  function mover(e: PointerEvent<HTMLDivElement>) {
    if (!arrasto.current || !geo || !quadro.current) return;
    const a = arrasto.current;
    const rect = quadro.current.getBoundingClientRect();
    const dx = (dim.w - geo.largura) * rect.width / geo.largura;
    const dy = (dim.h - geo.altura) * rect.height / geo.altura;
    if(dx > 0) setX(clamp(a.x - (e.clientX-a.px)/dx));
    if(dy > 0) setY(clamp(a.y - (e.clientY-a.py)/dy));
  }
  async function confirmar() {
    if(!geo || !imagem.current || ocupado) return;
    setOcupado(true); setErro("");
    try {
      const canvas=document.createElement("canvas");
      const escala=Math.min(1,(proporcao===1?768:1600)/Math.max(geo.largura,geo.altura));
      canvas.width=Math.max(1,Math.round(geo.largura*escala));
      canvas.height=Math.max(1,Math.round(geo.altura*escala));
      const ctx=canvas.getContext("2d");
      if(!ctx) throw Error("Não foi possível recortar no navegador.");
      ctx.drawImage(imagem.current,geo.x,geo.y,geo.largura,geo.altura,0,0,canvas.width,canvas.height);
      const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/webp",.94));
      if(!blob || blob.type!=="image/webp") throw Error("Não foi possível preparar a imagem.");
      const f=new File([blob],"imagem-recortada.webp",{type:blob.type});
      aceita.current=f; restaurar(); onFile?.(f); setArquivo(null);
    } catch(e) { setErro(e instanceof Error?e.message:"Erro no recorte."); }
    finally { setOcupado(false); }
  }
  return <>
    <input ref={input} id={id} name={name} type="file" accept={accept} required={required} disabled={disabled}
      className={["vtt-escolher-imagem", className].filter(Boolean).join(" ")} onChange={e=>escolher(e.currentTarget.files?.[0])}/>
    {!arquivo && erro && <small role="alert" className="vtt-recorte-erro">{erro}</small>}
    {arquivo && createPortal(<dialog className="vtt-recorte-dialogo" ref={dialogo} aria-labelledby={uid} onCancel={e=>{e.preventDefault();cancelar();}}>
      <header><h2 id={uid}>{rotulo}</h2><button type="button" aria-label="Fechar recorte" onClick={cancelar} disabled={ocupado}>×</button></header>
      <p>Arraste a imagem para enquadrar. Use o zoom ou os controles de posição.</p>
      <div className="vtt-recorte-quadro" ref={quadro} style={{"--proporcao":proporcao} as CSSProperties}
        onPointerDown={e=>{if(!geo||ocupado)return;e.currentTarget.setPointerCapture(e.pointerId);arrasto.current={x,y,px:e.clientX,py:e.clientY};}}
        onPointerMove={mover} onPointerUp={()=>arrasto.current=null} onPointerCancel={()=>arrasto.current=null}>
        {/* A prévia usa um blob local como fonte do canvas, sem solicitar a imagem ao servidor. */}
        <picture><img ref={imagem} alt="Prévia do enquadramento" draggable={false}
          onLoad={e=>setDim({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})} onError={()=>setErro("Não foi possível abrir a imagem.")}
          style={geo?{width:`${dim.w/geo.largura*100}%`,height:`${dim.h/geo.altura*100}%`,left:`${-geo.x/geo.largura*100}%`,top:`${-geo.y/geo.altura*100}%`}:{visibility:"hidden"}}/></picture>
      </div>
      <div className="vtt-recorte-controles">
        <label>Zoom <input type="range" min={1} max={4} step={.01} value={zoom} onChange={e=>setZoom(+e.target.value)}/></label>
        <label>Horizontal <input type="range" min={0} max={1} step={.01} value={x} onChange={e=>setX(+e.target.value)} disabled={!geo||geo.largura>=dim.w}/></label>
        <label>Vertical <input type="range" min={0} max={1} step={.01} value={y} onChange={e=>setY(+e.target.value)} disabled={!geo||geo.altura>=dim.h}/></label>
      </div>
      {erro && <p role="alert" className="vtt-recorte-erro">{erro}</p>}
      <footer><button type="button" onClick={cancelar} disabled={ocupado}>Cancelar</button><button type="button" onClick={confirmar} disabled={!geo||ocupado}>{ocupado?"Preparando…":"Confirmar recorte"}</button></footer>
    </dialog>, document.body)}
  </>;
}
