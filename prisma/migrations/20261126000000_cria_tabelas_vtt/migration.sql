-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Campanha" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "sinopse" TEXT,
    "sistema" TEXT NOT NULL,
    "codigoConvite" TEXT NOT NULL,
    "mestreId" UUID NOT NULL,

    CONSTRAINT "Campanha_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Participacao" (
    "campanhaId" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,

    CONSTRAINT "Participacao_pkey" PRIMARY KEY ("campanhaId","usuarioId")
);

-- CreateTable
CREATE TABLE "Personagem" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "dados" JSONB NOT NULL,
    "campanhaId" UUID NOT NULL,
    "usuarioId" UUID NOT NULL,

    CONSTRAINT "Personagem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Campanha_codigoConvite_key" ON "Campanha"("codigoConvite");

-- AddForeignKey
ALTER TABLE "Participacao" ADD CONSTRAINT "Participacao_campanhaId_fkey" FOREIGN KEY ("campanhaId") REFERENCES "Campanha"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Personagem" ADD CONSTRAINT "Personagem_campanhaId_usuarioId_fkey" FOREIGN KEY ("campanhaId", "usuarioId") REFERENCES "Participacao"("campanhaId", "usuarioId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE public."Campanha"
  ADD CONSTRAINT "Campanha_mestreId_fkey"
  FOREIGN KEY ("mestreId") REFERENCES auth.users ("id")
  ON DELETE RESTRICT;

ALTER TABLE public."Participacao"
  ADD CONSTRAINT "Participacao_usuarioId_fkey"
  FOREIGN KEY ("usuarioId") REFERENCES auth.users ("id")
  ON DELETE RESTRICT;

ALTER TABLE public."Campanha" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Participacao" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."Personagem" ENABLE ROW LEVEL SECURITY;