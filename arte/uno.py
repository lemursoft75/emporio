"""Recorta un solo edificio sobre fondo blanco.
Uso: python3 arte/uno.py IMAGEN NOMBRE"""
import sys, re, cv2, numpy as np
from PIL import Image
f, n = sys.argv[1:3]
s = open('arte/recortar.py').read(); i, j = s.index('def alfa'), s.index('def tono'); OUT = 'src/arte/'; exec(s[i:j])
im = cv2.imread(f); a = alfa(im, 3)
# Brillos casi blancos dentro del edificio no son fondo: se tapan los huecos chicos.
k, et, st, _ = cv2.connectedComponentsWithStats((a == 0).astype(np.uint8), connectivity=4)
for i in range(1, k):
    if st[i, 4] < a.size * 0.001: a[et == i] = 255
guarda(im, a, n, 260)
