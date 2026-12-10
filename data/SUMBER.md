# Sumber Data Kamus Matahari AI

`data/kamus-kbbi.js` dimuat langsung oleh `index.html` lewat `<script src>` sehingga
pemeriksaan kata baku tetap berjalan tanpa internet dan tanpa server (cukup buka
`index.html` dari disk). Berkas ini **dibangkitkan otomatis**; jangan disunting manual.

## Isi

| Kunci | Isi | Jumlah |
|-------|-----|--------|
| `nonbaku` | Bentuk tidak baku → bentuk baku, persis seperti dicatat KBBI V (entri rujukan "→" dan kolom `bentuk_tidak_baku`). Homonim yang juga merupakan lema baku, kata < 4 huruf, dan rujukan semantik (bukan soal ejaan) dibuang agar tidak menimbulkan positif palsu. | ±2.970 |
| `ktsp` | Bentuk peluluhan k/t/s/p yang keliru → bentuk benar (mis. *mentargetkan → menargetkan*), dibangkitkan dari kata turunan KBBI V yang benar. | ±4.810 |

## Sumber & lisensi

- **KBBI Edisi V** — dataset dalam repositori [baguskto/kbbi-api](https://github.com/baguskto/kbbi-api)
  (folder `kbbi-dataset-kbbi-v-main`). Kode repositori berlisensi MIT; **hak cipta isi KBBI
  dimiliki Badan Pengembangan dan Pembinaan Bahasa** dan dataset tersebut menyatakan
  *tidak untuk penggunaan komersial*. Yang diambil hanya pasangan ejaan baku/tidak baku,
  bukan definisi.
- **PUEBI** — [PUEBI Daring](https://ivanlanin.github.io/puebi/) ([ivanlanin/puebi](https://github.com/ivanlanin/puebi)),
  Permendikbud 50/2015; penyuntingan oleh Ivan Lanin berlisensi CC BY-SA 4.0. Kaidah PUEBI
  (kata depan, partikel, bentuk terikat, gabungan kata, singkatan, angka) ditulis sebagai
  aturan di `index.html` (`LEX_RULES`, `CURATED_WORD_FIXES`) dengan nomor pasal sebagai rujukan.
  Catatan: PUEBI telah diperbarui menjadi EYD Edisi V (2022); kaidah yang dipakai di sini
  tidak berubah pada edisi tersebut.

## Membangkitkan ulang

```bash
git clone --depth 1 https://github.com/baguskto/kbbi-api /tmp/kbbi-api
python3 tools/build_kamus.py /tmp/kbbi-api/kbbi-dataset-kbbi-v-main/json data/kamus-kbbi.js
```
