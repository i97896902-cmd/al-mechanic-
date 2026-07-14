
CREATE TABLE public.tutor_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'محادثة جديدة',
  grade text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tutor_conversations TO authenticated;
GRANT ALL ON public.tutor_conversations TO service_role;
ALTER TABLE public.tutor_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own_convos_select" ON public.tutor_conversations FOR SELECT TO authenticated USING (auth.uid() = student_id);
CREATE POLICY "own_convos_insert" ON public.tutor_conversations FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
CREATE POLICY "own_convos_update" ON public.tutor_conversations FOR UPDATE TO authenticated USING (auth.uid() = student_id) WITH CHECK (auth.uid() = student_id);
CREATE POLICY "own_convos_delete" ON public.tutor_conversations FOR DELETE TO authenticated USING (auth.uid() = student_id);
CREATE INDEX ON public.tutor_conversations(student_id, updated_at DESC);
CREATE TRIGGER tutor_convos_updated BEFORE UPDATE ON public.tutor_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.tutor_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.tutor_conversations(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tutor_messages TO authenticated;
GRANT ALL ON public.tutor_messages TO service_role;
ALTER TABLE public.tutor_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own_msgs_select" ON public.tutor_messages FOR SELECT TO authenticated USING (auth.uid() = student_id);
CREATE POLICY "own_msgs_insert" ON public.tutor_messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
CREATE POLICY "own_msgs_delete" ON public.tutor_messages FOR DELETE TO authenticated USING (auth.uid() = student_id);
CREATE INDEX ON public.tutor_messages(conversation_id, created_at);
