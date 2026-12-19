# Hemşire seslenmelerini (acil vaka brifingi, karar, soru-cevap) yerel "Ses Atölyesi" ile seslendirir.
# Metinler: tools/vo_nurse.json  →  game/audio/vo/nurse.json + n_<anahtar>.mp3
# Kullanım: python tools/make_nurse_vo.py [-f] [anahtar ...]
import json, sys, time, subprocess, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
LINES = json.loads((ROOT / 'tools' / 'vo_nurse.json').read_text(encoding='utf-8'))
OUT = ROOT / 'game' / 'audio' / 'vo'
API = 'http://127.0.0.1:8000'
VOICES = {  # hepsi yazgı-tts-1 (Apache-2.0); Ece hikâyedeki sesiyle aynı
    'ece': {'voice_id': 'defne', 'speed': 1.1, 'seed': 31},
    'zeynep': {'voice_id': 'elif', 'speed': 1.08, 'seed': 41},
    'merve': {'voice_id': 'sevgi', 'speed': 1.08, 'seed': 51},
}
_cv = ROOT / 'tools' / 'vo_consult_voices.json'   # konsültanlar + Dr. Deniz (tools/make_consult_data.py)
if _cv.exists(): VOICES.update(json.loads(_cv.read_text(encoding='utf-8')))
_jv = ROOT / 'tools' / 'vo_junior_voices.json'   # çömez asistanlar (tools/make_junior_data.py)
if _jv.exists(): VOICES.update(json.loads(_jv.read_text(encoding='utf-8')))
def post(p, b):
    r = urllib.request.Request(API + p, data=json.dumps(b).encode(), headers={'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(r, timeout=30).read())
force = '-f' in sys.argv
only = [a for a in sys.argv[1:] if a != '-f']
man = {}
for k, v in LINES.items():
    f = 'n_' + k + '.mp3'; man[k] = f; dst = OUT / f
    if (dst.exists() and not force) or (only and k not in only): continue
    job = post('/api/tts', dict(VOICES[v['who']], text=v['t'], allow_fallback=False))
    while True:
        j = json.loads(urllib.request.urlopen(API + '/api/jobs/' + job['id'], timeout=30).read())
        if j['status'] in ('done', 'error'): break
        time.sleep(0.7)
    if j['status'] != 'done': print('HATA', k, j.get('error')); continue
    tmp = ROOT / 'tmp_vo.wav'; urllib.request.urlretrieve(API + j['result']['wav'], tmp)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-ac', '1', '-ar', '22050', '-b:a', '64k', str(dst)], check=True)
    tmp.unlink(missing_ok=True); print('ok', k, j['result']['duration'])
(OUT / 'nurse.json').write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding='utf-8')
