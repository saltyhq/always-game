import subprocess,glob,json,concurrent.futures as cf
fs=sorted(glob.glob('music/*.m4a'))+sorted(glob.glob('songs/*.mp3'))
def m(f):
    o=subprocess.run(['nice','-n','10','ffmpeg','-hide_banner','-nostats','-i',f,'-af','loudnorm=print_format=json','-f','null','-'],capture_output=True,text=True).stderr
    j=json.loads(o[o.rfind('{'):o.rfind('}')+1]); return f,float(j['input_i']),float(j['input_tp'])
with cf.ThreadPoolExecutor(3) as ex:
    for f,i,tp in ex.map(m,fs): print(f"{f} {i} {tp}",flush=True)
print("DONE")
# Usage: cd public/audio && python3 ../../tools/loudness.py > /tmp/loud.txt, then paste the TRACK_GAIN line it prints into public/js/audio.js
