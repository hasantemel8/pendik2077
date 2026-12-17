# Anlatıcı seslerini yerel "Ses Atölyesi" API'siyle (http://127.0.0.1:8000) üretir.
# Kullanım: python tools/make_vo.py [anahtar ...]   (boşsa hepsi; var olanlar atlanır, -f ile yeniden üret)
# Çıktı: game/audio/vo/<dosya>.mp3  (mono, 22.05 kHz, 64 kbps)
import json, sys, time, subprocess, urllib.request, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINES = json.loads((ROOT / 'tools' / 'vo_lines.json').read_text(encoding='utf-8'))
OUT = ROOT / 'game' / 'audio' / 'vo'; OUT.mkdir(parents=True, exist_ok=True)
API = 'http://127.0.0.1:8000'
import os
VOICE, SEED = 'kerem', int(os.environ.get('VO_SEED', 4242))

TR = str.maketrans('çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU')
def fname(key):
    return re.sub(r'[^a-z0-9_]+', '_', key.translate(TR).lower()).strip('_')

def post(path, body):
    r = urllib.request.Request(API + path, data=json.dumps(body).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())

def get(path):
    return json.loads(urllib.request.urlopen(API + path, timeout=30).read())

force = '-f' in sys.argv
keys = [a for a in sys.argv[1:] if a != '-f'] or [k for k in LINES if not k.startswith('_')]
manifest = {}
for k in [k for k in LINES if not k.startswith('_')]:
    manifest[k] = fname(k) + '.mp3'
for k in keys:
    dst = OUT / manifest[k]
    if dst.exists() and not force:
        print('var:', k); continue
    job = post('/api/tts', {'text': LINES[k], 'voice_id': VOICE, 'speed': 0.95, 'seed': SEED, 'allow_fallback': False})
    while True:
        j = get('/api/jobs/' + job['id'])
        if j['status'] in ('done', 'error'): break
        time.sleep(1)
    if j['status'] != 'done':
        print('HATA', k, j.get('error'), j.get('attempts')); continue
    src = ROOT / 'tmp_vo.wav'
    urllib.request.urlretrieve(API + j['result']['wav'], src)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(src), '-ac', '1', '-ar', '22050', '-b:a', '64k', str(dst)], check=True)
    src.unlink(missing_ok=True)
    print('ok:', k, j['result']['engine'], j['result']['duration'], 's')
(OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
