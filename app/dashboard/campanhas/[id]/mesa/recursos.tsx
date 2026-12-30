import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ajustarRecursosEmLote } from "../personagens/_sistemas/jujutsu/ficha/recursos-actions";
import { ajustarRecursoGenerico } from "../personagens/_sistemas/generico/actions";
import { salvarFichaYacidia } from "../personagens/_sistemas/yacidia/actions";
import type { Compacta } from "./resumo";
import css from "./mesa.module.css";

export function Recursos({campanha, ficha, sistema, ativo}: {
  campanha:string; ficha:Compacta; sistema:string; ativo:boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, avisar] = useState("");
  const router = useRouter();

  const dialogo = useRef<HTMLDialogElement>(null);
  const enviando = useRef(false);
  const [pedido, escolher] = useState<{id:string; sinal:1|-1}>();
  const [quantidade, definir] = useState("1");
  const recurso = ficha.recursos.find(r => r.id === pedido?.id);
  const [atual, maximo] = recurso?.valor.split("/").map(Number) ?? [];
  const retirar = pedido?.sinal === -1;
  const disponivel = retirar ? atual : (maximo ?? Number.MAX_SAFE_INTEGER) - atual;
  const limite = sistema === "Yacidia" && maximo !== undefined ? 999999 : Number.MAX_SAFE_INTEGER;
  const valor = Number(quantidade);
  const valido = ativo && disponivel > 0 && Number.isSafeInteger(valor) && valor > 0 && valor <= limite;
  const delta = (retirar ? -1 : 1) * Math.min(valor, disponivel);

  useEffect(() => {
    const el = dialogo.current;
    if (!el || !pedido) return;
    el.showModal();
    el.querySelector("input")?.select();
    return () => el.close();
  }, [pedido, recurso?.id]);

  function abrir(id:string, sinal:1|-1) {
    avisar("");
    definir("1");
    escolher({id,sinal});
  }

  function confirmar() {
    if (!pedido || !recurso || !valido || pendente || enviando.current) return;
    const {id} = pedido;
    enviando.current = true;
    avisar("");
    iniciar(async () => {
      try {
        if (sistema === "Generico") {
          if (!await ajustarRecursoGenerico(campanha,ficha.id,id,delta)) throw new Error();
          router.refresh();
        } else if (sistema === "Yacidia") {
          const dados = new FormData();
          dados.set("edicao","recurso");
          dados.set("recurso",id);
          dados.set("delta",String(delta));
          const mensagem = await salvarFichaYacidia(campanha,ficha.id,null,dados);
          if (mensagem) return avisar(mensagem);
        } else if (id==="pv" || id==="pea" || id==="pd") {
          const resultado = await ajustarRecursosEmLote(campanha,ficha.id,[{id,delta}]);
          if ("erro" in resultado) return avisar(resultado.erro);
        }
        escolher(undefined);
      } catch {
        avisar("Não foi possível confirmar o ajuste. Atualize a ficha antes de repetir.");
      } finally {
        enviando.current = false;
      }
    });
  }

  return <>
    <div className={css.recursos} aria-busy={pendente}>
      {ficha.recursos.map(({id,nome,valor})=>{
        const [n,max] = valor.split("/").map(Number);
        const editavel = ativo && Number.isFinite(n);
        return <div key={id} data-longo={valor.length > 7 || undefined}>{nome}
          <span>
            {editavel && <button aria-label={"Reduzir "+nome} disabled={pendente || n<=0} onClick={()=>abrir(id,-1)}>−</button>}
            <strong aria-live="polite">{valor}</strong>
            {editavel && <button aria-label={"Aumentar "+nome} disabled={pendente || n>=max} onClick={()=>abrir(id,1)}>+</button>}
          </span>
          {max>0 && Number.isFinite(n) && <progress aria-label={nome} value={Math.max(0,n)} max={max}/>}
        </div>;
      })}
    </div>
    {pedido && recurso && <dialog ref={dialogo} className={css.ajuste} aria-labelledby="ajuste-recurso"
      onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault(); if (!pendente) escolher(undefined);}}>
      <form onSubmit={e=>{e.preventDefault(); confirmar();}}>
        <small>{ficha.nome}</small>
        <h2 id="ajuste-recurso">{retirar ? "Retirar" : "Adicionar"} {recurso.nome}</h2>
        <div className={css.previa} aria-live="polite">
          <span>Atual<strong>{atual}</strong></span>→
          <span>Após ajuste<strong>{valido ? atual + delta : "—"}</strong></span>
        </div>
        {maximo > 0 && <progress aria-label="Após ajuste" max={maximo} value={valido ? atual + delta : atual}/>}
        <label>Quantidade
          <input type="number" inputMode="numeric" min={1} max={limite} step={1} required disabled={pendente}
            value={quantidade} onChange={e=>definir(e.target.value)}/>
        </label>
        <div className={css.rapidos}>
          {[1,10,100].map(n=><button key={n} type="button" disabled={pendente || n>disponivel} onClick={()=>definir(String(n))}>{n}</button>)}
          {(retirar || maximo !== undefined) && <button type="button" disabled={pendente || disponivel>limite}
            onClick={()=>definir(String(disponivel))}>Tudo</button>}
        </div>
        {valido && valor>disponivel && <p>O ajuste será limitado a {disponivel}.</p>}
        {erro && <p role="alert">{erro}</p>}
        <footer>
          <button type="button" disabled={pendente} onClick={()=>escolher(undefined)}>Cancelar</button>
          <button type="submit" className={css.destaque} disabled={!valido || pendente}>{pendente ? "Salvando…" : "Confirmar"}</button>
        </footer>
      </form>
    </dialog>}
  </>;
}
