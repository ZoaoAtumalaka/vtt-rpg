BEGIN;
CREATE TABLE public."CenaMesa" (
 "campanhaId" uuid NOT NULL REFERENCES public."Campanha"(id) ON DELETE CASCADE ON UPDATE CASCADE,
 numero integer NOT NULL CHECK (numero BETWEEN 1 AND 3),
 ativa boolean NOT NULL DEFAULT false,
 revisao integer NOT NULL DEFAULT 1,
 dados jsonb NOT NULL,
 PRIMARY KEY ("campanhaId", numero)
);
CREATE UNIQUE INDEX "uma_cena_ativa" ON public."CenaMesa" ("campanhaId") WHERE ativa;
CREATE TABLE public."ImagemMesa" (
 "campanhaId" uuid NOT NULL,
 numero integer NOT NULL,
 id uuid NOT NULL,
 imagem bytea NOT NULL CHECK (octet_length(imagem) BETWEEN 25 AND 3670016),
 PRIMARY KEY ("campanhaId", numero, id),
 FOREIGN KEY ("campanhaId",numero) REFERENCES public."CenaMesa"("campanhaId",numero) ON DELETE CASCADE ON UPDATE CASCADE
);
ALTER TABLE public."CenaMesa" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."ImagemMesa" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."CenaMesa",public."ImagemMesa" FROM PUBLIC,anon,authenticated;

-- O canal privado da iniciativa já valida a participação. Só enviamos um aviso.
CREATE FUNCTION vtt_interno.avisar_mesa() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.ativa OR (TG_OP = 'UPDATE' AND OLD.ativa) THEN
    PERFORM realtime.send('{}'::jsonb, 'mesa', 'vtt-iniciativa:' || NEW."campanhaId"::text, true);
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.avisar_mesa() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER avisar_mesa AFTER INSERT OR UPDATE ON public."CenaMesa"
FOR EACH ROW EXECUTE FUNCTION vtt_interno.avisar_mesa();
COMMIT;
