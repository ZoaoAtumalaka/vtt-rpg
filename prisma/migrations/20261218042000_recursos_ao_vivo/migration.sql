BEGIN;

CREATE FUNCTION vtt_interno.pode_ouvir_recursos(topico text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN topico ~ '^vtt-recursos:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN EXISTS (
      SELECT 1 FROM public."Campanha" AS campanha
      WHERE campanha.id = substring(topico FROM 14)::uuid
        AND campanha."mestreId" = (SELECT auth.uid())
        AND campanha.sistema = 'Jujutsu'
        AND campanha."encerradaEm" IS NULL
    )
    ELSE false
  END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.pode_ouvir_recursos(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ouvir_recursos(text) TO authenticated, anon;

CREATE POLICY vtt_ouvir_recursos ON realtime.messages
  FOR SELECT TO authenticated
  USING (extension = 'broadcast' AND topic = (SELECT realtime.topic())
    AND vtt_interno.pode_ouvir_recursos(topic));

CREATE POLICY vtt_isolar_recursos ON realtime.messages AS RESTRICTIVE
  FOR SELECT TO anon, authenticated
  USING (coalesce(topic, '') NOT LIKE 'vtt-recursos:%'
    OR (topic = (SELECT realtime.topic()) AND vtt_interno.pode_ouvir_recursos(topic)));

CREATE POLICY vtt_somente_servidor_envia_recursos ON realtime.messages AS RESTRICTIVE
  FOR INSERT TO anon, authenticated
  WITH CHECK (coalesce(topic, '') NOT LIKE 'vtt-recursos:%'
    AND coalesce((SELECT realtime.topic()), '') NOT LIKE 'vtt-recursos:%');

CREATE FUNCTION vtt_interno.transmitir_recursos()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send(
    jsonb_build_object('personagemId', NEW.id),
    'recursos',
    'vtt-recursos:' || NEW."campanhaId"::text,
    true
  );
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_recursos() FROM PUBLIC;

CREATE TRIGGER vtt_transmitir_recursos
  AFTER UPDATE OF dados ON public."Personagem"
  FOR EACH ROW WHEN (
    OLD.dados->'recursosGastos' IS DISTINCT FROM NEW.dados->'recursosGastos'
    OR OLD.dados->'recursosAjustesMaximos' IS DISTINCT FROM NEW.dados->'recursosAjustesMaximos'
    OR OLD.dados->'especieId' IS DISTINCT FROM NEW.dados->'especieId'
    OR OLD.dados->'peculiaridadeId' IS DISTINCT FROM NEW.dados->'peculiaridadeId'
    OR OLD.dados#>'{progressao,evolucoes}' IS DISTINCT FROM NEW.dados#>'{progressao,evolucoes}'
  )
  EXECUTE FUNCTION vtt_interno.transmitir_recursos();

COMMIT;
