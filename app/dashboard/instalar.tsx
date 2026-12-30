"use client";

import { useEffect, useRef, useState } from "react";
import css from "./dashboard.module.css";

type Convite = Event & {prompt:()=>Promise<void>; userChoice:Promise<{outcome:string}>};

export default function Instalar() {
  const [convite, guardar] = useState<Convite>();
  const [instalado, marcar] = useState(false);
  const guia = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const receber = (e:Event) => { e.preventDefault(); guardar(e as Convite); };
    const concluir = () => { marcar(true); guardar(undefined); };
    window.addEventListener("beforeinstallprompt",receber);
    window.addEventListener("appinstalled",concluir);
    return ()=>{
      window.removeEventListener("beforeinstallprompt",receber);
      window.removeEventListener("appinstalled",concluir);
    };
  },[]);
  if (instalado) return null;
  async function instalar() {
    if (!convite) return guia.current?.showModal();
    guardar(undefined);
    try {
      await convite.prompt();
      if ((await convite.userChoice).outcome === "accepted") marcar(true);
    } catch { guia.current?.showModal(); }
  }
  return <div className={css.instalar}>
    <button type="button" onClick={instalar}>↓ Instalar VTTetas</button>
    <dialog ref={guia} aria-label="Como instalar o VTTetas">
      <h2>VTTetas no seu dispositivo</h2>
      <p>Abra o site publicado em HTTPS. Se o app já estiver instalado, procure VTTetas nos seus aplicativos.</p>
      <p><strong>Windows, Linux ou Android</strong><br/>No Chrome ou Edge, procure a opção de instalar o site no menu do navegador ou na barra de endereço.</p>
      <p><strong>iPhone ou iPad</strong><br/>No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.</p>
      <p>A disponibilidade depende do navegador. É preciso internet para jogar.</p>
      <button type="button" onClick={()=>guia.current?.close()}>Entendi</button>
    </dialog>
  </div>;
}
