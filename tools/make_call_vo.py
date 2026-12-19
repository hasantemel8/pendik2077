# Telefon/karakter repliklerini yerel "Ses Atölyesi" API'siyle seslendirir.
# Satırlar doğrudan game/story.js'ten okunur: konuşan bütün karakterlerin sabit replikleri (Deniz'in parantezli iç sesi hariç).
# Kullanım: python tools/make_call_vo.py [-f] [sedat|kartal|ece ...]   → game/audio/vo/lines.json + <kim>_<hash>.mp3
import json, sys, time, subprocess, urllib.request, re, hashlib, os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = (ROOT / 'game' / 'story.js').read_text(encoding='utf-8')
OUT = ROOT / 'game' / 'audio' / 'vo'; OUT.mkdir(parents=True, exist_ok=True)
API = 'http://127.0.0.1:8000'
VOICES = {  # karakter: ses (hepsi yazgı-tts-1, Apache-2.0; anlatıcı "kerem"den farklı)
    'sedat': {'voice_id': 'emre', 'speed': 1.12, 'seed': 11},   # genç, hızlı → gergin sokak ağzı
    'kartal': {'voice_id': 'hakan', 'speed': 0.9, 'seed': 21},  # olgun, ağır → "baba"
    'ece': {'voice_id': 'defne', 'speed': 1.08, 'seed': 31},    # genç, net
    'aylin': {'voice_id': 'nermin', 'speed': 0.98, 'seed': 41},   # komiser: olgun, ağırbaşlı kadın sesi
    'deniz': {'voice_id': 'murat', 'speed': 1.0, 'seed': 7},     # ana karakter: sakin, yorgun genç doktor
    'serkan': {'voice_id': 'tolga', 'speed': 0.96, 'seed': 51},  # ekip ağabeyi
    'mert': {'voice_id': 'emre', 'speed': 1.2, 'seed': 52},      # deli, hızlı
    'ozan': {'voice_id': 'selim', 'speed': 1.08, 'seed': 53},    # çaylak, genç
    'burak': {'voice_id': 'hakan', 'speed': 0.85, 'seed': 54},   # sessiz, ağır
    'tunc': {'voice_id': 'kerem', 'speed': 0.95, 'seed': 55},    # karizmatik, ölçülü
    'kaptan': {'voice_id': 'deniz', 'speed': 0.9, 'seed': 61},   # liman reisi: dramatik, ağır
    'arda': {'voice_id': 'emre', 'speed': 1.05, 'seed': 62},     # küçük kardeş: genç
    'nuri': {'voice_id': 'selim', 'speed': 1.02, 'seed': 63},    # esnaf amca: 50'ler, içten
    'kurye': {'voice_id': 'deniz', 'speed': 1.12, 'seed': 71},   # köprü altı kuryesi: alçak, aceleci
    'polis': {'voice_id': 'tolga', 'speed': 1.02, 'seed': 72},   # polis memuru: resmi
    'kartalci': {'voice_id': 'hakan', 'speed': 1.06, 'seed': 73},  # Kartal'ın adamı: kaba
    'dilara': {'voice_id': 'asli', 'speed': 1.1, 'seed': 402},    # asistan (acil içi sesiyle aynı)
    'berk': {'voice_id': 'emre', 'speed': 1.14, 'seed': 401},
}
ECE_CALLS = ['ch2', 'chArda', 'chBus', 'ch4', 'ch6', 'chBlood', 'ch8']
LIT = r"'((?:[^'\\]|\\.)*)'"
unesc = lambda t: re.sub(r"\\(.)", r"\1", t)

def element(start):  # ['kim', ...] öğesinin sonunu bul (string içindeki ] karakterlerini atla)
    i, depth = start, 0
    while i < len(SRC):
        c = SRC[i]
        if c == "'":
            m = re.compile(LIT).match(SRC, i); i = m.end(); continue
        if c == '[': depth += 1
        elif c == ']':
            depth -= 1
            if depth == 0: return SRC[start:i + 1]
        i += 1

lines = []
for who in ('sedat', 'kartal', 'aylin', 'deniz', 'serkan', 'mert', 'ozan', 'burak', 'tunc', 'kaptan', 'arda', 'nuri', 'ece', 'kurye', 'polis', 'kartalci', 'dilara', 'berk'):
    for m in re.finditer(r"\['%s', " % who, SRC):
        el = element(m.start())
        if '+' in el: continue  # birleştirilmiş/dinamik metin
        for t in re.findall(LIT, el)[1:]:
            t = unesc(t)
            if who == 'deniz' and t.startswith('(') and t.endswith(')'): continue  # iç ses: okunmaz
            lines.append((who, t))
for fn in ECE_CALLS:
    i = SRC.index('function* %s()' % fn)
    m = re.compile(r"\['ece', " + LIT + r"\]").search(SRC, i)
    lines.append(('ece', unesc(m.group(1))))

seen, todo = set(), []
for who, t in lines:
    if t not in seen: seen.add(t); todo.append((who, t))

def post(path, body):
    r = urllib.request.Request(API + path, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())

force = '-f' in sys.argv
only = [a for a in sys.argv[1:] if a in VOICES]
man = {}
for who, t in todo:
    f = '%s_%s.mp3' % (who, hashlib.md5(t.encode('utf-8')).hexdigest()[:8])
    man[t] = {'f': f, 'who': who}
    dst = OUT / f
    if (dst.exists() and not force) or (only and who not in only): continue
    job = post('/api/tts', dict(VOICES[who], text=t, allow_fallback=who in ('serkan', 'ozan')))
    while True:
        j = json.loads(urllib.request.urlopen(API + '/api/jobs/' + job['id'], timeout=30).read())
        if j['status'] in ('done', 'error'): break
        time.sleep(1)
    if j['status'] != 'done': print('HATA', who, t[:40], j.get('error'), j.get('attempts')); continue
    tmp = ROOT / 'tmp_vo.wav'
    urllib.request.urlretrieve(API + j['result']['wav'], tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-ac', '1', '-ar', '22050', '-b:a', '64k', str(dst)], check=True)
    tmp.unlink(missing_ok=True)
    print('ok', who, j['result']['engine'], j['result']['duration'], t[:50])
(OUT / 'lines.json').write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(man), 'replik')
