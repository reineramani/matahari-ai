# matahari-ai
Asisten untuk mengecek kesesuaian naskah dinas dengan arahan pimpinan.

Buka `index.html` langsung di peramban. Pemeriksaan kata baku memakai kamus lokal
`data/kamus-kbbi.js` (KBBI V) dan kaidah PUEBI; lihat [data/SUMBER.md](data/SUMBER.md)
untuk sumber, lisensi, dan cara membangkitkan ulang kamus.

Prinsip usulan perbaikan: kalimat **efektif, mengalir, dan tidak redundan**, dengan makna
tetap sama. Kalimat pasif tanpa pelaku dibiarkan pasif; konversi ke aktif hanya bila
pelakunya disebut ("oleh ..."). Perilaku lama (selalu aktif) dapat dipilih di Pengaturan.

Tombol **Poles Konteks via AI** memakai Google Gemini melalui proxy Cloudflare Worker
yang menyimpan kunci API sebagai secret (lihat [worker/README.md](worker/README.md)),
sehingga aktif tanpa mengisi Pengaturan. Pengguna tetap dapat memakai kunci pribadi di
Pengaturan (hanya disimpan di localStorage). Jangan menaruh kunci API di repositori.

Uji regresi usulan kalimat: `node tests/regresi-kalimat.js` (butuh Playwright).
