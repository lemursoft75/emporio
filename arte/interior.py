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
# Cada local es un hexágono limpio: se recorta con regla para no perder lo blanco de adentro.
LOCALES = {'chica': [(99, 819), (966, 290), (1833, 819), (1833, 1116), (966, 1653), (99, 1117)], 'tienda': [(99, 768), (966, 248), (1833, 768), (1833, 1149), (966, 1691), (99, 1149)], 't-pan': [(99, 768), (966, 248), (1833, 768), (1833, 1149), (966, 1691), (99, 1149)], 't-botanas': [(99, 768), (966, 248), (1833, 768), (1833, 1149), (966, 1691), (99, 1149)], 'gerencias': [(101, 848), (966, 323), (1831, 848), (1831, 1097), (966, 1631), (101, 1099)], 'direccion': [(98, 850), (966, 355), (1834, 850), (1834, 1086), (966, 1600), (98, 1088)],
  'super-dentro': [(78, 806), (966, 347), (1854, 806), (1854, 1096), (966, 1586), (78, 1096)],
  'cedis': [(141, 748), (966, 302), (1791, 746), (1791, 1174), (966, 1639), (141, 1174)]}
for n in ('masa', 'lacteos', 'salsas', 'ropa'): LOCALES['t-' + n] = LOCALES['t-pan']
# Las fábricas comparten el mismo cuarto; sin imagen propia se usa la base.
for n in ('base', 'pan', 'botanas', 'masa', 'lacteos', 'salsas', 'ropa'): LOCALES['f-' + n] = [(141, 801), (966, 339), (1791, 801), (1791, 1174), (966, 1639), (141, 1174)]
for n, p in LOCALES.items():
    im = cv2.imread(f'{D}/{n}.jpg'); e = im.shape[1] / 1932; a = np.zeros(im.shape[:2], np.uint8)
    cv2.fillPoly(a, [(np.array(p) * e).astype(np.int32)], 255); guarda(im, a, n, ancho=1500 if n == 'super-dentro' else 1300, q=78)
def persona(im):
    h, w = im.shape[:2]; m = np.zeros((h + 2, w + 2), np.uint8); g = cv2.bilateralFilter(im, 5, 12, 3)
    for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]: cv2.floodFill(g.copy(), m, p, 0, (4,) * 3, (4,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    f = (m[1:-1, 1:-1] > 0) | (im.min(2) >= 249)
    n, et, st, _ = cv2.connectedComponentsWithStats(f.astype(np.uint8), connectivity=4); b = np.zeros((h, w), np.uint8)
    for i in range(1, n):
        if st[i, 4] > 30: b[et == i] = 1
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
def tinta(p, h, sat, claro=1.0, gris=False):
    v = cv2.cvtColor(p, cv2.COLOR_BGR2HSV).astype(float); alto = np.arange(p.shape[0])[:, None] > p.shape[0] * .28; m = alto & (v[..., 1] < 70) & (v[..., 2] > 28) & (v[..., 2] < 135) if gris else (v[..., 0] > 85) & (v[..., 0] < 115) & (v[..., 1] > 70)
    v[..., 0][m] = h; v[..., 1][m] = sat; v[..., 2][m] = np.clip(v[..., 2][m] * claro, 0, 255); return cv2.cvtColor(v.astype(np.uint8), cv2.COLOR_HSV2BGR)
O = ['duena gerente1 gerente2 aux1 aux2 auxs'.split(), 'dueno gerente1 gerente2 aux1 aux2 auxs'.split()]
R = ['presi dir1 dir2 dir3 dir4 dirs'.split()] * 2
B = ['presi dir1 dir2 dir3'.split()] * 2
# Quien se sienta conserva el color de su traje al levantarse.
TRAJE = {'m': [('1', 78, 150, .8), ('2', 114, 170, .95), ('3', 100, 10, .85)], 'h': [('1', 0, 8, 1.0), ('2', 11, 110, .95), ('3', 76, 130, .95)]}
for hoja, N, W, H in [('oficina-gente', O, [0, 330, 660, 1000, 1330, 1660, 2000], [0, 336, 667]), ('directores', R, [0, 330, 660, 1000, 1330, 1660, 2000], [0, 334, 667]), ('espaldas', B, [0, 500, 1000, 1500, 2000], [0, 500, 1000])]:
    im = cv2.imread(f'{D}/{hoja}.jpg'); e = im.shape[1] / 2000
    for f in range(2):
        for c, n in enumerate(N[f]):
            q = im[int(H[f] * e):int(H[f + 1] * e), int(W[c] * e):int(W[c + 1] * e)].copy(); a = persona(q); s = 'mh'[f]
            if n in ('duena', 'dueno'): n = 'dueno'
            if n == 'dir4': continue
            alto = 210 if n in ('auxs', 'dirs') else 230
            if n == 'dirs':
                for k, h, sat, cl in TRAJE[s]: guarda(tinta(q, h, sat, cl, s == 'h'), a, f'{s}dirs{k}', alto=alto)
            else: guarda(q, a, s + n + ('b' if hoja == 'espaldas' else ''), alto=alto)
# Personal de la fábrica y del centro de distribución: solo los dibujos que usa el juego.
FA = [['hopera', 'mopera', 'hempaca', 'mempaca', 'hcarga', 'mcarga'], ['hmanda', 'mmanda', 'hmanto', 'mmanto', 'hcalidad', 'mcalidad']]
CE = [['hcaja', 'mcaja', 'hpatin', 'mdiablo', 'hlector', 'mlector'], ['hchofer', 'mchofer', 'hmanda', 'mmanda', '', 'mrecibe']]
SEIS = [0, 340, 650, 1010, 1340, 1680, 2000]
for hoja, N, W, k, b in [('fabrica-gente', FA, SEIS, 'f', ''), ('fabrica-espaldas', FA, SEIS, 'f', 'b'), ('cedis-gente', CE, [0, 340, 645, 1020, 1350, 1680, 2000], 'c', '')]:
    im = cv2.imread(f'{D}/{hoja}.jpg'); e = im.shape[1] / 2000
    for f in range(2):
        for c, n in enumerate(N[f]):
            if not n or (hoja == 'fabrica-gente' and n[1:] in ('opera', 'empaca', 'manto')): continue
            q = im[int(500 * f * e):int(500 * (f + 1) * e), int(W[c] * e):int(W[c + 1] * e)].copy(); guarda(q, persona(q), n[0] + k + n[1:] + b, alto=230)
# Más clientes: los de canasta y paseo van a las tiendas; los demás, solo al supermercado.
im = cv2.imread(f'{D}/super-clientes.jpg'); e = im.shape[1] / 2000; W = [0, 340, 690, 1030, 1330, 1690, 2000]
for f, N in enumerate([['canastam', 'canastah', 'abuela', 'abuelo', 'mama', 'papa'], ['deporte', 'musica', 'lista', 'compara', 'bolsasm', 'bolsash']]):
    for c, n in enumerate(N): q = im[int(510 * f * e):int((510 + 490 * f) * e), int(W[c] * e):int(W[c + 1] * e)].copy(); guarda(q, persona(q), n, alto=230)
def carrito(im, a):
    h, w = a.shape; ys, xs = np.where(a > 0); y0, x0, H, L = ys.min(), xs.min(), np.ptp(ys), np.ptp(xs); f = (im.min(2) >= 232) & (np.ptp(im, 2) < 10); zona = np.zeros((h, w), bool)
    zona[int(y0 + H * .4):, :int(x0 + L * .64)] = True; zona[int(y0 + H * .74):, :int(x0 + L * .8)] = True
    n, et, st, _ = cv2.connectedComponentsWithStats((f & zona).astype(np.uint8), connectivity=4); b = a.copy()
    for i in range(1, n):
        if st[i, 4] > 5: b[et == i] = 0
    return b
SU = [['mpan', 'mcarne', 'mguardia', 'msurte'], ['hpan', 'hcarne', 'hguardia', 'hsurte']]
CA = [['canastam', 'canastah', 'abuela', 'abuelo'], ['deporte', 'musica', 'lista', 'compara']]
for hoja, N, W, H, pre, suf in [('super-gente', SU, [0, 330, 660, 1000, 1330], [0, 333, 667], 's', ''), ('clientes-carrito', CA, [0, 500, 1000, 1470, 2000], [0, 565, 1125], '', 'c')]:
    im = cv2.imread(f'{D}/{hoja}.jpg'); e = im.shape[1] / 2000
    for f in range(2):
        for c, n in enumerate(N[f]):
            q = im[int(H[f] * e):int(H[f + 1] * e), int(W[c] * e):int(W[c + 1] * e)].copy(); a = persona(q); guarda(q, a if pre else carrito(q, a), n[0] + pre + n[1:] if pre else n + suf, alto=230 if pre else 262)
# Granja: contorno a mano y se quita el blanco que se cuela entre los alambres de la cerca.
im = cv2.imread(f'{D}/granja.jpg'); e = im.shape[1] / 1932; a = np.zeros(im.shape[:2], np.uint8)
cv2.fillPoly(a, [(np.array([(100, 1150), (99, 875), (130, 680), (280, 600), (640, 395), (870, 370), (960, 330), (1000, 330), (1090, 380), (1260, 480), (1600, 660), (1680, 680), (1800, 780), (1830, 870), (1831, 1142), (966, 1690)]) * e).astype(np.int32)], 255)
n, et, st, _ = cv2.connectedComponentsWithStats(((im.min(2) >= 226) & (np.ptp(im, 2) < 14)).astype(np.uint8), connectivity=4); arriba = int(900 * e)
for i in range(1, n):
    if st[i, 4] > 12 and (st[i, 4] > 3000 or st[i, 1] < arriba and (et[:, :][:arriba] == i).any() and st[i, 4] > 200): a[et == i] = 0
n, et, st, _ = cv2.connectedComponentsWithStats((a > 0).astype(np.uint8), connectivity=8); a = np.where(et == 1 + st[1:, 4].argmax(), a, 0).astype(np.uint8); a = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (3, 3), 0)
ys, xs = np.where(a > 0); print('caja de la granja', [round(v / e) for v in (xs.min(), ys.min(), np.ptp(xs) + 1, np.ptp(ys) + 1)]); guarda(im, a, 'granja', ancho=1300, q=78)
im = cv2.imread(f'{D}/super-gente.jpg'); e = im.shape[1] / 2000
for f, s in enumerate('mh'):
    for x0, x1, n in [(1330, 1680, 'saco'), (1680, 2000, 'cubeta')]: q = im[int(333 * f * e):int(333 * (f + 1) * e), int(x0 * e):int(x1 * e)].copy(); guarda(q, persona(q), s + 'g' + n, alto=230)
