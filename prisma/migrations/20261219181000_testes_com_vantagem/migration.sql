BEGIN;

ALTER TABLE public."Rolagem"
  DROP CONSTRAINT "Rolagem_lote_valido",
  ADD CONSTRAINT "Rolagem_lote_valido" CHECK (
    CASE
      WHEN dados IS NULL THEN true
      WHEN livre AND jsonb_typeof(dados) = 'array'
        THEN jsonb_array_length(dados) BETWEEN 1 AND 5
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

COMMIT;
