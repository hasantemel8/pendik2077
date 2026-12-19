"""Kahraman izleyici: '3d modelle/outputs' altındaki EN YENİ kahraman klasörünü bulur ve oyunun hero.glb'sini Blender'da yeniden üretir.

Kullanım (proje kökünden):  python tools/watch_hero.py          (sürekli izler)
                           python tools/watch_hero.py --once   (en yeni kahramanı bir kez üretip çıkar)
                           python tools/watch_hero.py --which  (hangi dosyayı seçeceğini yazar, üretmez)

İzleme kuralı:
- outputs/ altındaki her klasöre bakılır. Klasör adında "eski" (yedekler) ya da "asistan" (asistan doktor modelleri) geçenler atlanır.
- Kahraman dosyası: önce kahraman_animasyonlu.glb, yoksa adında "animasyonlu" geçen ilk .glb, o da yoksa kahraman_iskeletli.glb.
  Bunlardan hiçbiri olmayan klasör (prop, demo vb.) kahraman sayılmaz.
- En yeni = kahraman dosyasının değişme tarihi en yeni olan klasör. Yeni klasör açılınca ya da en yeni klasördeki dosya değişince
  yeniden üretilir.
- Dosya hâlâ yazılıyorsa boyutu ve tarihi 20 sn boyunca sabit kalana dek beklenir.
- Önceki hero.glb models/gta/hero_prev.glb olarak saklanır; üretim başarısız olursa geri yüklenir ve o sürüm bir daha denenmez
  (dosya yeniden değişene dek).
- Son üretilen kaynak tools/watch_hero.state'te tutulur: izleyici yeniden başlayınca aynı dosyayı boşuna üretmez.
- Günlük: tools/watch_hero.log
"""
import json, os, shutil, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUTS = os.environ.get('HERO_OUTPUTS') or 'C:/Users/Monster/Desktop/3d modelle/outputs'
BLENDER = 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe'
HERO_PY = os.path.join(ROOT, 'tools', 'blender', 'hero.py')
OUT = os.path.join(ROOT, 'models', 'gta', 'hero.glb')
PREV = os.path.join(ROOT, 'models', 'gta', 'hero_prev.glb')
LOG = os.path.join(ROOT, 'tools', 'watch_hero.log')
STATE = os.path.join(ROOT, 'tools', 'watch_hero.state')
POLL, SETTLE = 10, 20


def log(msg):
    line = time.strftime('%Y-%m-%d %H:%M:%S ') + msg
    try: print(line, flush=True)
    except Exception: pass   # konsol kodlaması Türkçe/özel karakter basamazsa günlük yine yazılır
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


def stat(p):
    try:
        s = os.stat(p); return (s.st_mtime, s.st_size)
    except OSError:
        return (0, 0)


def hero_file(d):
    try:
        names = os.listdir(d)
    except OSError:
        return None
    glbs = [n for n in names if n.lower().endswith('.glb')]
    for pick in (lambda n: n.lower() == 'kahraman_animasyonlu.glb', lambda n: 'animasyonlu' in n.lower(), lambda n: n.lower() == 'kahraman_iskeletli.glb'):
        hit = sorted(n for n in glbs if pick(n))
        if hit: return os.path.join(d, hit[0]).replace('\\', '/')
    return None


def newest():
    best, bt = None, 0
    try:
        dirs = [os.path.join(OUTPUTS, n) for n in os.listdir(OUTPUTS)]
    except OSError:
        return None
    for d in dirs:
        if not os.path.isdir(d) or any(k in os.path.basename(d).lower() for k in ('eski', 'asistan')): continue
        f = hero_file(d)
        if not f: continue
        t = max(stat(f)[0], os.path.getmtime(d))
        if t > bt: best, bt = f, t
    return best


def settle(f):
    """Dosyanın boyutu ve tarihi SETTLE sn sabit kalana dek bekle (dışa aktarım yarım kalmasın)."""
    last = stat(f)
    while True:
        time.sleep(SETTLE)
        now = stat(f)
        if now == last and now[1] > 0: return now
        log('Dosya hâlâ yazılıyor, bekleniyor… (%s, %d bayt)' % (os.path.basename(os.path.dirname(f)), now[1]))
        last = now


def load_state():
    try:
        with open(STATE, encoding='utf-8') as fh: return json.load(fh)
    except Exception:
        return {}


def save_state(f, st, ok):
    with open(STATE, 'w', encoding='utf-8') as fh: json.dump({'src': f, 'mtime': st[0], 'size': st[1], 'ok': ok}, fh, ensure_ascii=False)


def build(src):
    if os.path.exists(OUT): shutil.copy2(OUT, PREV)
    log('Yeniden üretiliyor: %s' % src)
    env = dict(os.environ, HERO_SRC=src)
    r = subprocess.run([BLENDER, '-b', '--factory-startup', '--python-exit-code', '1', '-P', HERO_PY],
                       capture_output=True, text=True, encoding='utf-8', errors='replace', env=env)
    lines = (r.stdout + r.stderr).splitlines()
    ex = next((l for l in lines if l.startswith('EXPORTED')), None)
    if r.returncode == 0 and ex:
        for l in lines:
            if l.startswith(('BOY', 'YENI BOY', 'ZEMIN', 'KENDI KLIBI', 'ATILDI')): log('  ' + l)
        log('TAMAM ' + ex)
        return True
    err = [l for l in lines if 'Error' in l or l.startswith('Traceback')]
    log('HATA (kod %s): %s' % (r.returncode, ' | '.join(err[-4:]) or (r.stderr or r.stdout)[-400:]))
    if os.path.exists(PREV):
        shutil.copy2(PREV, OUT); log('Önceki hero.glb geri yüklendi.')
    return False


def run_if_needed(f, force=False):
    st = settle(f)
    S = load_state()
    if not force and S.get('src') == f and S.get('mtime') == st[0] and S.get('size') == st[1]:
        return
    ok = build(f)
    save_state(f, st, ok)


def main():
    if '--which' in sys.argv:
        print(newest()); return
    if '--once' in sys.argv:
        f = newest()
        if not f: log('Kahraman klasörü bulunamadı.'); sys.exit(1)
        run_if_needed(f, force=True); sys.exit(0 if load_state().get('ok') else 1)
    cur = newest()
    log('İzleniyor: %s altındaki en yeni kahraman: %s' % (OUTPUTS, cur))
    if cur:
        S = load_state()
        if not S:   # ilk çalışma: oyundaki model bu kaynaktan yeniyse yeniden üretme
            st = stat(cur)
            if os.path.getmtime(OUT) > st[0] if os.path.exists(OUT) else False: save_state(cur, st, True)
        run_if_needed(cur)
    seen = (cur, stat(cur) if cur else None)
    while True:
        time.sleep(POLL)
        f = newest()
        if not f: continue
        now = (f, stat(f))
        if now != seen:
            if f != seen[0]: log('Yeni kahraman klasörü: %s' % os.path.dirname(f))
            else: log('Değişiklik algılandı: %s' % f)
            run_if_needed(f)
            seen = (f, stat(f))


if __name__ == '__main__':
    main()
