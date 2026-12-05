"""Work out how many extra seconds each scene needs so its narration line fits, from the
scene markers of an unpadded recording and the measured clip lengths. Writes pads.json."""
import json, math, os
D = os.path.dirname(os.path.abspath(__file__))
FPS, LEAD, TAIL, END_TAIL = 30, 0.2, 0.35, 0.9
m = json.load(open(os.path.join(D, 'markers.json')))
durs = json.load(open(os.path.join(D, 'audio', 'durations.json')))
sc = m['scenes']
order = sorted(sc, key=sc.get)
pads, total = {}, m['frames'] / FPS
for i, k in enumerate(order):
    end = sc[order[i + 1]] if i + 1 < len(order) else m['frames']
    seg = (end - sc[k]) / FPS
    need = LEAD + durs[k] + (END_TAIL if k == 's11' else TAIL)
    p = max(0.0, math.ceil((need - seg) * FPS) / FPS)
    if p:
        pads[k] = round(p, 3)
    total += p
    print(f'{k:5s} scene {seg:5.2f}s  line {durs[k]:5.2f}s  pad {p:4.2f}s')
pads['title'] = f'A {round(total)}-second tour'
json.dump(pads, open(os.path.join(D, 'pads.json'), 'w'), indent=1)
print(f'predicted length {total:.1f}s ->', pads['title'])
