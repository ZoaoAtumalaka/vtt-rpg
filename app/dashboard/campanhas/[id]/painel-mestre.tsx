import { prisma } from "../../../../lib/prisma";
import EscudoMestre from "./escudo-mestre";
import FormularioAnotacoesMestre from "./formulario-anotacoes-mestre";

export default async function PainelMestre({ campanhaId, usuarioId, encerrada }: {
  campanhaId: string; usuarioId: string; encerrada: boolean;
}) {
  const campanha = await prisma.campanha.findFirst({
    where: { id: campanhaId, mestreId: usuarioId },
    select: { sistema: true, anotacoesMestre: { select: { conteudo: true, versao: true } } },
  });
  if (!campanha) return null;
  const anotacoes = campanha.anotacoesMestre;

  return (
    <section className="vtt-painel-mestre" aria-label="Ferramentas do mestre">
      <div className="vtt-painel-mestre-cartao">
        <h2>Anotações rápidas</h2>
        <p className="vtt-painel-mestre-legenda" id="anotacoes-mestre-privacidade">Visíveis apenas para você.</p>
        {encerrada ? <p className="vtt-anotacoes-encerradas">{anotacoes?.conteudo || "Nenhuma anotação salva."}</p> : (
          <FormularioAnotacoesMestre campanhaId={campanhaId} texto={anotacoes?.conteudo ?? ""} versao={anotacoes?.versao ?? 0} />
        )}
      </div>
      {campanha.sistema !== "Generico" && <EscudoMestre sistema={campanha.sistema} />}
    </section>
  );
}
