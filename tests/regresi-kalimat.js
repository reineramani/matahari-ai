/*
 * Uji regresi usulan perbaikan kalimat Matahari AI.
 * Menjalankan index.html di Chromium headless (tanpa jaringan) lalu memeriksa
 * usulan untuk kalimat-kalimat yang pernah menghasilkan rombakan tak bermakna.
 *
 *   npm i -D playwright   (atau gunakan Playwright yang sudah terpasang)
 *   node tests/regresi-kalimat.js
 */
const path = require('path');
const { chromium } = require('playwright');

const CASES = [
  {
    nama: 'Fragmen "Sehubungan dengan" + nama peraturan (laporan pengguna)',
    input: 'Sehubungan dengan pelaksanaan evaluasi implementasi pengembangan di bidang organisasi di antaranya evaluasi Kantor Pelayanan Pajak terdampak pembentukan Kantor Pelayanan Pajak Madya baru serta efektivitas tugas dan fungsi Kantor Pelayanan Pajak pasca diimplementasikannya Peraturan Menteri Keuangan Nomor PMK-184/PMK.01/2020 tentang Organisasi dan Tata Kerja Instansi Vertikal Direktorat Jenderal Pajak.',
    mode: 'lexical',
    harusAda: ['Peraturan Menteri Keuangan Nomor PMK-184/PMK.01/2020', 'Kantor Pelayanan Pajak Madya', 'antara lain', 'setelah implementasi', 'Organisasi dan Tata Kerja Instansi Vertikal Direktorat Jenderal Pajak'],
    tidakBolehAda: ['antara tersebut', 'pascadiimplementasikan', 'Menteri Keuangan Nomor PMK-184/PMK.01/2020 tersebut', ' ini Peraturan', ' serta ']
  },
  {
    nama: 'Pasif dengan pelaku nama unit',
    input: 'Evaluasi kepatuhan wajib pajak telah dilaksanakan oleh Tim Teknis Kantor Wilayah DJP Jakarta Selatan.',
    mode: 'spok',
    sama: 'Tim Teknis Kantor Wilayah DJP Jakarta Selatan telah melaksanakan evaluasi kepatuhan wajib pajak.'
  },
  {
    nama: 'Anak kalimat Agar + redundansi + nominalisasi (pasif tanpa pelaku tetap pasif)',
    input: 'Agar supaya laporan disusun tepat waktu, para pegawai-pegawai melakukan pemeriksaan terhadap dokumen.',
    mode: 'spok',
    sama: 'Agar laporan disusun tepat waktu, para pegawai memeriksa dokumen.'
  },
  {
    nama: 'Mode "selalu aktif": anak kalimat Agar ikut diaktifkan',
    passiveMode: 'selalu',
    input: 'Agar supaya laporan disusun tepat waktu, para pegawai-pegawai melakukan pemeriksaan terhadap dokumen.',
    mode: 'spok',
    sama: 'Agar kami menyusun laporan tepat waktu, para pegawai memeriksa dokumen.'
  },
  {
    nama: 'Kata tidak baku KBBI & KTSP',
    input: 'Tim telah melakukan koordinasi dengan Seksi Data dalam rangka untuk mensosialisasikan aturan yang mempengaruhi resiko kepatuhan.',
    sama: 'Tim telah berkoordinasi dengan Seksi Data untuk menyosialisasikan aturan yang memengaruhi risiko kepatuhan.'
  },
  {
    nama: 'Kalimat tanpa verba: hanya perbaikan kata',
    input: 'Data tersebut sangat penting sekali bagi seluruh wajib pajak-wajib pajak di Indonesia.',
    mode: 'lexical',
    sama: 'Data tersebut sangat penting bagi seluruh wajib pajak di Indonesia.'
  },
  {
    nama: 'Sehubungan dengan + pasif -nya: pasif tanpa pelaku dipertahankan',
    input: 'Sehubungan dengan telah dilaksanakannya sosialisasi modul pelaporan baru, laporan hasil pemantauan wilayah disampaikan kepada Direktur paling lambat hari Jumat.',
    sama: 'Setelah pelaksanaan sosialisasi modul pelaporan baru, laporan hasil pemantauan wilayah disampaikan kepada Direktur paling lambat hari Jumat.',
    tidakBolehAda: ['Setelah kami melaksanakan', 'kami menyampaikan']
  },
  {
    nama: 'Mode "selalu aktif": Sehubungan dengan + pasif -nya',
    passiveMode: 'selalu',
    input: 'Sehubungan dengan telah dilaksanakannya sosialisasi modul pelaporan baru, laporan hasil pemantauan wilayah disampaikan kepada Direktur paling lambat hari Jumat.',
    harusAda: ['Setelah pelaksanaan sosialisasi modul pelaporan baru', 'menyampaikan laporan hasil pemantauan wilayah kepada Direktur'],
    tidakBolehAda: ['Setelah kami melaksanakan']
  },
  {
    nama: 'Pasif tanpa pelaku yang sudah efektif tidak diubah',
    input: 'Rapat koordinasi akan diselenggarakan pada hari Senin di Ruang Rapat Lantai 5.',
    sama: 'Rapat koordinasi akan diselenggarakan pada hari Senin di Ruang Rapat Lantai 5.',
    tidakBolehAda: ['Kami']
  },
  {
    nama: 'Nominalisasi pasif dipadatkan, tetap pasif dan mengalir',
    input: 'Perlu dilakukan pemeriksaan terhadap dokumen pendukung sebelum pencairan dana.',
    sama: 'Dokumen pendukung perlu diperiksa sebelum pencairan dana.'
  },
  {
    nama: '"Oleh karena itu" bukan pelaku',
    input: 'Oleh karena itu, laporan disusun ulang.',
    sama: 'Oleh karena itu, laporan disusun ulang.'
  },
  {
    nama: 'Rujukan ND + "disampaikan bahwa" (contoh naskah)',
    input: 'Menunjuk Nota Dinas Direktur Peraturan Perpajakan Nomor ND-12/PJ.113/2026 tentang Permintaan Masukan Konsep Pengawasan Terpadu Sektor Perdagangan Digital Tahun 2026 serta memperhatikan perkembangan transaksi triwulan pertama, pada dasarnya bersama ini disampaikan bahwa evaluasi kepatuhan wajib pajak telah dilaksanakan oleh Tim Teknis.',
    mode: 'spok',
    sama: 'Menunjuk Nota Dinas Direktur Peraturan Perpajakan Nomor ND-12/PJ.113/2026 perihal tersebut di atas dan memperhatikan perkembangan transaksi triwulan pertama, kami menyampaikan bahwa Tim Teknis telah melaksanakan evaluasi kepatuhan wajib pajak.'
  },
  {
    nama: 'Nama diri bukan predikat (pasif tanpa pelaku dipertahankan)',
    input: 'Laporan tersebut disampaikan kepada Menteri Keuangan.',
    sama: 'Laporan tersebut disampaikan kepada Menteri Keuangan.',
    tidakBolehAda: ['P: Menteri']
  },
  {
    nama: 'Mode "selalu aktif": nama diri bukan predikat',
    passiveMode: 'selalu',
    input: 'Laporan tersebut disampaikan kepada Menteri Keuangan.',
    mode: 'spok',
    tidakBolehAda: ['P: Menteri']
  }
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));

  const results = await page.evaluate((cases) => cases.map(c => {
    appSettings.passiveMode = c.passiveMode || 'aman';
    const r = buildUnifiedActiveSentence(c.input, 'Kami');
    const spokTxt = r.spok ? `S: ${r.spok.S} P: ${r.spok.P}` : '';
    const out = r.rewritten;
    const fails = [];
    if (c.mode && r.mode !== c.mode) fails.push(`mode ${r.mode} ≠ ${c.mode}`);
    if (c.sama && out !== c.sama) fails.push(`hasil berbeda`);
    (c.harusAda || []).forEach(t => { if (!out.includes(t)) fails.push(`tidak memuat "${t}"`); });
    (c.tidakBolehAda || []).forEach(t => { if (out.includes(t) || spokTxt.includes(t)) fails.push(`memuat "${t}"`); });
    return { nama: c.nama, out, spok: spokTxt, fails };
  }), CASES);

  let failed = 0;
  results.forEach(r => {
    const ok = r.fails.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? '✓' : '✗'} ${r.nama}\n    ${r.out}${r.spok ? `\n    [${r.spok}]` : ''}${ok ? '' : '\n    ! ' + r.fails.join('; ')}`);
  });
  const realErrors = errors.filter(e => !/tailwind/i.test(e));
  if (realErrors.length) { console.log('Error halaman:', realErrors); failed++; }
  await browser.close();
  console.log(failed ? `\n${failed} kasus gagal` : '\nSemua kasus lulus');
  process.exit(failed ? 1 : 0);
})();
