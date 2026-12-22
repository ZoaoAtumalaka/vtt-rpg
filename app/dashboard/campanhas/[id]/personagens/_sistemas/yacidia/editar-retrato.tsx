"use client";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { salvarFichaYacidia } from "./actions";
import CampoRetrato from "./campo-retrato";
import { prepararRetrato } from "./preparar-retrato";
import styles from "./yacidia.module.css";

export default function EditarRetrato({ campanhaId, personagemId, versao, temRetrato }: {
  campanhaId: string; personagemId: string; versao: string; temRetrato: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [selecionado, setSelecionado] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [falha, setFalha] = useState("");
  const [erro, acao, pendente] = useActionState(async (_estado: string | null, dados: FormData) => {
    const erro = await salvarFichaYacidia(campanhaId, personagemId, null, dados);
    if (!erro) { setAberto(false); setSelecionado(false); }
    return erro;
  }, null);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const dados = new FormData(e.currentTarget);
    setFalha(""); setPreparando(true);
    try { await prepararRetrato(dados); startTransition(() => acao(dados)); }
    catch (erro) { setFalha(erro instanceof Error ? erro.message : "Não foi possível preparar o retrato."); }
    finally { setPreparando(false); }
  }
  return <div className={styles.editarRetrato}>
    <button type="button" className={styles.secundario} onClick={() => { setAberto(v => !v); setFalha(""); }} aria-expanded={aberto} disabled={pendente || preparando}>
      {aberto ? "Cancelar edição da foto" : temRetrato ? "Trocar foto" : "Adicionar foto"}
    </button>
    {aberto && <form action={acao} onSubmit={enviar} className={styles.uiForm}>
      <input type="hidden" name="edicao" value="retrato" /><input type="hidden" name="versao" value={versao} />
      <CampoRetrato obrigatorio onChange={setSelecionado} />
      <button type="submit" className={styles.primario} disabled={!selecionado || preparando || pendente}>{preparando || pendente ? "Enviando…" : "Salvar foto"}</button>
      {(falha || erro) && <p role="alert" className={styles.erro}>{falha || erro}</p>}
    </form>}
  </div>;
}
