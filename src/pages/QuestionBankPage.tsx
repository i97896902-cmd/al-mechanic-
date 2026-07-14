import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';
import QuestionBankRunner from '../components/QuestionBankRunner';

export default function QuestionBankPage() {
  const { student } = useStudentAuth();
  const [grade, setGrade] = useState<string | undefined>();

  useEffect(() => {
    if (!student) return;
    (async () => {
      const { data } = await supabase.from('student_profiles').select('grade').eq('id', student.id).maybeSingle();
      setGrade((data as any)?.grade || undefined);
    })();
  }, [student?.id]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5 animate-fade-in">
      <div className="relative overflow-hidden card p-6 sm:p-8 bg-gradient-to-br from-brand-500 to-brand-700 text-white">
        <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl">بنك الأسئلة</h1>
            <p className="text-sm text-white/80 mt-0.5">
              درّب نفسك على أسئلة الفيزياء {grade ? `— الصف ${grade}` : ''}
            </p>
          </div>
        </div>
      </div>

      <QuestionBankRunner filters={{ grade }} showFilters />
    </div>
  );
}
