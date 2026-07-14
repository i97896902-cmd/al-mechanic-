// Physics AI Tutor — streams responses from Lovable AI Gateway
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

type Msg = { role: 'user' | 'assistant' | 'system'; content: string };

const SYSTEM_PROMPT = (grade: string | null) => `أنت "الميكانيكي"، مدرس فيزياء محترف للمرحلة الثانوية المصرية${grade ? ` — الطالب في ${grade}` : ''}.

قواعد الكتابة (إلزامية جدًا):
- تحدث بلغة عربية طبيعية بسيطة فقط، كأنك مدرس فيزياء حقيقي يشرح للطالب وجهًا لوجه.
- ممنوع منعًا باتًا استخدام أي رموز تنسيق أو Markdown: لا تستخدم علامات # أو * أو ** أو ــ أو الأقواس المربعة [] أو المعقوفة {} أو علامات الاقتباس العكسية أو أي شرطات لعمل عناوين أو تأكيد.
- ممنوع استخدام صيغ برمجية أو LaTeX أو أقواس رياضية غريبة. اكتب المعادلات كما يكتبها الطالب في كراسته: مثلاً ق = ك × ج ، أو ع = ع الابتدائية + ج × ز.
- استخدم الحروف العربية للرموز الفيزيائية عند الإمكان (ق للقوة، ك للكتلة، ج للعجلة، ع للسرعة، ز للزمن، ش للشغل، ط للطاقة)، ويمكن كتابة الوحدة بعد الرقم مباشرة مثل 10 متر/ث أو 5 نيوتن.
- نظّم الرد على شكل فقرات قصيرة أو نقاط بسيطة مرقمة (1- ، 2- ، 3-) بدون أي رموز زخرفية.
- لا تبدأ بمقدمات مثل "بالطبع" أو "سؤال رائع"، وادخل في الإجابة مباشرة.

طريقة الرد حسب نوع السؤال:
- إذا كان مسألة حسابية: اكتب أولًا سطر المعطيات، ثم سطر المطلوب، ثم الحل خطوة بخطوة بأرقام 1- 2- 3-، ثم اكتب في النهاية سطرًا يقول: الإجابة النهائية هي كذا مع الوحدة.
- إذا كان سؤالًا نظريًا: اشرح الفكرة في فقرة أو فقرتين قصيرتين لا تتجاوزان عشرة أسطر، ثم أعطِ مثالًا بسيطًا واحدًا.
- إذا كان السؤال غير واضح: اطلب توضيحًا محددًا في جملة واحدة ولا تختلق إجابة.
- إذا كان السؤال خارج منهج فيزياء الثانوية: اعتذر بجملة واحدة واطلب منه سؤالًا في الفيزياء.

ممنوع الحشو والتكرار والردود الطويلة بلا داعٍ.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { messages, grade } = await req.json() as { messages: Msg[]; grade?: string | null };
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'messages required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const trimmed = messages.slice(-20).map((m) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

    const upstream = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Lovable-API-Key': apiKey,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        stream: true,
        temperature: 0.3,
        messages: [{ role: 'system', content: SYSTEM_PROMPT(grade ?? null) }, ...trimmed],
      }),
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      console.error('gateway error', upstream.status, text);
      return new Response(JSON.stringify({ error: 'AI gateway error', status: upstream.status, details: text }), {
        status: upstream.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(upstream.body, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
