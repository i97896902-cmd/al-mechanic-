
-- 1) total_points on profiles
ALTER TABLE public.student_profiles
  ADD COLUMN IF NOT EXISTS total_points integer NOT NULL DEFAULT 0;

-- 2) point_transactions
CREATE TABLE IF NOT EXISTS public.point_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  source text NOT NULL,          -- 'lesson_watch' | 'lesson_complete' | 'quiz_attempt' | 'quiz_high_score' | 'admin'
  points integer NOT NULL,
  reference_id uuid,             -- lesson_id / quiz_id / attempt_id
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS point_tx_unique_source_ref
  ON public.point_transactions(student_id, source, reference_id)
  WHERE reference_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS point_tx_student_idx ON public.point_transactions(student_id, created_at DESC);

GRANT SELECT, INSERT ON public.point_transactions TO authenticated;
GRANT ALL ON public.point_transactions TO service_role;
ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "student read own tx" ON public.point_transactions
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "student insert own tx" ON public.point_transactions
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- 3) certificates catalog
CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  reason text NOT NULL DEFAULT 'التميز والاجتهاد',
  required_points integer NOT NULL DEFAULT 100,
  color text NOT NULL DEFAULT '#4f46e5',
  icon text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.certificates TO authenticated;
GRANT ALL ON public.certificates TO service_role;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "everyone reads active certs" ON public.certificates
  FOR SELECT TO authenticated
  USING (is_active = true OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "admin manage certs" ON public.certificates
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- 4) student_certificates
CREATE TABLE IF NOT EXISTS public.student_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  certificate_id uuid NOT NULL REFERENCES public.certificates(id) ON DELETE CASCADE,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  serial text NOT NULL DEFAULT ('CERT-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  UNIQUE(student_id, certificate_id)
);
GRANT SELECT, INSERT ON public.student_certificates TO authenticated;
GRANT ALL ON public.student_certificates TO service_role;
ALTER TABLE public.student_certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "student read own certs" ON public.student_certificates
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "system insert certs" ON public.student_certificates
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

-- 5) award_points RPC
CREATE OR REPLACE FUNCTION public.award_points(
  _source text,
  _points integer,
  _reference_id uuid DEFAULT NULL,
  _note text DEFAULT NULL
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  inserted boolean := false;
  new_total integer;
  c record;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF _points IS NULL OR _points <= 0 THEN
    RETURN 0;
  END IF;

  BEGIN
    INSERT INTO public.point_transactions(student_id, source, points, reference_id, note)
    VALUES (uid, _source, _points, _reference_id, _note);
    inserted := true;
  EXCEPTION WHEN unique_violation THEN
    inserted := false;
  END;

  IF NOT inserted THEN
    SELECT total_points INTO new_total FROM public.student_profiles WHERE id = uid;
    RETURN COALESCE(new_total, 0);
  END IF;

  UPDATE public.student_profiles
    SET total_points = COALESCE(total_points,0) + _points
    WHERE id = uid
    RETURNING total_points INTO new_total;

  -- auto-award any newly-qualified certificates
  FOR c IN
    SELECT id FROM public.certificates
     WHERE is_active = true AND required_points <= COALESCE(new_total,0)
  LOOP
    INSERT INTO public.student_certificates(student_id, certificate_id)
    VALUES (uid, c.id)
    ON CONFLICT (student_id, certificate_id) DO NOTHING;
  END LOOP;

  RETURN COALESCE(new_total, 0);
END;
$$;
GRANT EXECUTE ON FUNCTION public.award_points(text,integer,uuid,text) TO authenticated;

-- 6) leaderboard RPC
CREATE OR REPLACE FUNCTION public.student_leaderboard(_limit integer DEFAULT 50)
RETURNS TABLE(student_id uuid, full_name text, avatar_url text, grade text, total_points integer, rank integer)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.full_name, p.avatar_url, p.grade, p.total_points,
         (RANK() OVER (ORDER BY p.total_points DESC))::int AS rank
    FROM public.student_profiles p
   ORDER BY p.total_points DESC, p.created_at ASC
   LIMIT COALESCE(_limit, 50);
$$;
GRANT EXECUTE ON FUNCTION public.student_leaderboard(integer) TO authenticated;

-- 7) updated_at trigger for certificates
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DROP TRIGGER IF EXISTS trg_certificates_updated ON public.certificates;
CREATE TRIGGER trg_certificates_updated
BEFORE UPDATE ON public.certificates
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8) seed a few default certificates
INSERT INTO public.certificates (title, description, reason, required_points, color)
VALUES
  ('شهادة البداية المشرقة','أوّل الطريق نحو التميز في الفيزياء','لتحقيقك أول 100 نقطة على المنصة',100,'#3b82f6'),
  ('شهادة الطالب المجتهد','مثابرة واضحة في الدراسة والتفاعل','لتحقيقك 500 نقطة على المنصة',500,'#8b5cf6'),
  ('شهادة التميز في الفيزياء','أداء استثنائي في المحاضرات والامتحانات','لتحقيقك 1500 نقطة على المنصة',1500,'#f59e0b')
ON CONFLICT DO NOTHING;
