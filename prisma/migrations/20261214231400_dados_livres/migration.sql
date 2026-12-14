BEGIN;
ALTER TABLE public."Rolagem"
  ADD COLUMN "faces" integer NOT NULL DEFAULT 20,
  ADD COLUMN "livre" boolean NOT NULL DEFAULT false,
  DROP CONSTRAINT "Rolagem_dado_check",
  ADD CONSTRAINT "Rolagem_resultado_valido" CHECK (
    dado BETWEEN 1 AND faces AND
    (
      (NOT livre AND faces = 20) OR
      (livre AND faces IN (4, 6, 8, 10, 12, 20, 100) AND bonus = 0 AND treino = 0 AND pericia IS NULL)
    )
  );
COMMIT;
