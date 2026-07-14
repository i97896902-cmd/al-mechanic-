
-- Extend subscription_codes to support multi-use, course-bound, expiring codes
ALTER TABLE public.subscription_codes
  ADD COLUMN IF NOT EXISTS course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS max_uses integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS uses_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS note text;

CREATE UNIQUE INDEX IF NOT EXISTS subscription_codes_code_unique ON public.subscription_codes (upper(code));

-- Track individual redemptions (so a student can't reuse the same code twice)
CREATE TABLE IF NOT EXISTS public.code_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id uuid NOT NULL REFERENCES public.subscription_codes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL,
  course_id uuid,
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code_id, student_id)
);

GRANT SELECT, INSERT ON public.code_redemptions TO authenticated;
GRANT ALL ON public.code_redemptions TO service_role;

ALTER TABLE public.code_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "students read own redemptions" ON public.code_redemptions
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- Redeem RPC: validates code and activates the linked course for the student
CREATE OR REPLACE FUNCTION public.redeem_activation_code(_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.subscription_codes%ROWTYPE;
  _existing_sub uuid;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'يجب تسجيل الدخول أولاً');
  END IF;

  SELECT * INTO _row FROM public.subscription_codes
   WHERE upper(code) = upper(btrim(_code))
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'الكود غير صحيح');
  END IF;

  IF NOT _row.is_active THEN
    RETURN jsonb_build_object('success', false, 'error', 'هذا الكود غير مفعّل');
  END IF;

  IF _row.expires_at IS NOT NULL AND _row.expires_at < now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'انتهت صلاحية هذا الكود');
  END IF;

  IF _row.uses_count >= _row.max_uses THEN
    RETURN jsonb_build_object('success', false, 'error', 'تم استخدام هذا الكود بالكامل');
  END IF;

  IF _row.course_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'هذا الكود غير مرتبط بكورس');
  END IF;

  IF EXISTS (SELECT 1 FROM public.code_redemptions WHERE code_id = _row.id AND student_id = _uid) THEN
    RETURN jsonb_build_object('success', false, 'error', 'لقد استخدمت هذا الكود من قبل');
  END IF;

  -- Record redemption
  INSERT INTO public.code_redemptions (code_id, student_id, course_id)
  VALUES (_row.id, _uid, _row.course_id);

  UPDATE public.subscription_codes
     SET uses_count = uses_count + 1,
         used_by = COALESCE(used_by, _uid),
         used_at = COALESCE(used_at, now())
   WHERE id = _row.id;

  -- Activate course subscription (upsert)
  SELECT id INTO _existing_sub FROM public.course_subscriptions
   WHERE student_id = _uid AND course_id = _row.course_id LIMIT 1;

  IF _existing_sub IS NULL THEN
    INSERT INTO public.course_subscriptions (student_id, course_id, is_subscribed, subscribed_at)
    VALUES (_uid, _row.course_id, true, now());
  ELSE
    UPDATE public.course_subscriptions
       SET is_subscribed = true, subscribed_at = COALESCE(subscribed_at, now())
     WHERE id = _existing_sub;
  END IF;

  RETURN jsonb_build_object('success', true, 'course_id', _row.course_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated;
