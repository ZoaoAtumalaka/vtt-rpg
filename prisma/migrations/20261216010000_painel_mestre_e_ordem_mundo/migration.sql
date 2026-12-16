BEGIN;

ALTER TABLE public."PaginaMundo" ADD COLUMN "ordem" INTEGER NOT NULL DEFAULT 0;

WITH paginas_ordenadas AS (
  SELECT id, row_number() OVER (PARTITION BY "campanhaId" ORDER BY titulo, id) AS posicao
  FROM public."PaginaMundo"
)
UPDATE public."PaginaMundo" AS pagina
SET ordem = paginas_ordenadas.posicao - 1
FROM paginas_ordenadas
WHERE pagina.id = paginas_ordenadas.id;

CREATE INDEX "PaginaMundo_campanhaId_ordem_idx" ON public."PaginaMundo"("campanhaId", "ordem");

CREATE TABLE public."AnotacoesMestre" (
  "campanhaId" UUID NOT NULL,
  "conteudo" TEXT NOT NULL,
  "versao" INTEGER NOT NULL,
  CONSTRAINT "AnotacoesMestre_pkey" PRIMARY KEY ("campanhaId"),
  CONSTRAINT "AnotacoesMestre_campanhaId_fkey" FOREIGN KEY ("campanhaId")
    REFERENCES public."Campanha"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE public."AnotacoesMestre" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."AnotacoesMestre" FROM PUBLIC, anon, authenticated;

COMMIT;
