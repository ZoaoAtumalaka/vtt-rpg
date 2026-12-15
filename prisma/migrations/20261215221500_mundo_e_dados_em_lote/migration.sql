BEGIN;

CREATE TABLE public."PaginaMundo" (
  "id" UUID NOT NULL,
  "campanhaId" UUID NOT NULL,
  "titulo" TEXT NOT NULL,
  "conteudo" TEXT NOT NULL,
  "versao" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "PaginaMundo_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PaginaMundo_campanhaId_fkey" FOREIGN KEY ("campanhaId")
    REFERENCES public."Campanha"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PaginaMundo_campanhaId_titulo_idx" ON public."PaginaMundo"("campanhaId", "titulo");
ALTER TABLE public."PaginaMundo" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."PaginaMundo" FROM PUBLIC, anon, authenticated;

ALTER TABLE public."Rolagem" ADD COLUMN "dados" JSONB;
ALTER TABLE public."Rolagem" ADD CONSTRAINT "Rolagem_lote_valido"
  CHECK (CASE WHEN "dados" IS NULL THEN true
    WHEN livre AND jsonb_typeof("dados") = 'array' THEN jsonb_array_length("dados") BETWEEN 1 AND 5
    ELSE false END);

COMMIT;
