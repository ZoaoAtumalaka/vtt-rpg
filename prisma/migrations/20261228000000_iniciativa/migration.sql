BEGIN;
-- Mudança aditiva: cria só a tabela da iniciativa e o aviso em tempo real.
CREATE TABLE public."IniciativaEntrada" (
  id uuid PRIMARY KEY,
  "campanhaId" uuid NOT NULL REFERENCES public."Campanha"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  "personagemId" uuid REFERENCES public."Personagem"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  nome text,
  tipo text CHECK (tipo IN ('NPC','Inimigo')),
  valor integer,
  ordem integer NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX "IniciativaEntrada_campanhaId_personagemId_key" ON public."IniciativaEntrada" ("campanhaId","personagemId");
-- Acesso apenas pelo servidor do app.
ALTER TABLE public."IniciativaEntrada" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."IniciativaEntrada" FROM PUBLIC, anon, authenticated;

CREATE FUNCTION vtt_interno.pode_ouvir_iniciativa(topico text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN topico ~ '^vtt-iniciativa:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN EXISTS (
      SELECT 1 FROM public."Campanha" c
      WHERE c.id = substring(topico FROM 16)::uuid AND (
        c."mestreId" = (SELECT auth.uid()) OR EXISTS (
          SELECT 1 FROM public."Participacao" p
          WHERE p."campanhaId" = c.id AND p."usuarioId" = (SELECT auth.uid())))
    )
    ELSE false
  END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.pode_ouvir_iniciativa(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ouvir_iniciativa(text) TO authenticated, anon;

CREATE POLICY vtt_ouvir_iniciativa ON realtime.messages
  FOR SELECT TO authenticated
  USING (extension = 'broadcast' AND topic = (SELECT realtime.topic())
    AND vtt_interno.pode_ouvir_iniciativa(topic));
CREATE POLICY vtt_isolar_iniciativa ON realtime.messages AS RESTRICTIVE
  FOR SELECT TO anon, authenticated
  USING (coalesce(topic, '') NOT LIKE 'vtt-iniciativa:%'
    OR (topic = (SELECT realtime.topic()) AND vtt_interno.pode_ouvir_iniciativa(topic)));
CREATE POLICY vtt_somente_servidor_envia_iniciativa ON realtime.messages AS RESTRICTIVE
  FOR INSERT TO anon, authenticated
  WITH CHECK (coalesce(topic, '') NOT LIKE 'vtt-iniciativa:%'
    AND coalesce((SELECT realtime.topic()), '') NOT LIKE 'vtt-iniciativa:%');

-- O aviso não leva dados: cada tela relê a lista pelo servidor.
CREATE FUNCTION vtt_interno.transmitir_iniciativa()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send('{}'::jsonb, 'iniciativa',
    'vtt-iniciativa:' || (CASE WHEN TG_OP = 'DELETE' THEN OLD."campanhaId" ELSE NEW."campanhaId" END)::text, true);
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_iniciativa() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER vtt_transmitir_iniciativa
  AFTER INSERT OR UPDATE OR DELETE ON public."IniciativaEntrada"
  FOR EACH ROW EXECUTE FUNCTION vtt_interno.transmitir_iniciativa();
COMMIT;
