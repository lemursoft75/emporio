"""Recorta el interior de la tienda y a su gente.
Uso: python3 arte/interior.py CARPETA  (interior.jpg, trabajadores.jpg, clientes.jpg)"""
import sys, cv2, numpy as np
from PIL import Image
D, OUT = sys.argv[1], 'src/interior/'
def guarda(im, a, nombre, alto=None, ancho=None, q=84):
    ys, xs = np.where(a > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    p = Image.fromarray(np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), a])[y0:y1, x0:x1])
    r = alto / p.height if alto else ancho / p.width
    p.convert('RGBa').resize((round(p.width * r), round(p.height * r)), Image.LANCZOS).convert('RGBA').save(f'{OUT}{nombre}.webp', quality=q, method=6); print(nombre, p.size, '->', (round(p.width * r), round(p.height * r)))
# La tienda es un hexágono limpio: se recorta con regla para no perder lo blanco de adentro.
im = cv2.imread(f'{D}/interior.jpg'); e = im.shape[1] / 1932; a = np.zeros(im.shape[:2], np.uint8)
cv2.fillPoly(a, [(np.array([(143, 713), (965, 258), (1789, 713), (1789, 1209), (965, 1675), (143, 1209)]) * e).astype(np.int32)], 255); guarda(im, a, 'tienda', ancho=1300, q=80)
def persona(im):
    h, w = im.shape[:2]; m = np.zeros((h + 2, w + 2), np.uint8); g = cv2.bilateralFilter(im, 5, 12, 3)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]: cv2.floodFill(g.copy(), m, p, 0, (4,) * 3, (4,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    f = (m[1:-1, 1:-1] > 0) | (im.min(2) >= 252)
    n, et, st, _ = cv2.connectedComponentsWithStats(f.astype(np.uint8), connectivity=4); b = np.zeros((h, w), np.uint8)
    for i in range(1, n):
        if st[i, 4] > 60: b[et == i] = 1
    n, et, st, _ = cv2.connectedComponentsWithStats(1 - b, connectivity=8); a = (et == 1 + st[1:, 4].argmax()).astype(np.uint8)
    return cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)) * 255, (3, 3), 0)
T = [['mcaja', 'msurte', 'mbarre', 'mmanda'], ['hcaja', 'hsurte', 'hbarre', 'hmanda']]
C = [['senora', 'joven', 'oficina', 'enfermera'], ['senor', 'estudiante', 'obrero', 'molesto']]
for hoja, N, x in [('trabajadores', T, [0, 500, 1000, 1500, 2000]), ('clientes', C, [200, 620, 1000, 1360, 1800])]:
    im = cv2.imread(f'{D}/{hoja}.jpg'); e = im.shape[1] / 2000
    for f in range(2):
        for c in range(4):
            q = im[int([0, 500][f] * e):int([500, 1000][f] * e), int(x[c] * e):int(x[c + 1] * e)].copy(); a = persona(q)
            if N[f][c] == 'estudiante':  # la etiqueta roja del refresco recordaba a una marca
                z = q[int(180 * e):int(228 * e), int(110 * e):int(146 * e)]; v = cv2.cvtColor(z, cv2.COLOR_BGR2HSV); r = ((v[..., 0] < 12) | (v[..., 0] > 170)) & (v[..., 1] > 90) & (v[..., 2] > 110); v[..., 0][r] = 75; z[:] = cv2.cvtColor(v, cv2.COLOR_HSV2BGR)
            guarda(q, a, N[f][c], alto=230)
