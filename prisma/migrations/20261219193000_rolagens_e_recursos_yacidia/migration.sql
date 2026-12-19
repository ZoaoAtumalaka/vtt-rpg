BEGIN;

CREATE FUNCTION vtt_interno.teste_yacidia_valido(meta jsonb, dado_escolhido int)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  modo text := meta->>'modo';
  faces_maestria int;
  selecionado int;
  por_teste int;
  tentativa int;
  quantidade int;
  dados jsonb := meta->'dados';
  d20 jsonb;
  maestria jsonb;
  valores int[] := '{}';
  totais int[] := '{}';
BEGIN
  IF coalesce(meta->>'maestria', '') !~ '^(0|4|6|8|10|12)$'
    OR coalesce(meta->>'escolhida', '') !~ '^[01]$'
    OR coalesce(modo, '') NOT IN ('normal', 'vantagem', 'desvantagem')
    OR jsonb_typeof(dados) IS DISTINCT FROM 'array' THEN RETURN false;
  END IF;

  faces_maestria := (meta->>'maestria')::int;
  selecionado := (meta->>'escolhida')::int + 1;
  por_teste := CASE WHEN faces_maestria = 0 THEN 1 ELSE 2 END;
  quantidade := CASE WHEN modo = 'normal' THEN 1 ELSE 2 END;
  IF selecionado > quantidade OR jsonb_array_length(dados) <> por_teste * quantidade THEN RETURN false; END IF;

  FOR tentativa IN 0..quantidade - 1 LOOP
    d20 := dados->(tentativa * por_teste);
    IF d20->'faces' IS DISTINCT FROM '20'::jsonb
      OR jsonb_typeof(d20->'valor') IS DISTINCT FROM 'number'
      OR coalesce(d20->>'valor', '') !~ '^([1-9]|1[0-9]|20)$' THEN RETURN false;
    END IF;
    valores := array_append(valores, (d20->>'valor')::int);
    totais := array_append(totais, (d20->>'valor')::int);

    IF faces_maestria > 0 THEN
      maestria := dados->(tentativa * por_teste + 1);
      IF maestria->'faces' IS DISTINCT FROM to_jsonb(faces_maestria)
        OR jsonb_typeof(maestria->'valor') IS DISTINCT FROM 'number'
        OR coalesce(maestria->>'valor', '') !~ '^([1-9]|1[012])$'
        THEN RETURN false;
      END IF;
      IF (maestria->>'valor')::int > faces_maestria THEN RETURN false; END IF;
      totais[tentativa + 1] := totais[tentativa + 1] + (maestria->>'valor')::int;
    END IF;
  END LOOP;

  RETURN dado_escolhido = valores[selecionado] AND CASE modo
    WHEN 'vantagem' THEN selecionado = CASE WHEN totais[2] > totais[1] THEN 2 ELSE 1 END
    WHEN 'desvantagem' THEN selecionado = CASE WHEN totais[2] < totais[1] THEN 2 ELSE 1 END
    ELSE true
  END;
END;
$$;

ALTER TABLE public."Rolagem"
  DROP CONSTRAINT "Rolagem_lote_valido",
  ADD CONSTRAINT "Rolagem_lote_valido" CHECK (
    CASE
      WHEN dados IS NULL THEN true
      WHEN livre AND jsonb_typeof(dados) = 'array'
        THEN jsonb_array_length(dados) BETWEEN 1 AND 5
      WHEN NOT livre AND dados->>'sistema' = 'Yacidia'
        THEN treino = 0 AND vtt_interno.teste_yacidia_valido(dados, dado)
      WHEN NOT livre AND jsonb_typeof(dados) = 'object' AND jsonb_typeof(dados->'dados') = 'array'
        THEN CASE WHEN jsonb_array_length(dados->'dados') = 2
          AND dados #> '{dados,0,faces}' = '20'::jsonb
          AND dados #> '{dados,1,faces}' = '20'::jsonb
          AND jsonb_typeof(dados #> '{dados,0,valor}') = 'number'
          AND jsonb_typeof(dados #> '{dados,1,valor}') = 'number'
          AND dados #>> '{dados,0,valor}' ~ '^([1-9]|1[0-9]|20)$'
          AND dados #>> '{dados,1,valor}' ~ '^([1-9]|1[0-9]|20)$'
          THEN CASE dados->>'modo'
            WHEN 'vantagem' THEN dado = greatest((dados #>> '{dados,0,valor}')::int, (dados #>> '{dados,1,valor}')::int)
            WHEN 'desvantagem' THEN dado = least((dados #>> '{dados,0,valor}')::int, (dados #>> '{dados,1,valor}')::int)
            ELSE false
          END
          ELSE false
        END
      ELSE false
    END
  );

CREATE OR REPLACE FUNCTION vtt_interno.pode_ouvir_recursos(topico text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT CASE
    WHEN topico ~ '^vtt-recursos:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    THEN EXISTS (
      SELECT 1 FROM public."Campanha" AS campanha
      WHERE campanha.id = substring(topico FROM 14)::uuid
        AND campanha."mestreId" = (SELECT auth.uid())
        AND campanha.sistema IN ('Jujutsu', 'Yacidia')
        AND campanha."encerradaEm" IS NULL
    )
    ELSE false
  END;
$$;

CREATE TRIGGER vtt_transmitir_recursos_yacidia
  AFTER UPDATE OF dados ON public."Personagem"
  FOR EACH ROW WHEN (
    OLD.dados#>'{yacidia,Vida atual}' IS DISTINCT FROM NEW.dados#>'{yacidia,Vida atual}'
    OR OLD.dados#>'{yacidia,Vida máxima}' IS DISTINCT FROM NEW.dados#>'{yacidia,Vida máxima}'
    OR OLD.dados#>'{yacidia,Brasa atual}' IS DISTINCT FROM NEW.dados#>'{yacidia,Brasa atual}'
    OR OLD.dados#>'{yacidia,Brasa máxima}' IS DISTINCT FROM NEW.dados#>'{yacidia,Brasa máxima}'
    OR OLD.dados#>'{yacidia,Fator de motivação}' IS DISTINCT FROM NEW.dados#>'{yacidia,Fator de motivação}'
    OR OLD.dados#>'{yacidia,Fator de desespero}' IS DISTINCT FROM NEW.dados#>'{yacidia,Fator de desespero}'
  )
  EXECUTE FUNCTION vtt_interno.transmitir_recursos();

COMMIT;
