"""Write WebVTT captions of the narration (for viewers who cannot hear it), timed from the
scene markers of the final recording. Usage: python3 vtt.py [markers_<orient>.json] > website-tour.vtt"""
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
FPS, LEAD = 30, 0.2
m = json.load(open(os.path.join(D, sys.argv[1] if len(sys.argv) > 1 else 'markers.json')))
durs = json.load(open(os.path.join(D, 'audio', 'durations.json')))
lines = json.load(open(os.path.join(D, 'narration.json')))
sc = m['scenes']


def ts(t):
    h, rem = divmod(t, 3600)
    mi, s = divmod(rem, 60)
    return f'{int(h):02d}:{int(mi):02d}:{s:06.3f}'


print('WEBVTT\n')
for k in sorted(sc, key=sc.get):
    start = sc[k] / FPS + LEAD
    print(f'{ts(start)} --> {ts(start + durs[k])}\n{lines[k]}\n')
