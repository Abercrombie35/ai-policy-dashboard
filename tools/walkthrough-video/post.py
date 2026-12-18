"""Finish a raw recording from record.cjs into a silent video.
Landscape: scale the 2560x1440 frames to 1920x1080 and zoom the camera in on the Ask chat
box between the zoomIn and zoomOut markers, with eased ramps. Portrait: re-encode as is (1080x1920).
Frames are streamed through ffmpeg, so nothing is written per frame.
Usage: python3 post.py landscape|portrait   -> tour_silent_<orient>.mp4"""
import json
import os
import subprocess
import sys

from PIL import Image

D = os.path.dirname(os.path.abspath(__file__))
ORIENT = sys.argv[1] if len(sys.argv) > 1 else 'landscape'
RAW = os.path.join(D, f'raw_{ORIENT}.mp4')
OUT = os.path.join(D, f'tour_silent_{ORIENT}.mp4')
ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']

if ORIENT == 'portrait':
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', RAW, *ENC, OUT], check=True)
    print('wrote', OUT)
    sys.exit()

m = json.load(open(os.path.join(D, f'markers_{ORIENT}.json')))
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


dec = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-i', RAW, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                       stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1920x1080',
                        '-framerate', str(FPS), '-i', '-', *ENC, OUT], stdin=subprocess.PIPE)
size = FW * FH * 3
i = 0
while True:
    buf = dec.stdout.read(size)
    if len(buf) < size:
        break
    im = Image.frombytes('RGB', (FW, FH), buf)
    u = amount(i)
    box = tuple(f + (zv - f) * u for f, zv in zip(FULL, ZOOM))
    enc.stdin.write(im.resize((1920, 1080), Image.LANCZOS, box=box).tobytes())
    i += 1
enc.stdin.close()
enc.wait()
dec.wait()
print('wrote', OUT, 'frames', i, 'of', n)
