BEGIN;

-- Autoriza somente os membros da campanha associada ao tópico.
CREATE FUNCTION vtt_interno.pode_ouvir_rolagens(topico text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN topico ~ '^vtt-rolagens:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN vtt_interno.pode_ler_rolagens(substring(topico from 14)::uuid)
    ELSE false
  END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.pode_ouvir_rolagens(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ouvir_rolagens(text) TO authenticated;
GRANT USAGE ON SCHEMA vtt_interno TO anon;
GRANT EXECUTE ON FUNCTION vtt_interno.pode_ouvir_rolagens(text) TO anon;

CREATE POLICY vtt_ouvir_rolagens ON realtime.messages
  FOR SELECT TO authenticated
  USING (extension = 'broadcast' AND topic = (SELECT realtime.topic())
    AND vtt_interno.pode_ouvir_rolagens(topic));

-- Protege o tópico mesmo se o projeto já tiver políticas amplas para outros canais.
CREATE POLICY vtt_isolar_rolagens ON realtime.messages AS RESTRICTIVE
  FOR SELECT TO anon, authenticated
  USING (coalesce(topic, '') NOT LIKE 'vtt-rolagens:%'
    OR (topic = (SELECT realtime.topic()) AND vtt_interno.pode_ouvir_rolagens(topic)));

CREATE POLICY vtt_somente_servidor_rola ON realtime.messages AS RESTRICTIVE
  FOR INSERT TO anon, authenticated
  WITH CHECK (coalesce(topic, '') NOT LIKE 'vtt-rolagens:%'
    AND coalesce((SELECT realtime.topic()), '') NOT LIKE 'vtt-rolagens:%');

CREATE FUNCTION vtt_interno.transmitir_rolagem()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send(to_jsonb(NEW), 'rolagem', 'vtt-rolagens:' || NEW."campanhaId"::text, true);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_rolagem() FROM PUBLIC;

CREATE TRIGGER vtt_transmitir_rolagem
  AFTER INSERT ON public."Rolagem"
  FOR EACH ROW EXECUTE FUNCTION vtt_interno.transmitir_rolagem();

COMMIT;
