import { createHash } from "node:crypto";

// O histórico público não precisa expor o UUID da conta.
export function autorRolagem(campanhaId: string, usuarioId: string) {
  return createHash("sha256").update(campanhaId + ":" + usuarioId).digest("hex");
}

import type { Prisma } from "../../../../../../generated/prisma/client";

// Durante a atualização, o Prisma também tenta ler "autor" no RETURNING.
// Verificar antes do INSERT evita abortar a transação ou repetir o sorteio.
let atualizado = false;
export async function salvarRolagem(tx: Prisma.TransactionClient, { data }: {
  data: Prisma.RolagemUncheckedCreateInput & { autor: string };
}) {
  if (!atualizado) {
    const [schema] = await tx.$queryRaw<{ pronto: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_attribute
        WHERE attrelid = 'public."Rolagem"'::regclass
          AND attname = 'autor' AND NOT attisdropped) AS pronto
    `;
    atualizado = schema.pronto;
  }
  if (atualizado) return tx.rolagem.create({ data });
  const { autor, ...legado } = data;
  const registro = await tx.rolagem.create({ data: legado, omit: { autor: true } });
  return { ...registro, autor };
}
