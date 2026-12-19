# Konuşma seslerinin başındaki/sonundaki sessizliği kırpar (diyaloglar arası boşluk kalmasın).
# Kullanım: python tools/trim_vo.py [önek ...]   (varsayılan: n_cg_ n_cs_ n_jr_ n_ece_noans n_ece_kase)
import sys, subprocess
from pathlib import Path
VO = Path(__file__).resolve().parent.parent / 'game' / 'audio' / 'vo'
pre = sys.argv[1:] or ['n_cg_', 'n_cs_', 'n_jr_', 'n_ece_noans', 'n_ece_kase']
AF = 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse'
n = 0
for f in sorted(VO.glob('n_*.mp3')):
    if not any(f.name.startswith(p) for p in pre): continue
    tmp = f.with_suffix('.tmp.mp3')
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(f), '-af', AF, '-ac', '1', '-ar', '22050', '-b:a', '64k', str(tmp)])
    if r.returncode == 0 and tmp.stat().st_size > 2000: tmp.replace(f); n += 1
    else: tmp.unlink(missing_ok=True)
print('kırpıldı', n)
