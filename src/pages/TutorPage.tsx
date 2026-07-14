import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Plus, Trash2, MessageSquare, Sparkles, Loader2, Atom, StopCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../lib/student-auth';

type Conversation = { id: string; title: string; grade: string | null; updated_at: string };
type Message = { id?: string; role: 'user' | 'assistant'; content: string; created_at?: string };

const SUGGESTIONS = [
  'اشرح لي قانون نيوتن الثاني بمثال بسيط',
  'كيف أحل مسائل السقوط الحر؟',
  'ما الفرق بين التيار المستمر والمتردد؟',
  'أعطني 5 أسئلة مراجعة على الديناميكا',
];

export default function TutorPage() {
  const { student } = useStudentAuth();
  const [convos, setConvos] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load conversations
  useEffect(() => {
    if (!student) return;
    (async () => {
      setLoadingList(true);
      const { data } = await supabase
        .from('tutor_conversations')
        .select('id,title,grade,updated_at')
        .order('updated_at', { ascending: false });
      const list = (data || []) as Conversation[];
      setConvos(list);
      if (list.length && !activeId) setActiveId(list[0].id);
      setLoadingList(false);
    })();
  }, [student]);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    (async () => {
      const { data } = await supabase
        .from('tutor_messages')
        .select('id,role,content,created_at')
        .eq('conversation_id', activeId)
        .order('created_at');
      setMessages((data || []) as Message[]);
    })();
  }, [activeId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, streaming]);

  useEffect(() => { inputRef.current?.focus(); }, [activeId]);

  const newConversation = async () => {
    if (!student) return null;
    const { data, error } = await supabase
      .from('tutor_conversations')
      .insert({ student_id: student.id, grade: student.profile?.grade || null, title: 'محادثة جديدة' })
      .select('id,title,grade,updated_at')
      .single();
    if (error || !data) return null;
    setConvos((c) => [data as Conversation, ...c]);
    setActiveId((data as Conversation).id);
    setMessages([]);
    return (data as Conversation).id;
  };

  const deleteConversation = async (id: string) => {
    if (!confirm('حذف هذه المحادثة نهائيًا؟')) return;
    await supabase.from('tutor_conversations').delete().eq('id', id);
    setConvos((c) => c.filter((x) => x.id !== id));
    if (activeId === id) {
      const next = convos.find((c) => c.id !== id);
      setActiveId(next?.id || null);
      setMessages([]);
    }
  };

  const stop = () => { abortRef.current?.abort(); abortRef.current = null; setStreaming(false); };

  const send = async () => {
    const text = input.trim();
    if (!text || streaming || !student) return;

    let convoId = activeId;
    if (!convoId) {
      convoId = await newConversation();
      if (!convoId) return;
    }

    const userMsg: Message = { role: 'user', content: text };
    const nextMessages = [...messages, userMsg];
    setMessages([...nextMessages, { role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);

    // Persist user message + update convo title if first
    await supabase.from('tutor_messages').insert({
      conversation_id: convoId, student_id: student.id, role: 'user', content: text,
    });
    if (messages.length === 0) {
      const title = text.slice(0, 60);
      await supabase.from('tutor_conversations').update({ title }).eq('id', convoId);
      setConvos((c) => c.map((x) => (x.id === convoId ? { ...x, title } : x)));
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const projectRef = (import.meta as any).env.VITE_SUPABASE_PROJECT_ID;
      const anonKey = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const url = `https://${projectRef}.functions.supabase.co/physics-tutor`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${anonKey}` },
        signal: controller.signal,
        body: JSON.stringify({ grade: student.profile?.grade, messages: nextMessages }),
      });

      if (!res.ok || !res.body) {
        const err = await res.text();
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: 'assistant', content: `⚠️ حدث خطأ (${res.status}). حاول مرة أخرى.\n\n${err.slice(0, 200)}` };
          return copy;
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let full = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          const t = line.trim();
          if (!t.startsWith('data:')) continue;
          const payload = t.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices?.[0]?.delta?.content;
            if (delta) {
              full += delta;
              setMessages((m) => {
                const copy = [...m];
                copy[copy.length - 1] = { role: 'assistant', content: full };
                return copy;
              });
            }
          } catch { /* ignore keep-alives */ }
        }
      }

      if (full) {
        await supabase.from('tutor_messages').insert({
          conversation_id: convoId, student_id: student.id, role: 'assistant', content: full,
        });
        await supabase.from('tutor_conversations').update({ updated_at: new Date().toISOString() }).eq('id', convoId);
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') {
        console.error(e);
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: 'assistant', content: '⚠️ تعذّر الاتصال بالمساعد. تحقق من اتصالك وحاول مرة أخرى.' };
          return copy;
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] pb-24 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 pt-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white shadow-glow">
              <Atom className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl">مساعد الفيزياء الذكي</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" /> مدرس شخصي متخصص في فيزياء الثانوية
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setSidebarOpen((v) => !v)} className="md:hidden btn-secondary px-3 py-2 text-sm">
              <MessageSquare className="w-4 h-4" />
              المحادثات
            </button>
            <button onClick={newConversation} className="btn-primary px-3 py-2 text-sm">
              <Plus className="w-4 h-4" />
              جديدة
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-[280px_1fr] gap-4">
          {/* Sidebar */}
          <aside className={`${sidebarOpen ? 'block' : 'hidden'} md:block card p-2 md:sticky md:top-20 md:self-start md:max-h-[calc(100vh-6rem)] md:overflow-y-auto`}>
            {loadingList ? (
              <div className="p-4 text-center text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin inline" /></div>
            ) : convos.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                لا توجد محادثات بعد
              </div>
            ) : (
              <ul className="space-y-1">
                {convos.map((c) => (
                  <li key={c.id} className={`group flex items-center gap-1 rounded-xl px-2 py-2 transition ${activeId === c.id ? 'bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
                    <button onClick={() => { setActiveId(c.id); setSidebarOpen(false); }} className="flex-1 min-w-0 text-right">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span className="truncate text-sm font-medium">{c.title}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{new Date(c.updated_at).toLocaleDateString('ar-EG')}</div>
                    </button>
                    <button onClick={() => deleteConversation(c.id)} className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition" aria-label="حذف">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          {/* Chat */}
          <div className="card p-0 flex flex-col h-[calc(100vh-9rem)] min-h-[500px] overflow-hidden">
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
              {messages.length === 0 && !streaming ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center text-white mb-4 animate-float shadow-glow">
                    <Atom className="w-8 h-8" />
                  </div>
                  <h2 className="font-display font-bold text-lg mb-2">أهلاً بك! 👋</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md">
                    اسألني أي شيء في منهج الفيزياء — شرح، حل مسائل، تلخيص، أو أسئلة مراجعة.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2 w-full max-w-xl">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} onClick={() => setInput(s)} className="text-right p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-400 dark:hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition text-sm">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m, i) => (
                  <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${m.role === 'user' ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : 'bg-gradient-to-br from-brand-500 to-accent-500 text-white'}`}>
                      {m.role === 'user' ? student?.profile?.full_name?.[0] || 'ط' : <Atom className="w-5 h-5" />}
                    </div>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.role === 'user' ? 'bg-brand-600 text-white rounded-tr-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-sm'}`}>
                      {m.role === 'assistant' ? (
                        m.content ? (
                          <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-2 prose-headings:my-2 prose-ul:my-2 prose-ol:my-2">
                            <ReactMarkdown>{m.content}</ReactMarkdown>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" style={{ animationDelay: '0.15s' }} />
                            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" style={{ animationDelay: '0.3s' }} />
                          </div>
                        )
                      ) : (
                        <p className="whitespace-pre-wrap text-sm">{m.content}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Composer */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/30">
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKey}
                  placeholder="اسأل عن أي شيء في الفيزياء…"
                  rows={1}
                  className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 max-h-40"
                  disabled={streaming}
                />
                {streaming ? (
                  <button onClick={stop} className="w-11 h-11 rounded-xl bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shrink-0 transition" aria-label="إيقاف">
                    <StopCircle className="w-5 h-5" />
                  </button>
                ) : (
                  <button onClick={send} disabled={!input.trim()} className="w-11 h-11 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 transition" aria-label="إرسال">
                    <Send className="w-5 h-5" />
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-400 mt-2 text-center">
                المساعد متخصص في فيزياء الثانوية فقط. قد يخطئ أحيانًا — راجع دائمًا مع معلمك.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
