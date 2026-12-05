"""Synthesize each narration line with Google Cloud Text-to-Speech (API key from the
GOOGLE_TTS_API_KEY environment variable, sent as X-Goog-Api-Key) and save 48 kHz WAVs in
audio/, plus durations.json. Usage: python3 tts.py [VOICE] [RATE] [ids,comma,separated]"""
import base64, json, os, subprocess, sys, wave

D = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get('GOOGLE_TTS_API_KEY') or sys.exit('GOOGLE_TTS_API_KEY is not set')
# Tolerate common paste slips: surrounding spaces or quotes, or the variable name pasted into the value.
KEY = KEY.strip().strip('"\'').strip()
if KEY.startswith('GOOGLE_TTS_API_KEY='):
    KEY = KEY.split('=', 1)[1].strip().strip('"\'')
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'en-US-Chirp3-HD-Aoede'
RATE = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
OUT = os.path.join(D, 'audio')
os.makedirs(OUT, exist_ok=True)
lines = json.load(open(os.path.join(D, 'narration.json')))
only = sys.argv[3].split(',') if len(sys.argv) > 3 else None

def synth(text, path):
    body = {'input': {'text': text}, 'voice': {'languageCode': VOICE[:5], 'name': VOICE},
            'audioConfig': {'audioEncoding': 'LINEAR16', 'sampleRateHertz': 48000}}
    if RATE != 1.0:
        body['audioConfig']['speakingRate'] = RATE
    bf = os.path.join(OUT, '_body.json')
    open(bf, 'w').write(json.dumps(body))
    # The key goes to curl on stdin (a curl config line), so it never appears in a command line or file.
    conf = f'header = "X-Goog-Api-Key: {KEY}"\n'
    r = subprocess.run(['curl', '-s', '-m', '60', '-K', '-', '-X', 'POST', '-H', 'Content-Type: application/json',
                        '--data-binary', '@' + bf, 'https://texttospeech.googleapis.com/v1/text:synthesize'],
                       input=conf.encode(), capture_output=True, check=True)
    os.remove(bf)
    res = json.loads(r.stdout)
    if 'audioContent' not in res:
        sys.exit(f'TTS error: {json.dumps(res)[:600]}')
    open(path, 'wb').write(base64.b64decode(res['audioContent']))

dur_file = os.path.join(OUT, 'durations.json')
durs = json.load(open(dur_file)) if os.path.exists(dur_file) else {}
for k, text in lines.items():
    if only and k not in only:
        continue
    p = os.path.join(OUT, f'{k}.wav')
    synth(text, p)
    with wave.open(p) as w:
        durs[k] = round(w.getnframes() / w.getframerate(), 3)
    print(f'{k:5s} {durs[k]:5.2f}s  {text}')
json.dump({**durs, '_voice': VOICE, '_rate': RATE}, open(dur_file, 'w'), indent=1)
print('total speech', round(sum(v for k, v in durs.items() if not k.startswith('_')), 2))
