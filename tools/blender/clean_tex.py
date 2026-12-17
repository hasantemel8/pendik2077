# TripoSR araç dokusu temizliği: leke/kir/benek ve gömülü gölgeleri al, renkleri fabrika boyası gibi düzle
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src, cv2.IMREAD_UNCHANGED); a = im[..., 3:] if im.shape[2] == 4 else None; im = im[..., :3]
x = cv2.medianBlur(im, 5)                                   # benek/kir
for _ in range(3): x = cv2.bilateralFilter(x, 9, 40, 9)       # düz panel, kenarlar (cam, far, ızgara) korunur
x = cv2.edgePreservingFilter(x, flags=1, sigma_s=40, sigma_r=0.35)
hsv = cv2.cvtColor(x, cv2.COLOR_BGR2HSV).astype(np.float32)
v = hsv[..., 2]; bright = cv2.GaussianBlur(v, (0, 0), 25)    # gömülü gölgeyi azalt: yerel parlaklığı kısmen dengele
hsv[..., 2] = np.clip(v * (0.55 + 0.45 * (np.median(v) / np.maximum(bright, 1))), 0, 255)
hsv[..., 1] = np.clip(hsv[..., 1] * 1.12, 0, 255)
x = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
# cam: UV çokgenlerini koyu, hafif mavi-yeşil füme cama boya (yansıma için dokunun %25'i kalır)
if len(sys.argv) > 3:
    import json
    h, w = x.shape[:2]; m = np.zeros((h, w), np.uint8)
    for poly in json.load(open(sys.argv[3])): cv2.fillPoly(m, [np.int32([[u * w, v * h] for u, v in poly])], 255)
    m = cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)), (0, 0), 1.2).astype(np.float32)[..., None] / 255
    tint = np.zeros_like(x, np.float32); tint[:] = (38, 34, 28)    # BGR koyu füme
    x = (x.astype(np.float32) * (1 - m * 0.82) + tint * m * 0.82).clip(0, 255).astype(np.uint8)
if a is not None: x = np.dstack([x, a])
cv2.imwrite(dst, x)
