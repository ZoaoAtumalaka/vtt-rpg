BEGIN;

CREATE SCHEMA IF NOT EXISTS vtt_privado;
REVOKE ALL ON SCHEMA vtt_privado FROM PUBLIC, anon, authenticated;

-- A trava vale para novas participações e não exige corrigir registros antigos.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
    WHERE conrelid = 'public."Participacao"'::regclass
      AND conname = 'vttetas_participacao_usuario_fk'
  ) THEN
    ALTER TABLE public."Participacao"
      ADD CONSTRAINT vttetas_participacao_usuario_fk
      FOREIGN KEY ("usuarioId") REFERENCES auth.users(id) NOT VALID;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION vtt_privado.limpar_conta_vttetas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public."Campanha"
  SET "encerradaEm" = CURRENT_TIMESTAMP
  WHERE "mestreId" = OLD.id AND "encerradaEm" IS NULL;

  DELETE FROM public."Personagem" WHERE "usuarioId" = OLD.id;
  DELETE FROM public."Participacao" WHERE "usuarioId" = OLD.id;

  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION vtt_privado.limpar_conta_vttetas() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS vttetas_limpar_conta ON auth.users;
CREATE TRIGGER vttetas_limpar_conta
BEFORE DELETE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION vtt_privado.limpar_conta_vttetas();

COMMIT;
