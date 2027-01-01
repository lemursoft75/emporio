"""Recorta las hojas de edificios a sprites con fondo transparente.
Uso: python3 arte/recortar.py CARPETA_CON_HOJAS  (hoja1, hoja2, casas-campeche, casas-cancun, casas-villahermosa, campeche, cancun, villahermosa, portada, super, fabrica-nueva, tortilleria, queseria, salsas, costura .jpg)"""
import sys, cv2, numpy as np
from PIL import Image
D, OUT = sys.argv[1], 'src/arte/'
def abre(n): return cv2.imread(f'{D}/{n}.jpg')
def alfa(im, tol):
    h, w = im.shape[:2]; g = cv2.bilateralFilter(im, 5, 12, 3); m = np.zeros((h + 2, w + 2), np.uint8)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if m[p[1] + 1, p[0] + 1] == 0: cv2.floodFill(g.copy(), m, p, 0, (tol,) * 3, (tol,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    fondo = m[1:-1, 1:-1] > 0
    # huecos blancos encerrados: arcos, cables, hojas
    n, et, st, _ = cv2.connectedComponentsWithStats(((im.min(2) >= 246) & ~fondo).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        if st[i, 4] > 40: fondo |= et == i
    a = (~fondo).astype(np.uint8)
    n, et, st, _ = cv2.connectedComponentsWithStats(a, connectivity=8)
    a = (et == 1 + st[1:, 4].argmax()).astype(np.uint8)
    return cv2.erode(a, np.ones((3, 3), np.uint8)) * 255
def guarda(im, a, nombre, ancho, q=82):
    ys, xs = np.where(a > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    o = np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), a])[y0:y1, x0:x1]; p = Image.fromarray(o)
    r = ancho / p.width; p = p.convert('RGBa').resize((ancho, round(p.height * r)), Image.LANCZOS).convert('RGBA')
    p.save(f'{OUT}{nombre}.webp', quality=q, method=6); print(nombre, p.size)
def tono(im, desde, hasta, a, sat=1.0, zona=None):
    v = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(float); m = (v[..., 0] >= desde) & (v[..., 0] <= hasta) & (v[..., 1] > 45)
    if zona is not None: m &= zona
    v[..., 0][m] = a; v[..., 1][m] = np.clip(v[..., 1][m] * sat, 0, 255); return cv2.cvtColor(v.astype(np.uint8), cv2.COLOR_HSV2BGR)
A = [['tienda', 'colonial', 'azotea'], ['torre', 'panaderia', 'botanas'], ['empacadora', None, 'granja']]
h1 = abre('hoja1'); k = 2048 / 1932
# El refrigerador imitaba una marca real: costado liso.
q = (np.array([[485.2, 408.5], [508.6, 416.6], [508.6, 505], [485.2, 494.5]]) * k).astype(np.int32)
cv2.fillConvexPoly(h1, q, (44, 48, 152), cv2.LINE_AA)
# Humo fuera: el juego dibuja el suyo.
for x0, y0, x1, y1 in [(1060, 690, 1200, 824), (870, 1290, 1060, 1394)]: h1[int(y0 * k):int(y1 * k), int(x0 * k):int(x1 * k)] = 255
def celda(im, f, c): y = [0, 660, 1270, 1932]; x = [0, 645, 1285, 1932]; return im[int(y[f] * k):int(y[f + 1] * k), int(x[c] * k):int(x[c + 1] * k)].copy()
for f in range(3):
    for c in range(3):
        if not A[f][c]: continue  # la fábrica vieja ya no se usa
        im = celda(h1, f, c); a = alfa(im, 3); guarda(im, a, A[f][c], 260)
        if A[f][c] == 'tienda':
            H, W = im.shape[:2]; z = np.zeros((H, W), bool); z[int(315 * k):int(422 * k), int(100 * k):int(385 * k)] = True
            r = tono(tono(im, 78, 100, 21, 1.9), 0, 8, 105, 1, z); r = tono(r, 172, 180, 105, 1, z); guarda(r, a, 'rival', 260)
for hoja, pre in [('hoja2', 'casa'), ('casas-campeche', 'campeche'), ('casas-cancun', 'cancun'), ('casas-villahermosa', 'villahermosa')]:
    h2 = abre(hoja)
    for f in range(3):
        for c in range(3): im = celda(h2, f, c); guarda(im, alfa(im, 3), f'{pre}{f * 3 + c}', 260)
for n, w in [('campeche', 760), ('cancun', 700), ('villahermosa', 700)]: 
    im = abre(n); a = alfa(im, 3); e = im.shape[1] / 2000; P = lambda *p: (np.array(p) * e).astype(np.int32)
    # Las paredes blancas del hotel se confunden con el fondo: se rellenan a mano.
    if n == 'cancun':
        for p in [P((466, 522), (812, 632), (1160, 535), (1162, 730), (1330, 690), (1330, 950), (1160, 1010), (812, 1105), (472, 950)), P((1097, 425), (1350, 505), (1592, 432), (1586, 850), (1340, 945))]: cv2.fillPoly(a, [p], 255)
    if n == 'campeche': cv2.fillPoly(a, [P((0, 1101), (62, 1131), (575, 1366), (575, 1500), (0, 1500))], 0)
    guarda(im, a, n, w)
p = Image.open(f'{D}/portada.jpg').convert('RGB'); p.resize((1500, round(1500 * p.height / p.width)), Image.LANCZOS).save(OUT + 'portada.webp', quality=72, method=6)
# El supermercado: sus muros claros se rellenan para no perderlos con el fondo.
im = abre('super'); a = alfa(im, 3); e = im.shape[1] / 1932
cv2.fillPoly(a, [(np.array([(373, 680), (966, 342), (1629, 716), (1629, 1052), (1790, 1140), (1790, 1172), (966, 1637), (142, 1172), (142, 1140), (373, 1015)]) * e).astype(np.int32)], 255); guarda(im, a, 'super', 320)
# La fábrica nueva: contorno a mano, sin el humo, que lo pone el juego.
im = abre('fabrica-nueva'); e = im.shape[1] / 1932; a = np.zeros(im.shape[:2], np.uint8)
cv2.fillPoly(a, [(np.array([(102, 1115), (250, 1036), (250, 935), (415, 848), (408, 732), (395, 722), (855, 466), (855, 330), (880, 321), (905, 332), (905, 438), (965, 403), (1128, 408), (1128, 494), (1278, 496), (1280, 580), (1325, 582), (1330, 590), (1345, 565), (1380, 558), (1425, 580), (1428, 592), (1555, 692), (1546, 712), (1546, 945), (1600, 932), (1696, 985), (1696, 1045), (1830, 1118), (1830, 1152), (966, 1641), (102, 1150)]) * e).astype(np.int32)], 255); guarda(im, a, 'fabrica', 320)
# Talleres de tortilla, queso, salsa y costura: el mismo edificio; se pinta la fachada turquesa para distinguirlos en el mapa.
TALLER = [(97, 1118), (258, 1024), (258, 1008), (285, 996), (273, 990), (273, 745), (255, 730), (255, 698), (273, 690), (273, 662), (880, 312), (880, 262), (900, 260), (925, 235), (966, 227), (1000, 232), (1038, 260), (1040, 290), (1260, 424), (1260, 420), (1294, 405), (1328, 420), (1330, 464), (1658, 662), (1658, 1016), (1834, 1118), (1834, 1150), (966, 1692), (97, 1148)]
MUROS = [[(273, 664), (640, 880), (672, 905), (966, 1077), (966, 1195), (925, 1178), (925, 1148), (655, 988), (617, 962), (375, 818), (366, 850), (393, 880), (393, 1030), (273, 1015)], [(620, 1000), (655, 1012), (665, 1190), (620, 1188)],
  [(966, 1077), (1262, 905), (1290, 868), (1658, 664), (1658, 965), (1545, 1000), (1543, 872), (1564, 850), (1550, 822), (1312, 965), (1312, 1205), (1266, 1205), (1266, 1035), (1286, 1005), (1275, 988), (1008, 1148), (1008, 1175), (1000, 1375), (966, 1375)]]
for n, tinte, sat in (('tortilleria', 48, 105), ('queseria', 106, 120), ('salsas', 4, 150), ('costura', 142, 95)):
    im = abre(n); e = im.shape[1] / 1932; a = np.zeros(im.shape[:2], np.uint8); z = a.copy()
    cv2.fillPoly(a, [(np.array(TALLER) * e).astype(np.int32)], 255)
    for m in MUROS: cv2.fillPoly(z, [(np.array(m) * e).astype(np.int32)], 1)
    v = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = z > 0; v[..., 0][m] = tinte; v[..., 1][m] = np.clip(v[..., 1][m] * 0.35 + sat * 0.75, 0, 255)
    guarda(cv2.cvtColor(v, cv2.COLOR_HSV2BGR), a, n, 260)
# Oficina pequeña: también se quita el blanco encerrado entre la bicicleta, el poste y los tubos del tinaco.
im = abre('oficinita'); e = im.shape[1] / 1932; f = alfa(im, 3); n, et, st, _ = cv2.connectedComponentsWithStats(((im.min(2) >= 244) & (f > 0)).astype(np.uint8), connectivity=4)
for i in range(1, n):
    if st[i, 4] > 40 and (st[i, 0] < 520 * e and st[i, 1] > 800 * e or st[i, 1] < 480 * e): f[et == i] = 0
guarda(im, f, 'oficinita', 260)
