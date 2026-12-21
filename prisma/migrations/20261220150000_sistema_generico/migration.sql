BEGIN;
ALTER TABLE public."Campanha"
  ADD COLUMN "modeloGenerico" jsonb,
  ADD COLUMN "rascunhoGenerico" jsonb,
  ADD COLUMN "revisaoModeloGenerico" integer NOT NULL DEFAULT 0;

CREATE FUNCTION vtt_interno.teste_generico_valido(meta jsonb, primeiro int, faces_primeiro int, bonus int)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  modo text := meta->>'modo';
  dados jsonb := meta->'dados';
  item jsonb;
  faces int;
  valor int;
  alvo int;
  numeros int[] := '{}';
  resultado int;
BEGIN
  IF coalesce(modo,'') NOT IN ('soma','maior','menor','sucessos')
    OR coalesce(meta->>'alvo','') !~ '^([1-9][0-9]?|100)$'
    OR coalesce(meta->>'total','') !~ '^-?[0-9]{1,7}$'
    OR jsonb_typeof(dados) IS DISTINCT FROM 'array' THEN RETURN false; END IF;
  IF jsonb_array_length(dados) NOT BETWEEN 1 AND 5 THEN RETURN false; END IF;
  alvo := (meta->>'alvo')::int;
  FOR item IN SELECT value FROM jsonb_array_elements(dados) LOOP
    IF jsonb_typeof(item->'faces') IS DISTINCT FROM 'number'
      OR coalesce(item->>'faces','') !~ '^(4|6|8|10|12|20|100)$'
      OR jsonb_typeof(item->'valor') IS DISTINCT FROM 'number'
      OR coalesce(item->>'valor','') !~ '^([1-9][0-9]?|100)$' THEN RETURN false; END IF;
    faces := (item->>'faces')::int;
    valor := (item->>'valor')::int;
    IF valor > faces THEN RETURN false; END IF;
    IF cardinality(numeros) = 0 AND (faces <> faces_primeiro OR valor <> primeiro) THEN RETURN false; END IF;
    numeros := array_append(numeros, valor);
  END LOOP;
  IF modo = 'sucessos' AND bonus <> 0 THEN RETURN false; END IF;
  SELECT CASE modo WHEN 'maior' THEN max(n) WHEN 'menor' THEN min(n)
    WHEN 'sucessos' THEN count(*) FILTER (WHERE n >= alvo) ELSE sum(n) END
    INTO resultado FROM unnest(numeros) AS n;
  RETURN resultado + bonus = (meta->>'total')::int;
END;
$$;

ALTER TABLE public."Rolagem"
  DROP CONSTRAINT "Rolagem_resultado_valido",
  ADD CONSTRAINT "Rolagem_resultado_valido" CHECK (
    dado BETWEEN 1 AND faces AND
    (CASE WHEN dados->>'sistema' = 'Generico'
      THEN NOT livre AND faces IN (4,6,8,10,12,20,100)
      ELSE (NOT livre AND faces = 20) OR
        (livre AND faces IN (4,6,8,10,12,20,100) AND bonus = 0 AND treino = 0 AND pericia IS NULL)
      END)
  );

ALTER TABLE public."Rolagem"
  DROP CONSTRAINT "Rolagem_lote_valido",
  ADD CONSTRAINT "Rolagem_lote_valido" CHECK (
    CASE
      WHEN dados->>'sistema' = 'Generico' THEN NOT livre AND treino = 0 AND pericia IS NULL
        AND vtt_interno.teste_generico_valido(dados, dado, faces, bonus)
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
        AND campanha.sistema IN ('Jujutsu', 'Yacidia', 'Generico')
        AND campanha."encerradaEm" IS NULL
    )
    ELSE false
  END;
$$;

CREATE TRIGGER vtt_transmitir_recursos_genericos
  AFTER UPDATE OF dados ON public."Personagem"
  FOR EACH ROW WHEN (OLD.dados#>'{generico,recursos}' IS DISTINCT FROM NEW.dados#>'{generico,recursos}')
  EXECUTE FUNCTION vtt_interno.transmitir_recursos();

COMMIT;
