"""Íconos de la app instalable: el director en su oficina.
Uso: python3 arte/icono.py IMAGEN"""
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); k = im.width / 1500
def icono(nombre, lado, x, y, l): im.crop([round(v * k) for v in (x, y, x + l, y + l)]).resize((lado, lado), Image.LANCZOS).quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(f'public/{nombre}.png', optimize=True)
icono('icono-192', 192, 350, 690, 600); icono('icono-512', 512, 350, 690, 600); icono('apple-touch-icon', 180, 350, 690, 600)
# Android recorta este en círculo: más aire alrededor de la cara.
icono('icono-mascara', 512, 400, 600, 800)
