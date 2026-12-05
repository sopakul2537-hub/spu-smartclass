// SPU SmartClass: ให้ AI (Claude) ออกข้อสอบจากเนื้อหาสไลด์
// API key เก็บเป็น secret บน Supabase เท่านั้น (ANTHROPIC_API_KEY) ไม่อยู่ในหน้าเว็บ
// เรียกได้เฉพาะอาจารย์ที่เข้าสู่ระบบคลาวด์แล้ว (ตรวจ JWT ของ Supabase Auth)
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL = "claude-opus-5-5";
const MAX_TEXT = 200_000; // ตัวอักษร
const MAX_PDF_B64 = 28_000_000; // ประมาณ 20 MB หลังเข้ารหัส base64

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SYSTEM = `คุณเป็นอาจารย์มหาวิทยาลัยผู้เชี่ยวชาญการออกข้อสอบ ออกข้อสอบภาษาไทยจากเนื้อหาที่ได้รับเท่านั้น ห้ามใช้ความรู้นอกเนื้อหาเป็นคำตอบที่ถูก
ข้อสอบต้องวัดความเข้าใจและการนำไปใช้ ไม่ใช่ท่องจำคำต่อคำ ตัวเลือกลวงต้องสมเหตุสมผล มีคำตอบที่ถูกเพียงข้อเดียว และกระจายตำแหน่งคำตอบที่ถูกให้ทั่ว ก ข ค ง
ตอบเป็นข้อความล้วนตามรูปแบบนี้เท่านั้น ไม่มีคำนำ คำอธิบาย หรือสรุปท้าย เว้นหนึ่งบรรทัดระหว่างข้อ:
1. คำถาม
ก. ตัวเลือก
ข. ตัวเลือก
ค. ตัวเลือก
ง. ตัวเลือก
เฉลย: ข

ถ้าเป็นข้อถูก/ผิด ให้ใช้ตัวเลือก ก. ถูก และ ข. ผิด`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY บน Supabase" }, 500);

  // ตรวจว่าเป็นอาจารย์ที่เข้าสู่ระบบแล้ว
  const auth = req.headers.get("Authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error: uerr } = await sb.auth.getUser();
  if (uerr || !user) return json({ error: "กรุณาเข้าสู่ระบบคลาวด์ก่อน" }, 401);
  const allow = (Deno.env.get("ALLOWED_EMAILS") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (allow.length && !allow.includes((user.email || "").toLowerCase())) return json({ error: "บัญชีนี้ไม่ได้รับอนุญาตให้ใช้ AI" }, 403);

  let b: { n?: number; level?: string; topic?: string; course?: string; text?: string; link?: string; pdf?: string; pdfName?: string };
  try { b = await req.json(); } catch { return json({ error: "ข้อมูลไม่ถูกต้อง" }, 400); }
  const n = Math.min(50, Math.max(1, Math.floor(+(b.n ?? 10) || 10)));
  const text = String(b.text || "").trim();
  const link = /^https:\/\/\S+$/.test(String(b.link || "")) ? String(b.link) : "";
  const pdf = typeof b.pdf === "string" ? b.pdf.replace(/\s+/g, "") : "";
  if (!text && !pdf && !link) return json({ error: "ไม่มีเนื้อหาให้ออกข้อสอบ" }, 400);
  if (text.length > MAX_TEXT) return json({ error: `เนื้อหายาวเกิน ${MAX_TEXT.toLocaleString()} ตัวอักษร แบ่งเป็นหลายชุด` }, 413);
  if (pdf.length > MAX_PDF_B64) return json({ error: "ไฟล์ PDF ใหญ่เกิน 20 MB" }, 413);

  const ask = `ออกข้อสอบปรนัย ${n} ข้อ ระดับความยาก${String(b.level || "ปานกลาง").slice(0, 30)}` +
    (b.topic ? ` สำหรับ "${String(b.topic).slice(0, 200)}"` : "") + (b.course ? ` รายวิชา ${String(b.course).slice(0, 200)}` : "") +
    (pdf ? `\nเนื้อหาอยู่ในไฟล์ PDF ที่แนบ${b.pdfName ? ` (${String(b.pdfName).slice(0, 120)})` : ""}` : "") +
    (link ? `\nสไลด์ออนไลน์: ${link} (ใช้เครื่องมือ web_fetch เปิดอ่านเนื้อหา)` : "") +
    (text ? `\n\nเนื้อหา:\n${text}` : "");

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (pdf) content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: pdf } });
  content.push({ type: "text", text: ask });

  const client = new Anthropic({ apiKey: key });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      ...(link ? { tools: [{ type: "web_fetch_20260318", name: "web_fetch", max_uses: 3 }] } : {}),
      messages: [{ role: "user", content }],
    });

    if (res.stop_reason === "refusal") return json({ error: "AI ปฏิเสธคำขอนี้ ลองปรับเนื้อหาแล้วส่งใหม่" }, 422);
    // ใช้เฉพาะข้อความหลังผลการเปิดลิงก์ครั้งสุดท้าย (ข้อสอบจริง)
    const blocks = res.content as Array<{ type: string; text?: string }>;
    let start = 0; blocks.forEach((x, i) => { if (x.type.endsWith("tool_result")) start = i + 1; });
    const out = blocks.slice(start).filter((x) => x.type === "text").map((x) => x.text || "").join("\n").trim();
    if (!out) return json({ error: "AI ไม่ได้ส่งข้อสอบกลับมา ลองใหม่อีกครั้ง" }, 502);
    return json({ text: out, truncated: res.stop_reason === "max_tokens", model: res.model, usage: { input: res.usage.input_tokens, output: res.usage.output_tokens } });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "ใช้งาน AI ถี่เกินไป รอสักครู่แล้วลองใหม่" }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "API key ของ Anthropic ไม่ถูกต้อง" }, 500);
    if (e instanceof Anthropic.APIError) return json({ error: `AI ตอบกลับผิดพลาด (${e.status ?? "?"})` }, 502);
    return json({ error: "เชื่อมต่อ AI ไม่ได้" }, 502);
  }
});
