BEGIN;
-- Mudanças aditivas. Nenhuma ficha, rolagem ou campanha é removida.
CREATE INDEX IF NOT EXISTS "Campanha_mestreId_idx" ON public."Campanha" ("mestreId");
CREATE INDEX IF NOT EXISTS "Participacao_usuarioId_idx" ON public."Participacao" ("usuarioId");
CREATE INDEX IF NOT EXISTS "Personagem_campanhaId_usuarioId_idx" ON public."Personagem" ("campanhaId","usuarioId");
CREATE INDEX IF NOT EXISTS "Personagem_usuarioId_idx" ON public."Personagem" ("usuarioId");

ALTER TABLE public."Campanha" ADD COLUMN IF NOT EXISTS "historicoModelos" jsonb;
ALTER TABLE public."Campanha" ADD COLUMN IF NOT EXISTS "capaUrl" text;
ALTER TABLE public."Campanha" ADD COLUMN IF NOT EXISTS "fundoUrl" text;
ALTER TABLE public."Campanha" ADD COLUMN IF NOT EXISTS "capaId" uuid;
ALTER TABLE public."Campanha" ADD COLUMN IF NOT EXISTS "fundoId" uuid;
ALTER TABLE public."Rolagem" ADD COLUMN IF NOT EXISTS "secreta" boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public."NpcCampanha" (
  id uuid PRIMARY KEY,
  "campanhaId" uuid NOT NULL REFERENCES public."Campanha"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  nome text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('NPC','Inimigo')),
  vida integer NOT NULL DEFAULT 0,
  "vidaMax" integer NOT NULL DEFAULT 0,
  defesa integer NOT NULL DEFAULT 0,
  notas text NOT NULL DEFAULT '',
  CHECK (vida >= 0 AND vida <= "vidaMax" AND defesa >= 0)
);
CREATE INDEX IF NOT EXISTS "NpcCampanha_campanhaId_tipo_nome_idx" ON public."NpcCampanha" ("campanhaId", tipo, nome);
ALTER TABLE public."NpcCampanha" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."NpcCampanha" FROM PUBLIC, anon, authenticated;

-- Função de trigger/evento não deve ser diretamente executável por usuários da API.
DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION vtt_interno.e_mestre_rolagem(campanha uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public."Campanha" c WHERE c.id = campanha AND c."mestreId" = auth.uid());
$$;
REVOKE ALL ON FUNCTION vtt_interno.e_mestre_rolagem(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION vtt_interno.e_mestre_rolagem(uuid) TO authenticated;
-- Política restritiva complementar: outras políticas não podem expor rolagens secretas.
DROP POLICY IF EXISTS vtt_segredo_rolagem ON public."Rolagem";
CREATE POLICY vtt_segredo_rolagem ON public."Rolagem" AS RESTRICTIVE FOR SELECT TO authenticated
USING (NOT secreta OR vtt_interno.e_mestre_rolagem("campanhaId"));
CREATE OR REPLACE FUNCTION vtt_interno.transmitir_rolagem()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT NEW.secreta THEN
    PERFORM realtime.send(to_jsonb(NEW), 'rolagem', 'vtt-rolagens:' || NEW."campanhaId"::text, true);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION vtt_interno.transmitir_rolagem() FROM PUBLIC, anon, authenticated;

-- Corrige a validação SQL das rolagens Yacidia especiais e de vantagem.
CREATE OR REPLACE FUNCTION vtt_interno.teste_yacidia_valido(meta jsonb, dado_escolhido int)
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
  lote jsonb;
  item jsonb;
  posicao int;
  motivacao int;
  faces int;
  valor int;
  minimo int;
  tamanho int;
  faces_lote int[];
  faces_ref int[];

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
  IF selecionado > quantidade THEN RETURN false; END IF;
  -- O formato atual guarda a tentativa escolhida em dados e todas em tentativas.
  -- Mantemos abaixo a validação do formato antigo para o histórico existente.
  IF meta->'especial' = 'true'::jsonb THEN
    IF jsonb_typeof(meta->'tentativas') IS DISTINCT FROM 'array'
      OR coalesce(meta->>'motivacao','') !~ '^[0-3]$' THEN RETURN false; END IF;
    IF jsonb_array_length(meta->'tentativas') <> quantidade THEN RETURN false; END IF;
    motivacao := (meta->>'motivacao')::int;
    minimo := por_teste + motivacao;
    FOR tentativa IN 0..quantidade-1 LOOP
      lote := meta->'tentativas'->tentativa;
      IF jsonb_typeof(lote) IS DISTINCT FROM 'array' THEN RETURN false; END IF;
      tamanho := jsonb_array_length(lote);
      IF tamanho < minimo OR tamanho > minimo + 1 OR tamanho > 5 THEN RETURN false; END IF;
      totais := array_append(totais,0);
      faces_lote := '{}';
      FOR posicao IN 0..tamanho-1 LOOP
        item := lote->posicao;
        IF jsonb_typeof(item->'faces') IS DISTINCT FROM 'number' OR coalesce(item->>'faces','') !~ '^(4|6|8|10|12|20)$'
          OR jsonb_typeof(item->'valor') IS DISTINCT FROM 'number' OR coalesce(item->>'valor','') !~ '^([1-9]|1[0-9]|20)$' THEN RETURN false; END IF;
        faces := (item->>'faces')::int; valor := (item->>'valor')::int;
        IF valor > faces THEN RETURN false; END IF;
        IF posicao = 0 THEN
          IF faces <> 20 THEN RETURN false; END IF;
          valores := array_append(valores,valor);
        ELSIF posicao = 1 AND faces_maestria > 0 THEN
          IF faces <> faces_maestria THEN RETURN false; END IF;
        ELSIF posicao < minimo THEN
          IF faces <> 8 THEN RETURN false; END IF;
        ELSIF faces NOT IN (4,6,8,10,12) THEN RETURN false;
        END IF;
        faces_lote := array_append(faces_lote,faces);
        totais[tentativa+1] := totais[tentativa+1] + valor;
      END LOOP;
      IF tentativa=0 THEN faces_ref := faces_lote;
      ELSIF faces_lote IS DISTINCT FROM faces_ref THEN RETURN false;
      END IF;
    END LOOP;
    IF dados IS DISTINCT FROM meta->'tentativas'->(selecionado-1) THEN RETURN false; END IF;
    RETURN dado_escolhido = valores[selecionado] AND CASE modo
      WHEN 'vantagem' THEN selecionado = CASE WHEN totais[2] > totais[1] THEN 2 ELSE 1 END
      WHEN 'desvantagem' THEN selecionado = CASE WHEN totais[2] < totais[1] THEN 2 ELSE 1 END
      ELSE true END;
  END IF;
  IF jsonb_array_length(dados) <> por_teste * quantidade THEN RETURN false; END IF;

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


-- Biblioteca opt-in; nenhum modelo de campanha existente é compartilhado automaticamente.
CREATE TABLE IF NOT EXISTS public."ModeloCompartilhado" (
  id uuid PRIMARY KEY, "autorId" uuid NOT NULL, nome text NOT NULL,
  modelo jsonb NOT NULL, "publicadoEm" timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "ModeloCompartilhado_publicadoEm_idx" ON public."ModeloCompartilhado" ("publicadoEm");
CREATE INDEX IF NOT EXISTS "ModeloCompartilhado_autorId_idx" ON public."ModeloCompartilhado" ("autorId");
ALTER TABLE public."ModeloCompartilhado" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."ModeloCompartilhado" FROM PUBLIC, anon, authenticated;
COMMIT;
