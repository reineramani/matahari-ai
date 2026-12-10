/**
 * Proxy Gemini untuk Matahari AI (Cloudflare Worker).
 *
 * Kunci API Gemini disimpan sebagai secret Worker (GEMINI_API_KEY), sehingga tidak
 * pernah tampil di index.html atau di repositori. Halaman Matahari AI cukup mengirim
 * { model, contents, systemInstruction } ke URL Worker ini.
 *
 * Variabel Worker:
 *   GEMINI_API_KEY   (secret, wajib)   kunci dari https://aistudio.google.com/apikey
 *   ALLOWED_ORIGINS  (teks, opsional)  daftar asal yang boleh memakai proxy, dipisah koma,
 *                                      mis. "https://reineramani.github.io". Default di bawah.
 *   ALLOWED_MODELS   (teks, opsional)  daftar model yang boleh dipakai, dipisah koma.
 */
const DEFAULT_ORIGINS = 'https://reineramani.github.io';
const DEFAULT_MODELS = 'gemini-3.8-flash,gemini-3.8-flash-lite,gemini-3-flash-preview';
const MAX_BODY_BYTES = 20000; // satu kalimat + prompt sistem jauh di bawah batas ini

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(status, data, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...(origin ? corsHeaders(origin) : {}) }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS).split(',').map(s => s.trim()).filter(Boolean);
    const originOk = allowed.includes('*') || allowed.includes(origin);

    if (request.method === 'OPTIONS') {
      return originOk ? new Response(null, { status: 204, headers: corsHeaders(origin) }) : new Response(null, { status: 403 });
    }
    if (request.method === 'GET') {
      // Cek kesehatan: buka URL Worker di peramban untuk memastikan Worker hidup dan secret terisi.
      return json(200, { status: 'aktif', layanan: 'Proxy Gemini Matahari AI', kunciTerpasang: !!env.GEMINI_API_KEY });
    }
    if (request.method !== 'POST') return json(405, { error: { message: 'Gunakan POST.' } }, originOk ? origin : '');
    if (!originOk) return json(403, { error: { message: `Asal ${origin || '(kosong)'} tidak diizinkan memakai proxy ini.` } });
    if (!env.GEMINI_API_KEY) return json(500, { error: { message: 'Secret GEMINI_API_KEY belum diisi di Worker.' } }, origin);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return json(413, { error: { message: 'Permintaan terlalu panjang.' } }, origin);

    let body;
    try { body = JSON.parse(raw); } catch (e) { return json(400, { error: { message: 'JSON tidak valid.' } }, origin); }

    const models = (env.ALLOWED_MODELS || DEFAULT_MODELS).split(',').map(s => s.trim()).filter(Boolean);
    const model = String(body.model || models[0]).replace(/^models\//, '');
    if (!models.includes(model)) return json(400, { error: { message: `Model ${model} tidak diizinkan.` } }, origin);
    if (!Array.isArray(body.contents)) return json(400, { error: { message: 'Field "contents" wajib ada.' } }, origin);

    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: body.contents,
          ...(body.systemInstruction ? { systemInstruction: body.systemInstruction } : {}),
          ...(body.generationConfig ? { generationConfig: body.generationConfig } : {})
        })
      }
    );

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) }
    });
  }
};
