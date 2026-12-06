#!/usr/bin/env bash
# Rebuilds the soft jump / double-jump / land one-shots (Jim t157u) from recorded CC0 / CC-BY samples already in the game.
# jump: plop (aijikl, CC0) pitched down, low-passed ~1.3 kHz; jump2: same, a touch higher; land: boots footstep (avas_ter,
# CC BY 3.0) low-passed 700 Hz. Levels are set ~9 dB (A-weighted, 50 ms short-term) under the old air1/air2/land cues.
set -euo pipefail; cd "$(dirname "$0")/../public/audio/sfx"
ffmpeg -v error -y -i plop.wav -af "atrim=start=0.012:duration=0.11,asetrate=22050*0.82,aresample=22050,lowpass=f=1300:p=2,lowpass=f=1800,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.08,volume=-10.9dB" -ac 1 -c:a pcm_s16le jump_soft.wav
ffmpeg -v error -y -i plop.wav -af "atrim=start=0.012:duration=0.1,asetrate=22050*0.94,aresample=22050,lowpass=f=1450:p=2,lowpass=f=2000,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.07,volume=-10.6dB" -ac 1 -c:a pcm_s16le jump2_soft.wav
ffmpeg -v error -y -i step_boots.wav -af "lowpass=f=700:p=2,afade=t=in:d=0.004,afade=t=out:st=0.03:d=0.06,atrim=duration=0.1,volume=-3.6dB" -ac 1 -c:a pcm_s16le land_soft.wav
