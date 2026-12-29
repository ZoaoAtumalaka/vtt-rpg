import ImportarFicha from "./importar-ficha-ui";
import { prisma } from "../../../../lib/prisma";
import { criarClienteSupabase } from "../../../../lib/supabase/server";
import CartaoPersonagem from "../../personagens/cartao-personagem";
import styles from "../../personagens/cartao-personagem.module.css";
import { formatoUuid } from "./edicao-campanha";
import { carregarNomes } from "./jogadores-campanha";
import { RecursosNoCartao, SincronizarRecursosMestre } from "./recursos-ao-vivo";
import { recursosGenericos, validarModelo } from "./personagens/_sistemas/generico/modelo";
import { resumirFicha, resumirFichaYacidia } from "./resumo-ficha";
import { lerCondicoesDosPersonagens } from "./condicoes-dados";
import condicoesStyles from "./condicoes.module.css";
import { condicoesVazias } from "./condicoes-jujutsu";
import { AvancarRodada, CondicoesNoCartao } from "./condicoes-ui";

export default async function ResumoPersonagensMestre({ campanhaId }: { campanhaId: string }) {
  if (!formatoUuid.test(campanhaId)) return null;

  const supabase = await criarClienteSupabase();
  const { data, error } = await supabase.auth.getClaims();
  const usuarioId = data?.claims.sub;

  if (error || !usuarioId) return null;

  const campanha = await prisma.campanha.findFirst({
    where: { id: campanhaId, mestreId: usuarioId },
    select: { sistema: true, encerradaEm: true, modeloGenerico: true },
  });
  if (!campanha) return null;

  const participacoes = await prisma.participacao.findMany({
    where: { campanhaId, campanha: { mestreId: usuarioId } },
    select: {
      usuarioId: true,
      personagens: {
        select: { id: true, nome: true, dados: true },
        orderBy: [{ nome: "asc" }, { id: "asc" }],
      },
    },
  });
  const kegare = campanha.sistema === "Jujutsu";
  const [jogadores, condicoes] = await Promise.all([
    carregarNomes(participacoes.filter(p => p.usuarioId !== usuarioId)),
    lerCondicoesDosPersonagens(kegare ? participacoes.flatMap(p => p.personagens.map(f => f.id)) : []),
  ]);
  const fichasDoMestre = participacoes.find(p => p.usuarioId === usuarioId);
  if (fichasDoMestre?.personagens.length) jogadores.push({ ...fichasDoMestre, nome: "Mestre" });
  const semFicha = jogadores.filter(jogador => !jogador.personagens.length);
  const fichas = jogadores.flatMap(({ nome, personagens }) =>
    personagens.map(personagem => ({ jogador: nome || "Jogador sem nome", personagem })),
  );
  const yacidia = campanha.sistema === "Yacidia";
  const modelo = campanha.sistema === "Generico" ? validarModelo(campanha.modeloGenerico) : null;
  const aoVivo = (kegare || yacidia || Boolean(modelo)) && !campanha.encerradaEm && fichas.length > 0;


  const lista = (
    <>
      {kegare && aoVivo && <AvancarRodada campanhaId={campanhaId} />}
      {fichas.length > 0 && (
        <ul className={`${styles.grade} vtt-mestre-grupos`}>
          {fichas.map(({ jogador, personagem }) => {
            const resumo = kegare ? resumirFicha(personagem.dados) : yacidia ? resumirFichaYacidia(personagem.dados) : undefined;
            return (
              <li key={personagem.id} className={`vtt-mestre-personagem ${condicoesStyles.fichaMestre}`}>
                <p className="vtt-mesa-nome-jogador" title={jogador}>{jogador}</p>
                <CartaoPersonagem campanhaId={campanhaId} personagem={personagem}
                  especie={resumo?.especie} estilo={resumo?.estilo} nivel={resumo?.nivel}>
                  {resumo && <RecursosNoCartao personagemId={personagem.id} inicial={resumo} />}
                  {modelo && <RecursosNoCartao personagemId={personagem.id} inicial={{ recursos:null, restricaoCelestial:false, recursosGenericos:recursosGenericos(modelo, personagem.dados) }}/>}
                </CartaoPersonagem>
                {kegare && <CondicoesNoCartao campanhaId={campanhaId} personagemId={personagem.id}
                  inicial={condicoes[personagem.id] ?? condicoesVazias} editavel={aoVivo} />}
              </li>
            );
          })}
        </ul>
      )}
      {semFicha.length > 0 && (
        <p className="vtt-mestre-sem-ficha">
          <strong>Sem personagem</strong> · {semFicha.map(({ nome }) => nome || "Jogador sem nome").join(", ")}
        </p>
      )}
    </>
  );

  return (
    <section aria-labelledby="personagens-da-campanha">
      <div className="vtt-campanha-secao-topo">
        <h2 id="personagens-da-campanha">Jogadores e personagens</h2>
        {!campanha.encerradaEm&&<ImportarFicha campanhaId={campanhaId} mestreId={usuarioId} jogadores={jogadores.map(j=>({usuarioId:j.usuarioId,nome:j.nome}))}/>}
      </div>
      {jogadores.length === 0 ? <p className="mt-2">Ainda não há jogadores nesta campanha.</p>
        : aoVivo ? <SincronizarRecursosMestre key={campanhaId} campanhaId={campanhaId}>{lista}</SincronizarRecursosMestre>
          : lista}
    </section>
  );
}
