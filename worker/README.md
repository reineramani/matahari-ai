# Proxy Gemini untuk Matahari AI

Proxy ini membuat tombol **Poles Konteks via AI** aktif untuk semua pengguna tanpa
mengisi Pengaturan. Kunci API Gemini disimpan sebagai *secret* di Cloudflare Worker,
sehingga tidak pernah tampil di `index.html`, di GitHub Pages, atau di riwayat git.

## Pasang lewat dasbor Cloudflare (tanpa CLI)

1. Buat kunci API di [Google AI Studio](https://aistudio.google.com/apikey).
2. Masuk ke [dash.cloudflare.com](https://dash.cloudflare.com) (akun gratis cukup),
   buka **Workers & Pages → Create → Worker**, beri nama `matahari-ai-gemini`, lalu **Deploy**.
3. Klik **Edit code**, hapus isi bawaan, tempel seluruh isi `gemini-proxy.js`, lalu **Deploy**.
4. Buka **Settings → Variables and Secrets** pada Worker tersebut, tambahkan:
   - `GEMINI_API_KEY`, tipe **Secret**, isi dengan kunci dari langkah 1.
   - (opsional) `ALLOWED_ORIGINS`, tipe **Text**. Default `https://reineramani.github.io`.
     Tambahkan `,null` bila halaman juga dibuka langsung dari berkas lokal (`file://`).
5. Salin URL Worker (mis. `https://matahari-ai-gemini.<akun>.workers.dev`) dan isikan ke
   konstanta `MATAHARI_AI_PROXY_URL` di `index.html` (saat ini `https://matahari-ai-gemini.reinerpras.workers.dev`).

## Pasang lewat CLI (alternatif)

```bash
cd worker
npx wrangler deploy
npx wrangler secret put GEMINI_API_KEY
```

## Keamanan dan kuota

- Proxy hanya menerima permintaan dari asal di `ALLOWED_ORIGINS`, hanya model di
  `ALLOWED_MODELS`, dan maksimal 20 KB per permintaan.
- Pemeriksaan asal (Origin) menghalangi pemakaian dari situs lain di peramban, tetapi bukan
  pengaman mutlak: alat seperti `curl` dapat memalsukannya. Pantau pemakaian di Google AI
  Studio, dan pakai kunci tingkat gratis atau batasi kuota agar tidak ada tagihan tak terduga.
- Bila kunci bocor atau disalahgunakan, cabut di Google AI Studio lalu ganti secret di Worker.
  Halaman tidak perlu diubah.
