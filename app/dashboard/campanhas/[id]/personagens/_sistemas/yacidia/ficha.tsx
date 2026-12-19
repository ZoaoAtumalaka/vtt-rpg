import Link from "next/link";
import FormularioYacidia from "./formulario";
import {
  atributos, bonusFormatado, camposCombate, camposNarrativos, lerFichaYacidia, objetoSalvo,
  modificador, pericias, recursosComLimite,
} from "./dados";
import styles from "./yacidia.module.css";

type Props = {
  campanhaId: string;
  campanha: { nome: string; encerradaEm: Date | null };
  personagem: { id: string; nome: string; dados: unknown };
  editar: boolean;
};

export default function FichaYacidia({ campanhaId, campanha, personagem, editar }: Props) {
  const caminhoCampanha = `/dashboard/campanhas/${campanhaId}`;
  const caminhoFicha = `${caminhoCampanha}/personagens/${personagem.id}`;
  const ficha = lerFichaYacidia(personagem.dados);
  const versao = objetoSalvo(personagem.dados).yacidiaVersao;
  const editavel = !campanha.encerradaEm;
  const modoEdicao = editar && editavel;
  const agilidade = ficha.Agilidade;
  const temNarrativa = camposNarrativos.some(campo => ficha[campo]);

  return (
    <main className={`vtt-ficha ${styles.pagina}`}>
      <Link className="vtt-ficha-voltar" href={modoEdicao ? caminhoFicha : caminhoCampanha}>
        {modoEdicao ? "Voltar à ficha" : "Voltar à campanha"}
      </Link>

      <header className={`vtt-auth-cartao vtt-ficha-cabecalho ${styles.cabecalho}`}>
        <div className="min-w-0">
          <h1 className="font-bold">{personagem.nome}</h1>
          <p className="vtt-ficha-contexto">{campanha.nome} · Yacidia RPG</p>
        </div>
        {editavel && !modoEdicao && (
          <Link className={styles.editar} href={`${caminhoFicha}?editar=1`}>Editar ficha</Link>
        )}
      </header>

      {modoEdicao ? (
        <div className="vtt-ficha-painel vtt-ficha-edicao">
          <FormularioYacidia campanhaId={campanhaId} personagemId={personagem.id} nome={personagem.nome}
            ficha={ficha} versao={typeof versao === "string" ? versao : ""} />
        </div>
      ) : (
        <div className={styles.layout}>
          <aside className={styles.coluna} aria-label="Identidade e recursos">
            <section className="vtt-ficha-painel">
              <div className={styles.retrato} aria-hidden="true">{Array.from(personagem.nome)[0]}</div>
              <h2>Identidade</h2>
              <dl className={styles.identidade}>
                {["Raça", "Classe", "Função", "Antecedente", "Nível"].map(campo => (
                  <div key={campo}><dt>{campo}</dt><dd>{ficha[campo] || "—"}</dd></div>
                ))}
              </dl>
            </section>
            <section className="vtt-ficha-painel">
              <h2>Recursos</h2>
              <dl className={styles.recursos}>
                {recursosComLimite.map(({ nome, atual, maximo }) => (
                  <div key={nome} className="vtt-ficha-recurso" data-recurso={nome === "Vida" ? "pv" : "brasa"}>
                    <dt>{nome}</dt>
                    <dd>{ficha[maximo] ? `${ficha[atual] || ficha[maximo]} / ${ficha[maximo]}` : "—"}</dd>
                  </div>
                ))}
                {["Fator de motivação", "Fator de desespero"].map(campo => (
                  <div key={campo} className="vtt-ficha-recurso">
                    <dt>{campo}</dt><dd>{ficha[campo] || "—"}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </aside>

          <div className={styles.coluna}>
            <section className="vtt-ficha-painel">
              <h2>Atributos</h2>
              <dl className="vtt-ficha-atributos-grade">
                {atributos.map((atributo, posicao) => (
                  <div className="vtt-ficha-atributo" data-atributo={["vigor", "intelecto", "emocao", "barreiras", "agilidade"][posicao]} key={atributo}>
                    <dt className="vtt-ficha-atributo-nome">{atributo}</dt>
                    <dd className="vtt-ficha-atributo-valor">
                      {ficha[atributo] ? bonusFormatado(modificador(Number(ficha[atributo]))) : "—"}
                    </dd>
                    {ficha[atributo] && <small>Base {ficha[atributo]}</small>}
                  </div>
                ))}
              </dl>
            </section>

            <section className="vtt-ficha-painel">
              <h2>Combate</h2>
              <dl className="vtt-ficha-identidade">
                <div><dt>Iniciativa</dt><dd>{agilidade ? bonusFormatado(modificador(Number(agilidade))) : "—"}</dd></div>
                {camposCombate.map(campo => (
                  <div key={campo}>
                    <dt>{campo}</dt><dd>{ficha[campo] ? `${ficha[campo]}${campo === "Movimento" ? " m" : ""}` : "—"}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="vtt-ficha-painel">
              <h2>Perícias</h2>
              <dl className={styles.gradeNumeros}>
                {pericias.map(([pericia, atributo]) => (
                  <div key={pericia} className={`vtt-ficha-item ${styles.pericia}`}>
                    <dt>{pericia}<small>{atributo}</small></dt>
                    <dd>{Number(ficha[pericia]) ? `1d${ficha[pericia]}` : "—"}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {temNarrativa && (
              <section className="vtt-ficha-painel">
                <h2>Detalhes</h2>
                <dl className={styles.narrativa}>
                  {camposNarrativos.filter(campo => ficha[campo]).map(campo => (
                    <div key={campo}><dt>{campo}</dt><dd>{ficha[campo]}</dd></div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
