# Sokak/esnaf/sürpriz konuşma balonlarını yerel "Ses Atölyesi" API'siyle seslendirir (yazgı-tts-1 vb., hepsi yerel).
# Metinler doğrudan kaynaktan okunur: street.js LINES, simitci.js ve surprises.js içindeki say(...) çağrıları
# (ve çağrıda adı geçen sabit diziler). Birleştirilmiş/dinamik metinler atlanır.
# Kullanım: python tools/make_bark_vo.py [-f]   → game/audio/vo/barks.json + bark_<hash>.mp3
# Oyunda: vo.js bark(metin, konum) — anahtar, tırnaklar atılmış metindir.
import json, sys, time, subprocess, urllib.request, re, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / 'game'
OUT = GAME / 'audio' / 'vo'
API = 'http://127.0.0.1:8000'
LIT = re.compile(r"'((?:[^'\\]|\\.)*)'")
unesc = lambda t: re.sub(r"\\(.)", r"\1", t)
key = lambda t: re.sub(r'["“”]', '', t).strip()


def block(src, i, op='(', cl=')'):   # i: açılış parantezinin konumu → kapanışa kadar (string içlerini atla)
    d, j = 0, i
    while j < len(src):
        c = src[j]
        if c in "'`":
            q = c; j += 1
            while src[j] != q: j += 2 if src[j] == '\\' else 1
        elif c == op: d += 1
        elif c == cl:
            d -= 1
            if d == 0: return src[i:j + 1]
        j += 1
    return src[i:]


def arrays(src):   # const AD = [ ... ]
    out = {}
    for m in re.finditer(r"const ([A-Z_]+) = \[", src):
        out[m.group(1)] = block(src, m.end() - 1, '[', ']')
    return out


KINDS = set()
texts = []   # (metin, ses grubu)
st = (GAME / 'street.js').read_text(encoding='utf-8')
lb = block(st, st.index('const LINES = {') + len('const LINES = '), '{', '}')
for m in re.finditer(r"(\w+): \[([^\]]*)\]", lb):
    KINDS.add(m.group(1))
    for t in LIT.findall(m.group(2)): texts.append((unesc(t), 'cop' if m.group(1) == 'cop' else 'm'))

for fn in ('simitci.js', 'surprises.js'):
    src = (GAME / fn).read_text(encoding='utf-8'); A = arrays(src)
    for m in re.finditer(r"\bsay\(", src):
        call = block(src, m.end() - 1)
        if '+' in re.sub(LIT, "''", call) and "'\"' +" in call: continue
        head = call[1:call.find(',')] if ',' in call else ''
        grp = 'simit' if fn == 'simitci.js' else 'kid' if re.search(r'\bkid\b|\bkp\b', head) else 'f' if re.search(r'mom|lady', head) else 'm'
        lits = [unesc(t) for t in LIT.findall(call)]
        for name in re.findall(r"pick\(([A-Z_]+)\)", call):
            lits += [unesc(t) for t in LIT.findall(A.get(name, ''))]
        for t in lits:
            if t in KINDS or len(key(t)) < 3 or '${' in t: continue
            texts.append((t, grp))

VOICES = {   # grup → ses havuzu (metnin karmasıyla seçilir: aynı metin hep aynı sesle). "murat" = ana karakter Deniz: sokakta kullanılmaz
    'm': [('emre', 1.08), ('hakan', 1.0), ('tolga', 1.02), ('selim', 1.04), ('deniz', 1.06)],
    'cop': [('tolga', 1.05), ('hakan', 1.08)],
    'simit': [('selim', 1.12)],   # simitçi: hep aynı, olgun esnaf sesi
    'f': [('leyla', 1.05), ('zeynep', 1.04)],
    'kid': [('asli', 1.12)],
}
seen, todo = set(), []
for t, g in texts:
    k = key(t)
    if k not in seen: seen.add(k); todo.append((k, g))

if '-n' in sys.argv:   # yalnız listele
    for k, g in todo: print(g, '|', k)
    print(len(todo)); sys.exit()


def post(path, body):
    r = urllib.request.Request(API + path, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())


force = '-f' in sys.argv
man = {}
VF = ROOT / 'tools' / 'bark_voices.json'
VMAP = json.loads(VF.read_text(encoding='utf-8')) if VF.exists() else None
for k, g in todo:
    h = hashlib.md5(k.encode('utf-8')).hexdigest()[:8]
    vid, sp = VOICES[g][int(h, 16) % len(VOICES[g])]
    f = 'bark_%s.mp3' % h
    dst = OUT / f
    if dst.exists() and VMAP.get(f) != vid: dst.unlink()   # ses değişti: yeniden üret
    VMAP[f] = vid
    if not (dst.exists() and not force):
        job = post('/api/tts', dict(voice_id=vid, speed=sp, seed=int(h[:4], 16) % 97, text=k, allow_fallback=True))
        while True:
            j = json.loads(urllib.request.urlopen(API + '/api/jobs/' + job['id'], timeout=30).read())
            if j['status'] in ('done', 'error'): break
            time.sleep(1)
        if j['status'] != 'done': print('HATA', k[:40], j.get('error')); continue
        tmp = ROOT / 'tmp_bark.wav'
        urllib.request.urlretrieve(API + j['result']['wav'], tmp)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-ac', '1', '-ar', '22050', '-b:a', '56k', str(dst)], check=True)
        tmp.unlink(missing_ok=True)
        print('ok', g, vid, j['result']['engine'], j['result']['duration'], k[:50])
    man[k] = f
VF.write_text(json.dumps(VMAP, indent=0), encoding='utf-8')
(OUT / 'barks.json').write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(man), 'balon repliği')
