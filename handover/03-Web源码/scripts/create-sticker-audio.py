"""Generate original, short synthesized sound-sticker cues (no recorded voices)."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
DURATION = 2.2
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'
OUT.mkdir(parents=True, exist_ok=True)

def render(kind):
    samples = [0.0] * int(RATE * DURATION)
    rng = random.Random(72)
    def tone(start, duration, pitch, end=None, gain=.24):
        phase = 0
        for j in range(int(duration * RATE)):
            i = int(start * RATE) + j
            if i >= len(samples): break
            t = j / RATE
            f = pitch + ((end or pitch) - pitch) * t / duration
            phase += 2 * math.pi * f / RATE
            env = min(1, t / .015) * math.exp(-4 * t / duration) * min(1, (duration-t) / .03)
            samples[i] += gain * env * (math.sin(phase) + .25 * math.sin(2 * phase))
    if kind == 'laugh':
        for n in range(6): tone(.1 + n * .23, .2, 440-n*22, 190, .35)
    elif kind == 'clap':
        for n in range(13):
            start = .08 + n * .115
            for j in range(int(.12 * RATE)):
                i = int(start * RATE) + j
                samples[i] += rng.uniform(-1, 1) * math.exp(-j / (RATE*.022)) * .45 * min(1, j/20)
    elif kind == 'heart':
        for start in [.05, .7]:
            tone(start,.65,523,gain=.22); tone(start+.12,.65,659,gain=.2); tone(start+.24,.7,784,gain=.18)
    elif kind == 'wow':
        tone(.05,.65,180,900,.3); tone(.65,.85,900,500,.24)
    elif kind == 'party':
        for n, f in enumerate([392,494,587,784,659,784]): tone(.05+n*.23,.4,f,gain=.3)
    elif kind == 'hello':
        tone(.05,.35,660,700,.3); tone(.45,.5,880,920,.3)
    elif kind == 'cool':
        for start, f in [(.05, 330), (.38, 392), (.65, 494), (1.05, 440)]:
            tone(start, .5, f, f * .98, .28)
    elif kind == 'fire':
        for n, f in enumerate([220, 330, 440, 660, 880, 1100]):
            tone(.05 + n * .19, .28, f, f * 1.2, .22)
        tone(1.25, .65, 660, 1320, .24)
    elif kind == 'cry':
        for start in [.08, .65, 1.22]:
            tone(start, .55, 640, 170, .3)
            tone(start + .12, .38, 480, 150, .12)
    elif kind == 'sleep':
        for start, f in [(.05, 392), (.55, 330), (1.05, 262)]:
            tone(start, .8, f, f * .96, .23)
    elif kind == 'kiss':
        tone(.08, .3, 180, 950, .3)
        tone(.42, .24, 950, 430, .2)
        for start, f in [(.8, 659), (1.04, 784), (1.28, 988)]:
            tone(start, .5, f, gain=.2)
    elif kind == 'oops':
        tone(.05, .24, 740, 880, .3)
        tone(.4, .6, 587, 196, .32)
        tone(1.15, .35, 196, 260, .2)
    else:
        raise ValueError(f'Unknown sticker: {kind}')
    peak=max(abs(x) for x in samples) or 1
    return b''.join(struct.pack('<h', int(x/max(1,peak/.8)*32767)) for x in samples)

for kind in ['laugh','clap','heart','wow','party','hello','cool','fire','cry','sleep','kiss','oops']:
    with wave.open(str(OUT / f'sticker-{kind}.wav'), 'wb') as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(RATE); out.writeframes(render(kind))
