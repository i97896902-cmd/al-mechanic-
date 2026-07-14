import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const url = new URL(req.url);
    const webhookSecret = Deno.env.get("PAYMOB_WEBHOOK_SECRET") || "";
    const signature = req.headers.get("x-paymob-signature") || url.searchParams.get("signature") || "";

    let payload: any;
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      payload = await req.json();
    } else {
      const text = await req.text();
      try { payload = JSON.parse(text); } catch { payload = {}; }
      if (!payload.obj) {
        const params = new URLSearchParams(text);
        const obj: any = {};
        params.forEach((value, key) => { obj[key] = value; });
        payload = obj;
      }
    }

    const source = payload.source || (payload.obj ? "paymob" : "fawry");
    const eventType = payload.type || payload.event || (payload.obj?.success ? "payment.success" : "payment.pending");
    const reference = payload.merchant_reference || payload.reference || (payload.obj?.order?.merchant_order_id) || "";

    const { data: logEntry } = await supabase.from("webhook_logs").insert({
      source, event_type: eventType, reference, payload, processed: false,
    }).select().single();

    if (webhookSecret && signature) {
      const encoder = new TextEncoder();
      const key = await crypto.subtle.importKey("raw", encoder.encode(webhookSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
      const data = encoder.encode(JSON.stringify(payload));
      const expectedSig = await crypto.subtle.sign("HMAC", key, data);
      const expectedHex = Array.from(new Uint8Array(expectedSig)).map(b => b.toString(16).padStart(2, "0")).join("");
      if (signature !== expectedHex) {
        await supabase.from("webhook_logs").update({ processed: true }).eq("id", logEntry?.id);
        return new Response(JSON.stringify({ error: "Invalid signature" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const isSuccess = payload.success === true || payload.success === "true" || payload.obj?.success === true || eventType === "payment.success" || payload.tx_status === "success";

    if (!isSuccess) {
      await supabase.from("webhook_logs").update({ processed: true }).eq("id", logEntry?.id);
      return new Response(JSON.stringify({ status: "ignored", reason: "payment not successful" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const merchantRef = payload.merchant_reference || payload.obj?.order?.merchant_order_id || reference;
    let paymentRecord: any = null;

    if (reference) {
      const { data } = await supabase.from("payments").select("*").eq("reference_number", reference).maybeSingle();
      paymentRecord = data;
    }

    if (!paymentRecord && merchantRef && merchantRef.includes("_")) {
      const [courseId, studentId] = merchantRef.split("_");
      const { data } = await supabase.from("payments").select("*").eq("course_id", courseId).eq("student_id", studentId).eq("status", "pending").order("created_at", { ascending: false }).limit(1).maybeSingle();
      paymentRecord = data;
    }

    if (!paymentRecord) {
      await supabase.from("webhook_logs").update({ processed: true }).eq("id", logEntry?.id);
      return new Response(JSON.stringify({ status: "ignored", reason: "no matching payment" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (paymentRecord.status === "confirmed") {
      await supabase.from("webhook_logs").update({ processed: true }).eq("id", logEntry?.id);
      return new Response(JSON.stringify({ status: "already_confirmed" }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    await supabase.from("payments").update({ status: "confirmed", reviewed_at: new Date().toISOString() }).eq("id", paymentRecord.id);

    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    await supabase.from("course_subscriptions").upsert({
      student_id: paymentRecord.student_id, course_id: paymentRecord.course_id,
      is_subscribed: true, subscribed_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString().split("T")[0], payment_id: paymentRecord.id,
    });

    await supabase.from("student_profiles").update({
      subscription_active: true, subscription_expires: expiresAt.toISOString().split("T")[0],
    }).eq("id", paymentRecord.student_id);

    await supabase.from("webhook_logs").update({ processed: true }).eq("id", logEntry?.id);

    return new Response(JSON.stringify({
      status: "success", message: "Payment confirmed and course activated instantly",
      student_id: paymentRecord.student_id, course_id: paymentRecord.course_id,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
