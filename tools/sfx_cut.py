# Sonniss GDC 2026 paketinden oyunun ihtiyaç duyduğu sesleri kesip küçük OGG'lere çevirir.
#   python tools/sfx_cut.py <ham_wav_klasörü>
# Çıktı: game/audio/sfx/<ad>_<n>.ogg ve game/audio/sfx/manifest.json  ({ ad: { files:[...], loop:bool } })
# Modlar:
#   hits  — sessizlik tespitiyle tek tek darbelere böler (en fazla n tane, her biri en fazla maxd sn)
#   seg   — [a, b] aralığını tek parça alır
#   loop  — [a, b] aralığını döngü için alır (uçlara kısa fade)
import json, os, re, subprocess, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'game', 'audio', 'sfx')
SPEC = [
    # ad,            dosya adında geçen,            mod,   ayarlar
    ('dog_bark',      'Dog Barks, Multiple',          'hits', dict(n=6, maxd=1.0, gap=0.12, db=-32)),
    ('barber_snip',   'Hair Scissor, Snips',          'seg',  dict(a=0.0, b=2.6)),
    ('barber_trim',   'Wahl Sterling Trimmer',        'seg',  dict(a=4.0, b=9.0)),
    ('spray',         'Spray Bottle, Spray',          'seg',  dict(a=0.0, b=0.52)),
    ('punch',         'Punch, Body',                  'hits', dict(n=4, maxd=0.55, gap=0.08, db=-30)),
    ('baton',         'Spear And Stick Impact',       'hits', dict(n=8, maxd=0.6, gap=0.08, db=-30)),
    ('fire_loop',     'Fire Crackling, Popping',      'loop', dict(a=30.0, b=46.0)),
    ('shutter',       'Large Metal Box, Drag',        'hits', dict(n=3, maxd=3.2, gap=0.35, db=-38)),
    ('metal_bang',    'Metal Bangs, Metal Hits',      'hits', dict(n=8, maxd=1.4, gap=0.15, db=-30)),
    ('hum_fluor',     'Electricity Hum, Lightbulb',   'loop', dict(a=8.0, b=22.0)),
    ('latch',         'Click Deep Mechanism Latch',   'seg',  dict(a=0.0, b=0.45)),
    ('amb_day',       'Downtown Construction Traffic', 'loop', dict(a=20.0, b=44.0)),
    ('amb_court',     'City Courtyard Calm Street',   'loop', dict(a=30.0, b=54.0)),
    ('amb_night',     'City Nightlife Ext Street',    'loop', dict(a=20.0, b=44.0)),
    ('boat_idle',     'Diesel Engine Boat Idle',      'loop', dict(a=2.0, b=22.0)),
    ('train_pass',    'Electric Train Passby',        'seg',  dict(a=0.0, b=45.5)),
    ('rain_loop',     'Rain Medium Exterior Splatter', 'loop', dict(a=40.0, b=64.0)),
    ('thunder',       'Texas Rain Thunder',           'seg',  dict(a=0.0, b=9.0)),
    ('thunder_in',    'Interior Thunder Rumble',      'seg',  dict(a=0.0, b=12.0)),
    ('splat',         'Hit Blood Spill Splat',        'seg',  dict(a=0.0, b=0.35)),
    ('gore_smash',    'Gore Designed Transient',      'seg',  dict(a=0.0, b=1.8)),
    ('baton_swing',   'SWING IMPACTS Quick Heavy',    'hits', dict(n=8, maxd=1.0, gap=0.25, db=-35)),
    ('radio_static',  'Radio Ham Loop Static',        'loop', dict(a=2.0, b=14.0)),
    ('walla_cafe',    'Pub Walla Atmos, Restaurant',  'loop', dict(a=20.0, b=44.0)),
    ('rain_window',   'Heavy Rain on Window',         'loop', dict(a=2.0, b=26.0)),
    ('waves',         'Medium Waves at Pebble Beach', 'loop', dict(a=30.0, b=54.0)),
    ('car_interior',  'TownDrivingAmbience06',        'loop', dict(a=5.0, b=29.0)),
    ('beep_med',      'Thermometer_Beep11',           'seg',  dict(a=0.0, b=0.25)),
    ('fireworks',     'SBfa_Fireworks 001',           'hits', dict(n=6, maxd=3.0, gap=0.4, db=-36)),
    ('walla_crowd',   'Dense Immersive Group of Adults', 'loop', dict(a=5.0, b=29.0)),
    ('car_door',      'Car Door Open and Close',      'hits', dict(n=2, maxd=1.4, gap=0.3, db=-36)),
    ('moto_horn',     'Honda CB500F Horn',            'seg',  dict(a=0.0, b=1.3)),
    ('moto_pass',     'Kawasaki Ninja ZX 10R Pass By', 'seg', dict(a=0.0, b=12.0)),
    ('traffic_pass',  'Traffic Multiple Cars Passing', 'loop', dict(a=0.0, b=18.0)),
    ('train_pass',    'Train Electric Passenger By Close', 'seg', dict(a=0.0, b=45.0)),
    ('truck_pass',    'Freight Truck Pass By',        'seg',  dict(a=0.0, b=5.2)),
    ('panting',       'Panting Male',                 'loop', dict(a=0.5, b=8.5)),
    ('cry_f',         'Crying Female',                'seg',  dict(a=0.0, b=4.3)),
    ('whistle',       'Whistle Male',                 'seg',  dict(a=0.0, b=2.4)),
    ('wind_rattle',   'Wind Strong Metal Rattle',     'loop', dict(a=10.0, b=34.0)),
    ('door_metal',    'StairWellDoor01',              'seg',  dict(a=0.0, b=3.0)),
]

def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *a], check=True)
def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip())

def onsets(f, gap, db):
    # sessizlik bitişleri = darbe başlangıçları
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', f'silencedetect=noise={db}dB:d={gap}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    ev = []
    t0 = 0.0 if (not starts or starts[0] > 0.05) else None
    if t0 is not None: ev.append(0.0)
    ev += ends
    out = []
    D = dur(f)
    for i, s in enumerate(ev):
        e = ev[i + 1] - 0.01 if i + 1 < len(ev) else D   # kuyruk: bir sonraki darbeye kadar
        if e - s > 0.04: out.append((max(0, s - 0.01), e))
    return out

def enc(src, dst, a, b, fade_in=0.004, fade_out=0.03, loop=False):
    d = b - a
    fo = 0.25 if loop else min(fade_out, d * 0.3)
    fi = 0.25 if loop else fade_in
    af = f'atrim={a}:{b},asetpts=N/SR/TB,afade=t=in:d={fi},afade=t=out:st={max(0, d - fo)}:d={fo},loudnorm=I=-16:TP=-1.5:LRA=11'
    try: ff('-i', src, '-af', af, '-ar', '44100', '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', dst)
    except subprocess.CalledProcessError:   # mono kaynak: pan filtresi yok
        af = af.replace('', '')
        ff('-i', src, '-af', af, '-ar', '44100', '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', dst)

def main(raw):
    os.makedirs(OUT, exist_ok=True)
    mf = os.path.join(OUT, 'manifest.json')
    man = json.load(open(mf, encoding='utf8')) if os.path.exists(mf) else {}
    wavs = glob.glob(os.path.join(raw, '*.wav'))
    for name, key, mode, o in SPEC:
        src = next((w for w in wavs if key in os.path.basename(w)), None)
        if not src: continue
        for old in glob.glob(os.path.join(OUT, name + '_*.ogg')): os.remove(old)
        files = []
        if mode == 'hits':
            for i, (s, e) in enumerate(onsets(src, o['gap'], o['db'])[:o['n']]):
                fn = f'{name}_{i}.ogg'; enc(src, os.path.join(OUT, fn), s, min(e, s + o['maxd'])); files.append(fn)
        else:
            fn = f'{name}_0.ogg'; enc(src, os.path.join(OUT, fn), o['a'], min(o['b'], dur(src)), loop=(mode == 'loop')); files.append(fn)
        man[name] = {'files': files, 'loop': mode == 'loop'}
        print(name, len(files))
    json.dump(man, open(mf, 'w', encoding='utf8'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    main(sys.argv[1])
