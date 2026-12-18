"""Lay each narration clip at its scene marker (+LEAD), normalise loudness and mux with the
video. Usage: python3 mix.py video_in.mp4 video_out.mp4 [markers_<orient>.json]"""
import json, os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
FPS, LEAD = 30, 0.2
m = json.load(open(os.path.join(D, sys.argv[3] if len(sys.argv) > 3 else 'markers.json')))
sc = m['scenes']
order = sorted(sc, key=sc.get)
args, chains = [], []
for i, k in enumerate(order):
    args += ['-i', os.path.join(D, 'audio', f'{k}.wav')]
    ms = round((sc[k] / FPS + LEAD) * 1000)
    chains.append(f'[{i + 1}:a]aresample=48000,aformat=channel_layouts=mono,adelay={ms}[a{i}]')
dur = m['frames'] / FPS
mixin = ''.join(f'[a{i}]' for i in range(len(order)))
fc = ';'.join(chains) + f';{mixin}amix=inputs={len(order)}:normalize=0,apad,atrim=0:{dur:.3f},' \
     'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,aformat=channel_layouts=stereo[aout]'
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', sys.argv[1], *args, '-filter_complex', fc,
       '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest',
       '-movflags', '+faststart', sys.argv[2]]
subprocess.run(cmd, check=True)
print('wrote', sys.argv[2])
