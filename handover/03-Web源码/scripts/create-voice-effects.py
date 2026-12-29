"""Build distinct audition clips from the existing, locally synthesized demo voice.

Requires ffmpeg and ffprobe. No microphone or network service is used.
"""
import json
import subprocess
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
SOURCE = OUT / "voice-original.mp3"
probe = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-select_streams", "a:0",
    "-show_entries", "stream=sample_rate", "-of", "json", str(SOURCE),
]))
rate = int(probe["streams"][0]["sample_rate"])
filters = {
    "chipmunk": f"asetrate={rate}*1.5,aresample=44100,atempo=0.8,highpass=f=180",
    "giant": f"asetrate={rate}*0.65,aresample=44100,atempo=1.3,lowpass=f=2400,bass=g=6:f=140",
    "ghost": "highpass=f=550,aecho=0.7:0.65:140|280|420:0.36|0.24|0.16,tremolo=f=5:d=0.55",
    "underwater": "lowpass=f=650,highpass=f=100,vibrato=f=6:d=0.8,tremolo=f=11:d=0.65,aecho=0.8:0.7:70|130:0.4|0.25",
}
for name, effect in filters.items():
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(SOURCE),
        "-af", effect + ",loudnorm=I=-18:TP=-2:LRA=7,aresample=44100",
        "-ac", "1", "-codec:a", "libmp3lame", "-b:a", "128k",
        str(OUT / f"voice-{name}.mp3"),
    ], check=True)
    print(f"Created voice-{name}.mp3")
