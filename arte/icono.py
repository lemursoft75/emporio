"""Íconos de la app instalable: la tiendita sobre el azul del juego.
Uso: python3 arte/icono.py CARPETA_CON_HOJAS"""
import sys, cv2, numpy as np
from PIL import Image
s = open('arte/recortar.py').read(); D = sys.argv[1]
exec(s[s.index('def abre'):s.index('def tono')]); exec(s[s.index("h1 = abre('hoja1')"):s.index('# Humo fuera')]); exec(s[s.index('def celda'):s.index('for f in range(3)')])
im = celda(h1, 0, 0); a = alfa(im, 3); ys, xs = np.where(a > 0)
t = Image.fromarray(np.dstack([cv2.cvtColor(im, cv2.COLOR_BGR2RGB), a])[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
def icono(nombre, lado, parte):
    w = round(lado * parte); b = t.convert('RGBa').resize((w, round(t.height * w / t.width)), Image.LANCZOS).convert('RGBA')
    o = Image.new('RGB', (lado, lado), '#2436a8'); o.paste(b, ((lado - w) // 2, (lado - b.height) // 2), b); o.save(f'public/{nombre}.png', optimize=True)
icono('icono-192', 192, .88); icono('icono-512', 512, .88); icono('icono-mascara', 512, .66); icono('apple-touch-icon', 180, .84)
