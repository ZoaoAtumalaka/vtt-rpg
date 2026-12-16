import "server-only";

import type { Prisma } from "../../../../generated/prisma/client";

export const formatoUuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function bloquearCampanhaParaEdicao(tx: Prisma.TransactionClient, campanhaId: string, mestreId: string) {
  // Serializa as mudanças na ordem e impede gravações enquanto a campanha é encerrada.
  const [campanha] = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM public."Campanha"
    WHERE id = ${campanhaId}::uuid AND "mestreId" = ${mestreId}::uuid AND "encerradaEm" IS NULL
    FOR UPDATE
  `;
  return Boolean(campanha);
}
