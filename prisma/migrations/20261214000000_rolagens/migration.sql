CREATE TABLE public."Rolagem" (
  id uuid PRIMARY KEY,
  "campanhaId" uuid NOT NULL REFERENCES public."Campanha"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "criadaEm" timestamptz(3) NOT NULL DEFAULT now(),
  personagem text NOT NULL,
  atributo text NOT NULL,
  bonus integer NOT NULL,
  pericia text,
  treino integer NOT NULL CHECK (treino IN (0,2,4,6,8)),
  dado integer NOT NULL CHECK (dado BETWEEN 1 AND 20)
);
CREATE INDEX "Rolagem_campanhaId_criadaEm_id_idx" ON public."Rolagem" ("campanhaId","criadaEm",id);
ALTER TABLE public."Rolagem" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public."Rolagem" FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public."Rolagem" TO authenticated;

-- Consulta somente o vínculo do próprio usuário, sem expor as tabelas da campanha.
CREATE SCHEMA IF NOT EXISTS vtt_interno;
CREATE FUNCTION vtt_interno.pode_ler_rolagens(campanha uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public."Campanha" c
    WHERE c.id = campanha AND (c."mestreId" = auth.uid() OR EXISTS (
      SELECT 1 FROM public."Participacao" p
      WHERE p."campanhaId" = c.id AND p."usuarioId" = auth.uid()
    ))
  );
$$;
REVOKE ALL ON FUNCTION vtt_interno.pode_ler_rolagens(uuid) FROM PUBLIC;
GRANT USAGE ON SCHEMA vtt_interno TO authenticated;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ler_rolagens(uuid) TO authenticated;
CREATE POLICY ler_rolagens ON public."Rolagem" FOR SELECT TO authenticated
  USING (vtt_interno.pode_ler_rolagens("campanhaId"));
ALTER PUBLICATION supabase_realtime ADD TABLE public."Rolagem";
