"""Recorta la hoja de 12 logotipos (4 x 3) y quita el fondo. Uso: logos.py hoja.jpg destino"""
import sys
import numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); W, H = im.size
for k in range(12):
    x, y = k % 4, k // 4; m = .02
    a = np.asarray(im.crop((int((x + m) * W / 4), int((y + m) * H / 3), int((x + 1 - m) * W / 4), int((y + 1 - m) * H / 3)))).astype(float)
    fondo = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), axis=0)
    alfa = np.clip((np.abs(a - fondo).max(axis=2) - 14) / 60, 0, 1)
    ys, xs = np.where(alfa > .5); l = max(np.ptp(ys), np.ptp(xs)) + 9; cy, cx = (ys.min() + ys.max()) // 2, (xs.min() + xs.max()) // 2
    # Recupera el color original de los bordes mezclados con el fondo
    rgb = np.clip((a - fondo * (1 - alfa[..., None])) / np.maximum(alfa[..., None], .02), 0, 255)
    o = Image.fromarray(np.dstack([rgb, alfa * 255]).astype('uint8'), 'RGBA').crop((cx - l // 2, cy - l // 2, cx + l // 2, cy + l // 2))
    o.resize((144, 144), Image.LANCZOS).save(f'{sys.argv[2]}/{k + 1:02}.webp', quality=90, method=6)
