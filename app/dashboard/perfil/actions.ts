"use server";

import { redirect } from "next/navigation";
import { prisma } from "../../../lib/prisma";
import { lerIdRetrato } from "../../../lib/retrato-personagem";
import { apagarRetrato } from "../../../lib/retratos-storage";
import { dicaSenha, senhaValida } from "../../../lib/senha";
import { autenticarComSenhaAtual, criarClienteAdmin } from "../../../lib/supabase/conta";
import { criarClienteSupabase } from "../../../lib/supabase/server";

export async function alterarSenha(_mensagem: string, formData: FormData) {
  const atual = formData.get("atual");
  const senha = formData.get("senha");

  if (typeof atual !== "string" || !atual) return "Digite a senha atual.";
  if (!senhaValida(senha)) return dicaSenha;
  if (senha !== formData.get("confirmacao")) return "As senhas precisam ser iguais.";
  if (atual === senha) return "Escolha uma senha diferente da atual.";

  const supabase = await criarClienteSupabase();
  const { data: { user }, error: erroSessao } = await supabase.auth.getUser();
  if (erroSessao || !user?.email) redirect("/login");

  const temporario = await autenticarComSenhaAtual(user.email, user.id, atual);
  if (!temporario) return "Confira sua senha atual.";

  const { error } = await temporario.auth.updateUser({ current_password: atual, password: senha });
  if (error) {
    await temporario.auth.signOut({ scope: "local" });
    return "Não foi possível usar essa senha. Escolha uma senha diferente da atual e tente novamente.";
  }

  const { error: erroSaida } = await temporario.auth.signOut({ scope: "global" });
  if (erroSaida) console.warn("Não foi possível encerrar as sessões após alterar a senha:", erroSaida.code);
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?senha=atualizada");
}

export async function excluirConta(_mensagem: string, formData: FormData) {
  if (formData.get("confirmacao") !== "on") return "Confirme a exclusão da conta.";

  const supabase = await criarClienteSupabase();
  const { data: { user }, error: erroSessao } = await supabase.auth.getUser();
  if (erroSessao || !user?.email) redirect("/login");

  const senha = formData.get("senha");
  if (typeof senha !== "string" || !senha) return "Digite sua senha atual.";

  try {
    const admin = criarClienteAdmin();
    const [limpeza] = await prisma.$queryRaw<{ ativa: boolean }[]>`
      SELECT EXISTS (
        SELECT 1
        FROM pg_catalog.pg_trigger t
        JOIN pg_catalog.pg_proc p ON p.oid = t.tgfoid
        JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
        WHERE t.tgrelid = 'auth.users'::regclass
          AND t.tgname = 'vttetas_limpar_conta' AND t.tgenabled IN ('O', 'A')
          AND p.proname = 'limpar_conta_vttetas' AND n.nspname = 'vtt_privado'
      ) AS ativa
    `;
    if (!limpeza?.ativa) return "A exclusão de conta ainda precisa ser configurada no Supabase.";

    const temporario = await autenticarComSenhaAtual(user.email, user.id, senha);
    if (!temporario) return "Confira sua senha atual.";
    await temporario.auth.signOut({ scope: "local" });

    const fichas = await prisma.personagem.findMany({
      where: { usuarioId: user.id },
      select: { id: true, campanhaId: true, dados: true },
    });

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;

    await Promise.all(fichas.map(({ id, campanhaId, dados }) => {
      const retratoId = lerIdRetrato(dados);
      return retratoId ? apagarRetrato(campanhaId, id, retratoId) : undefined;
    }));
  } catch (erro) {
    console.warn("Não foi possível excluir a conta:", erro);
    return "Não foi possível concluir a exclusão agora. Tente novamente mais tarde.";
  }

  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
