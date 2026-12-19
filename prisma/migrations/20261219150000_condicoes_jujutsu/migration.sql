BEGIN;

CREATE TABLE vtt_interno.condicoes_personagem (
  personagem_id uuid PRIMARY KEY REFERENCES public."Personagem"(id) ON DELETE CASCADE,
  versao integer NOT NULL DEFAULT 1 CHECK (versao > 0),
  ativas jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(ativas) = 'array')
);
ALTER TABLE vtt_interno.condicoes_personagem ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE vtt_interno.condicoes_personagem FROM PUBLIC, anon, authenticated;

CREATE FUNCTION vtt_interno.pode_ouvir_condicoes(topico text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE WHEN topico ~ '^vtt-condicoes:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  THEN EXISTS (
    SELECT 1 FROM public."Personagem" p JOIN public."Campanha" c ON c.id = p."campanhaId"
    WHERE p.id = substring(topico FROM 15)::uuid AND c.sistema = 'Jujutsu'
      AND (p."usuarioId" = (SELECT auth.uid()) OR c."mestreId" = (SELECT auth.uid()))
  ) ELSE false END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.pode_ouvir_condicoes(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ouvir_condicoes(text) TO anon, authenticated;

CREATE POLICY vtt_ouvir_condicoes ON realtime.messages FOR SELECT TO authenticated
  USING (extension = 'broadcast' AND topic = (SELECT realtime.topic()) AND vtt_interno.pode_ouvir_condicoes(topic));
CREATE POLICY vtt_isolar_condicoes ON realtime.messages AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (coalesce(topic, '') NOT LIKE 'vtt-condicoes:%'
    OR (topic = (SELECT realtime.topic()) AND vtt_interno.pode_ouvir_condicoes(topic)));
CREATE POLICY vtt_somente_servidor_envia_condicoes ON realtime.messages AS RESTRICTIVE
  FOR INSERT TO anon, authenticated WITH CHECK (coalesce(topic, '') NOT LIKE 'vtt-condicoes:%'
    AND coalesce((SELECT realtime.topic()), '') NOT LIKE 'vtt-condicoes:%');

CREATE FUNCTION vtt_interno.transmitir_condicoes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  campanha uuid;
  evento jsonb;
BEGIN
  SELECT p."campanhaId" INTO campanha FROM public."Personagem" p WHERE p.id = NEW.personagem_id;
  evento := jsonb_build_object('personagemId', NEW.personagem_id, 'versao', NEW.versao, 'ativas', NEW.ativas);
  PERFORM realtime.send(evento, 'condicoes', 'vtt-condicoes:' || NEW.personagem_id::text, true);
  PERFORM realtime.send(evento, 'condicoes', 'vtt-recursos:' || campanha::text, true);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_condicoes() FROM PUBLIC;

CREATE TRIGGER vtt_transmitir_condicoes
  AFTER INSERT OR UPDATE ON vtt_interno.condicoes_personagem
  FOR EACH ROW EXECUTE FUNCTION vtt_interno.transmitir_condicoes();

COMMIT;
