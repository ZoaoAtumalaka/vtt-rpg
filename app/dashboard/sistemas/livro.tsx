import { isValidElement, useEffect, useRef, useState } from "react";
import { paginasKegare } from "../campanhas/[id]/escudo-mestre";
import { paginasYacidia } from "../campanhas/[id]/personagens/_sistemas/yacidia/escudo-yacidia";
import css from "./livro.module.css";

function texto(no:unknown):string {
  if (Array.isArray(no)) return no.map(texto).join(" ");
  if (isValidElement<{children?:unknown; colunas?:string[]; linhas?:string[][]}>(no))
    return texto([no.props.children,no.props.colunas,no.props.linhas]);
  return typeof no==="string" || typeof no==="number" ? String(no) : "";
}
const normalizar = (s:string) => s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
function indexar(paginas:typeof paginasKegare) {
  return paginas.map((p,i)=>({...p,i,indice:normalizar(texto([p.grupo,p.titulo,p.conteudo]))}));
}
const livros = {Yacidia:indexar(paginasYacidia),Jujutsu:indexar(paginasKegare)};

export default function Livro({sistema,fechar}:{sistema:keyof typeof livros; fechar:()=>void}) {
  const paginas = livros[sistema];
  const chave = "vtt:livro:"+sistema;
  const ref = useRef<HTMLDialogElement>(null);
  const toque = useRef<[number,number] | null>(null);
  const [numero, ir] = useState(()=>{
    try { const n=Number(localStorage.getItem(chave)); return paginas[n] ? n : 0; } catch {return 0;}
  });
  const [busca, buscar] = useState("");
  const [volta, inverter] = useState(false);
  const [indice, mostrar] = useState(false);
  const pagina = paginas[numero];
  const termo = normalizar(busca);
  const [marcadas, marcar] = useState<number[]>(()=>{
    try {
      const lista = JSON.parse(localStorage.getItem(chave+":marcas") || "[]");
      return Array.isArray(lista) ? paginas.filter(p=>lista.includes(p.i)).map(p=>p.i) : [];
    } catch {return [];}
  });
  const [soMarcas, filtrar] = useState(false);
  const marcada = marcadas.includes(numero);
  const resultados = paginas.filter(p=>(!soMarcas || marcadas.includes(p.i)) && p.indice.includes(termo));
  function alternarMarca() {
    const lista = marcada ? marcadas.filter(i=>i!==numero) : [...marcadas,numero];
    marcar(lista);
    try {localStorage.setItem(chave+":marcas",JSON.stringify(lista));} catch {}
  }
  useEffect(()=>{
    const nav=ref.current?.querySelector("nav");
    const item=nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if(nav && item && !termo) item.scrollIntoView({block:"nearest"});
  },[numero,indice,termo,soMarcas]);
  useEffect(()=>{
    const d=ref.current!;
    d.showModal();
    return ()=>d.close();
  },[]);
  function abrir(n:number) {
    if(!paginas[n]) return;
    inverter(n<numero);
    ir(n);
    mostrar(false);
    try {localStorage.setItem(chave,String(n));} catch {}
  }
  return <dialog ref={ref} className={css.livro} data-sistema={sistema} aria-label={"Compêndio de "+(sistema==="Yacidia"?"Yacidia":"Kegare")} onCancel={fechar}
    onKeyDown={e=>{
      e.stopPropagation();
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
      if(e.key==="ArrowRight") abrir(numero+1);
      if(e.key==="ArrowLeft") abrir(numero-1);
    }}>
    <header>
      <svg className={css.selo} viewBox="0 0 40 44" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
        <path d="M20 2 38 12 38 32 20 42 2 32 2 12Z M2 12 20 8 38 12 32 29 20 42 8 29Z M20 8 8 29H32Z M2 32 8 29 M32 29 38 32 M20 2V8"/>
        <path fill="currentColor" d="m20 15 2 6 4 1-4 1-2 5-2-5-4-1 4-1Z"/>
      </svg>
      <strong>Compêndio <span>{sistema==="Yacidia"?"Yacidia RPG":"Kegare · v0.2 beta"}</span></strong>
      <button className={css.menu} onClick={()=>mostrar(!indice)}>{indice?"Ler página":"Índice"}</button>
      <button aria-label="Fechar compêndio" onClick={fechar}>✕</button>
    </header>
    <div className={css.folhas} data-indice={indice}>
      <aside>
        <h2>Sumário</h2>
        <input type="search" aria-label="Pesquisar nas regras" placeholder="Buscar nas regras…" value={busca} onChange={e=>buscar(e.target.value)}/>
        <div className={css.filtros}>
          <button aria-pressed={!soMarcas} onClick={()=>filtrar(false)}>Todas</button>
          <button aria-pressed={soMarcas} onClick={()=>filtrar(true)}>Marcadas · {marcadas.length}</button>
        </div>
        <nav aria-label="Páginas">
          {!resultados.length && <p>{soMarcas && !marcadas.length ? "Use a fita no topo da página para guardar uma regra aqui." : "Nenhuma regra encontrada."}</p>}
          {resultados.map((p,i)=><div key={p.i}>
            {p.grupo!==p.titulo && resultados[i-1]?.grupo!==p.grupo && <small>{p.grupo}</small>}
            <button aria-current={numero===p.i?"page":undefined} onClick={()=>abrir(p.i)}>
              {p.titulo}<i/><b>{String(p.i+1).padStart(2,"0")}</b>
            </button>
          </div>)}
        </nav>
      </aside>
      <article key={numero} data-volta={volta} tabIndex={0}
        onTouchStart={e=>{const t=e.touches[0]; toque.current=e.touches.length===1?[t.clientX,t.clientY]:null;}}
        onTouchEnd={e=>{
          const inicio=toque.current;
          if(!inicio || e.currentTarget.scrollWidth>e.currentTarget.clientWidth+1) return;
          const t=e.changedTouches[0], dx=t.clientX-inicio[0];
          if(Math.abs(dx)>65 && Math.abs(dx)>2*Math.abs(t.clientY-inicio[1])) abrir(numero+(dx<0?1:-1));
        }}>
        <button className={css.fita} aria-pressed={marcada} aria-label="Marcar página"
          title={marcada?"Remover marcador":"Marcar página"} onClick={alternarMarca}>
          <svg width="20" height="24" viewBox="0 0 20 24" fill={marcada?"currentColor":"none"} stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M4 3H16V20L10 15L4 20Z"/>
          </svg>
        </button>
        <small>{pagina.grupo===pagina.titulo?"Regras de referência":pagina.grupo}</small>
        <h2 aria-live="polite">{pagina.titulo}</h2>
        <div className={css.texto}>{pagina.conteudo}</div>
        <div className={css.marca} aria-hidden>◆</div>
      </article>
    </div>
    <footer><button disabled={!numero} onClick={()=>abrir(numero-1)}>← Anterior</button>
      <span className={css.progresso}>Página {numero+1} de {paginas.length}
        <progress aria-label="Progresso do compêndio" value={numero+1} max={paginas.length}/>
      </span>
      <button disabled={numero===paginas.length-1} onClick={()=>abrir(numero+1)}>Próxima →</button>
    </footer>
  </dialog>;
}
