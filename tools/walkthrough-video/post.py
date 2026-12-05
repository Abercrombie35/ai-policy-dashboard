"""Downscale the 2560x1440 frames to 1920x1080 and zoom the camera in on the Ask chat box
(between the zoomIn and zoomOut markers the recorder wrote), with eased ramps."""
import json
import os
import shutil
import sys

from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(D, 'frames'), os.path.join(D, 'frames_out')
m = json.load(open(os.path.join(D, 'markers.json')))
dsf, n = m['dsf'], m['frames']
FW, FH = round(1600 * dsf), round(900 * dsf)
FPS, RAMP_IN, RAMP_OUT = 30, 18, 15

p = m['panel']  # CSS px, panel with the answer showing
x0, x1 = min(640, p['x']), max(p['x'] + p['w'], 1585)
y0, y1 = min(p['y'], 600), max(p['y'] + p['h'], 885)
z = min(1.6, 1600 / (x1 - x0 + 60), 900 / (y1 - y0 + 60))
cw, ch = 1600 / z, 900 / z
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
left = min(max(cx - cw / 2, 0), 1600 - cw)
top = min(max(cy - ch / 2, 0), 900 - ch)
ZOOM = (left * dsf, top * dsf, (left + cw) * dsf, (top + ch) * dsf)
FULL = (0, 0, FW, FH)
print(f'zoom {z:.2f}x, crop {tuple(round(v) for v in ZOOM)}')


def ease(u):
    return 4 * u ** 3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2


def amount(i):
    a, b = m['zoomIn'], m['zoomOut']
    if i < a:
        return 0.0
    if i < a + RAMP_IN:
        return ease((i - a) / RAMP_IN)
    if i < b:
        return 1.0
    if i < b + RAMP_OUT:
        return 1 - ease((i - b) / RAMP_OUT)
    return 0.0


shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT)
for i in range(n):
    im = Image.open(os.path.join(SRC, f'f{i:05d}.jpg'))
    u = amount(i)
    box = tuple(f + (zv - f) * u for f, zv in zip(FULL, ZOOM))
    im = im.resize((1920, 1080), Image.LANCZOS, box=box)
    im.save(os.path.join(OUT, f'f{i:05d}.jpg'), quality=93)
print('done', n)
