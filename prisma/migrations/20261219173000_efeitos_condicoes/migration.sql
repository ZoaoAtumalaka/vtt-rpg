BEGIN;

ALTER TABLE vtt_interno.condicoes_personagem
  ADD COLUMN turnos integer NOT NULL DEFAULT 0 CHECK (turnos >= 0),
  ADD COLUMN em_turno boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION vtt_interno.transmitir_condicoes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  campanha uuid;
  evento jsonb;
BEGIN
  SELECT p."campanhaId" INTO campanha FROM public."Personagem" p WHERE p.id = NEW.personagem_id;
  evento := jsonb_build_object('personagemId', NEW.personagem_id, 'versao', NEW.versao,
    'ativas', NEW.ativas, 'emTurno', NEW.em_turno);
  PERFORM realtime.send(evento, 'condicoes', 'vtt-condicoes:' || NEW.personagem_id::text, true);
  PERFORM realtime.send(evento, 'condicoes', 'vtt-recursos:' || campanha::text, true);
  RETURN NEW;
END;
$$;

CREATE FUNCTION vtt_interno.transmitir_pv_condicao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM realtime.send('{}'::jsonb, 'pv-condicao', 'vtt-condicoes:' || NEW.id::text, true);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_pv_condicao() FROM PUBLIC;

CREATE TRIGGER vtt_transmitir_pv_condicao AFTER UPDATE OF dados ON public."Personagem"
  FOR EACH ROW WHEN (OLD.dados->'alteracaoPvCondicao' IS DISTINCT FROM NEW.dados->'alteracaoPvCondicao')
  EXECUTE FUNCTION vtt_interno.transmitir_pv_condicao();

COMMIT;
