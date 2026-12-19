# Çömez asistanların hasta sunumu: her vaka için kısa, sesli özet (yaş, cinsiyet, şikâyet, vitaller, öyküden bir cümle).
# Çıktı: game/pres_data.js (metin + ses anahtarı) ve tools/vo_nurse.json'a jr_pc_* / jr_bed_* anahtarları.
# Sonra: python tools/make_nurse_vo.py && python tools/trim_vo.py
import json, re, subprocess, hashlib
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
JS = "import('file:///" + str(ROOT / 'game' / 'cases.js').replace('\\', '/') + "').then(m => process.stdout.write(JSON.stringify(m.CASES.map(c => ({id: c.id, age: c.age, sex: c.sex, cc: c.cc, vit: c.vit, story: c.story})))))"
CASES = json.loads(subprocess.run(['node', '--input-type=module', '-e', JS], capture_output=True, text=True, encoding='utf-8', check=True).stdout)

B = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz']
O = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan']
def tr(n):
    n = int(n)
    if n == 0: return 'sıfır'
    out = []
    if n >= 1000:
        k = n // 1000; out.append('bin' if k == 1 else tr(k) + ' bin'); n %= 1000
    if n >= 100:
        h = n // 100; out.append('yüz' if h == 1 else B[h] + ' yüz'); n %= 100
    if n >= 10: out.append(O[n // 10]); n %= 10
    if n: out.append(B[n])
    return ' '.join(out)
def words(s):
    s = re.sub(r'%\s*(\d+(?:,\d+)?)', lambda m: 'yüzde ' + m.group(1), s)
    s = re.sub(r'(\d+)/(\d+)', lambda m: f'{tr(m.group(1))}e {tr(m.group(2))}' if False else f'{m.group(1)} {m.group(2)}', s)
    s = re.sub(r'(\d+),(\d+)', lambda m: tr(m.group(1)) + ' virgül ' + tr(m.group(2)), s)
    s = re.sub(r'\d+', lambda m: tr(m.group(0)), s)
    return s.replace('  ', ' ')

def summary(c):
    v = c.get('vit') or []
    sx = str(c.get('sex') or '').lower().replace('erkek', 'erkek').replace('kadın', 'kadın')
    sents = re.split(r'(?<=\.)\s+', str(c.get('story') or ''))
    sents = [x for x in sents if x and 'yaşında' not in x]
    st = sents[0] if sents else ''
    if len(sents) > 1 and len((st + ' ' + sents[1]).split()) <= 30: st += ' ' + sents[1]
    if len(st.split()) > 30:   # uzun cümle: son virgül / noktalı virgülde kes
        cut = ' '.join(st.split()[:28]); i = max(cut.rfind(','), cut.rfind(';'))
        st = (cut[:i] if i > 40 else cut).rstrip(',; ') + '.'
    vit = []
    if len(v) > 0 and v[0] not in (None, ''): vit.append(f'nabız {v[0]}')
    if len(v) > 1 and v[1]: vit.append(f'tansiyon {v[1]}')
    if len(v) > 2 and v[2]: vit.append(f'satürasyon yüzde {v[2]}')
    txt = f"{c['age']} yaşında {sx} hasta, {str(c.get('cc') or '').rstrip('.').lower()}. " + (', '.join(vit).capitalize() + '.' if vit else '')
    return txt.strip()

lines = json.loads((ROOT / 'tools' / 'vo_nurse.json').read_text(encoding='utf-8'))
pres = {}
for c in CASES:
    t = summary(c); h = hashlib.md5(c['id'].encode()).hexdigest()[:8]
    pres[c['id']] = [h, t]
    for j in ('berk', 'dilara'): lines[f'jr_pc_{j}_{h}'] = {'who': f'j_{j}', 't': words(t)}
for j in ('berk', 'dilara'):
    for n in range(1, 9): lines[f'jr_bed_{j}_{n}'] = {'who': f'j_{j}', 't': f'Hocam, {tr(n)} numaradaki hasta.'}
(ROOT / 'tools' / 'vo_nurse.json').write_text(json.dumps(lines, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'game' / 'pres_data.js').write_text('// tools/make_pres_vo.py üretir: asistan sunum özetleri [ses anahtarı eki, metin]\nexport const PRES = ' + json.dumps(pres, ensure_ascii=False) + ';\n', encoding='utf-8')
print('vaka', len(pres), 'örnek:', list(pres.values())[0][1], '|', words(list(pres.values())[0][1]))
