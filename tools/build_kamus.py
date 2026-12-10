#!/usr/bin/env python3
"""Membangun data/kamus-kbbi.js dari dataset KBBI V (repositori baguskto/kbbi-api).

Pemakaian:
  git clone --depth 1 https://github.com/baguskto/kbbi-api /tmp/kbbi-api
  python3 tools/build_kamus.py /tmp/kbbi-api/kbbi-dataset-kbbi-v-main/json data/kamus-kbbi.js

Hasil berupa berkas JavaScript biasa (bukan JSON/fetch) agar index.html tetap
bisa dibuka langsung dari disk (file://) tanpa server dan tanpa internet.
"""
import glob, json, re, sys, datetime, difflib

src_dir, out_path = sys.argv[1], sys.argv[2]
clean = lambda s: re.sub(r'\s*\(\d+\)$', '', (s or '').replace('.', '')).strip()

entries = []          # entri bermakna (bukan rujukan "→")
redirects = {}        # entri rujukan: bentuk tidak baku -> bentuk baku
headwords = set()
for fn in sorted(glob.glob(src_dir + '/kbbi_v_part*.json')):
    data = json.load(open(fn, encoding='utf-8'))
    for key, v in data.items():
        if not isinstance(v, dict) or v.get('status') != 'success':
            continue
        for e in v['data'].get('entri', []):
            nama = clean(e.get('nama')).lower()
            subs = [x.strip() for m in (e.get('makna') or []) for x in (m.get('submakna') or [])]
            targets = {clean(x[1:].split(';')[0]) for x in subs if x.startswith('→')}
            if subs and all(x.startswith('→') for x in subs):
                if len(targets) == 1:
                    redirects.setdefault(nama, set()).update(targets)
                continue
            headwords.add(nama)
            entries.append(e)

turunan = set()
for e in entries:
    for t in e.get('kata_turunan') or []:
        turunan.add(clean(t).lower())
# Kata turunan KBBI kadang ikut mencantumkan bentuk tidak baku (mis. "mempengaruhi");
# bentuk yang di KBBI hanya berupa rujukan "→" tidak dihitung sebagai kata baku.
known = headwords | (turunan - set(redirects))

# 1) Bentuk tidak baku -> baku, persis seperti dicatat KBBI V
#    (entri rujukan "→" dan kolom bentuk_tidak_baku).
cand = {}
for w, ts in redirects.items():
    cand.setdefault(w, set()).update(ts)
for e in entries:
    baku = clean(e.get('nama'))
    for t in e.get('bentuk_tidak_baku') or []:
        if re.search(r'\(\d+\)$', t.strip()):
            continue
        cand.setdefault(clean(t).lower(), set()).add(baku)
nonbaku = {}
for w, ts in cand.items():
    # Lewati homonim (bentuk itu juga lema baku tersendiri), kata terlalu
    # pendek, dan bentuk dengan lebih dari satu kemungkinan baku.
    if len(w) < 4 or w in known or len(ts) != 1:
        continue
    t = next(iter(ts))
    if t.lower() == w or not t:
        continue
    # Gabungan kata hanya dipakai bila perbedaannya murni spasi/tanda hubung
    # (mis. "bea siswa" -> "beasiswa"), bukan rujukan ke lema lain.
    if ' ' in w or ' ' in t:
        if re.sub(r'[ -]', '', w) != re.sub(r'[ -]', '', t.lower()):
            continue
    # Rujukan semantik (mis. "semangkok" -> "kembang") bukan soal ejaan: lewati.
    if difflib.SequenceMatcher(None, w, t.lower()).ratio() < 0.6:
        continue
    nonbaku[w] = t

# 2) Kaidah peluluhan KTSP (EYD V / PUEBI): bentuk keliru yang lazim
#    (mis. "mensosialisasikan") dibangkitkan dari kata turunan KBBI V yang benar.
ktsp = {}
rules = [  # (awalan benar, huruf awal kata dasar, awalan keliru)
    ('meny', 's', 'mens'), ('meng', 'k', 'mengk'), ('men', 't', 'ment'), ('mem', 'p', 'memp'),
    ('peny', 's', 'pens'), ('peng', 'k', 'pengk'), ('pen', 't', 'pent'), ('pem', 'p', 'pemp'),
]
VOW = 'aiueo'
for e in entries:
    root = clean(e.get('nama')).lower()
    if not root or ' ' in root or len(root) < 3 or root[1:2] not in VOW:
        continue
    for t in e.get('kata_turunan') or []:
        good = clean(t).lower()
        if ' ' in good:
            continue
        for ok_pre, letter, bad_pre in rules:
            if root[0] != letter or not good.startswith(ok_pre):
                continue
            rest = good[len(ok_pre):]
            # rest harus diawali sisa kata dasar setelah huruf yang luluh
            if not rest.startswith(root[1:3]):
                continue
            bad = bad_pre + rest
            if bad not in known and bad != good:
                ktsp[bad] = good
# hapus yang bentrok dengan daftar tidak baku KBBI (biar KBBI yang menang)
for k in list(ktsp):
    if k in nonbaku:
        ktsp.pop(k)

payload = {
    'versi': datetime.date.today().isoformat(),
    'sumber': {
        'kbbi': 'KBBI Edisi V (dataset github.com/baguskto/kbbi-api, folder kbbi-dataset-kbbi-v-main). Hak cipta data: Badan Pengembangan dan Pembinaan Bahasa; tidak untuk penggunaan komersial.',
    },
    'jumlah': {'nonbaku': len(nonbaku), 'ktsp': len(ktsp)},
    'nonbaku': dict(sorted(nonbaku.items())),
    'ktsp': dict(sorted(ktsp.items())),
}
with open(out_path, 'w', encoding='utf-8') as f:
    f.write('/* Dibangkitkan otomatis oleh tools/build_kamus.py — jangan disunting manual. */\n')
    f.write('window.MATAHARI_KAMUS = ')
    json.dump(payload, f, ensure_ascii=False, separators=(',', ':'))
    f.write(';\n')
print('nonbaku', len(nonbaku), 'ktsp', len(ktsp), file=sys.stderr)
