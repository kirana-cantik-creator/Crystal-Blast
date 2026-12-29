# Sintesis audio original (tanpa sampel luar): SFX + 2 musik latar fantasi.
import numpy as np, wave, os, subprocess
SR = 22050
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'audio')
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)

def t(d): return np.linspace(0, d, int(SR*d), endpoint=False)
def env(n, a=0.005, r=0.1):
    e = np.ones(n); na=min(n//2,max(1,int(a*SR))); nr=min(n//2,max(1,int(r*SR)))
    e[:na] = np.linspace(0,1,na); e[-nr:] *= np.linspace(1,0,nr); return e
def tone(f, d, kind='sine', vol=0.5, a=0.005, r=0.08):
    x = t(d)
    if kind=='sine': y = np.sin(2*np.pi*f*x)
    elif kind=='tri': y = 2/np.pi*np.arcsin(np.sin(2*np.pi*f*x))
    elif kind=='bell': y = np.sin(2*np.pi*f*x)+0.5*np.sin(2*np.pi*f*2.76*x)*np.exp(-x*6)+0.3*np.sin(2*np.pi*f*5.4*x)*np.exp(-x*10)
    else: y = np.sign(np.sin(2*np.pi*f*x))*0.6
    return y*env(len(x),a,r)*vol
def sweep(f0, f1, d, vol=0.5, kind='sine'):
    x = t(d); f = np.linspace(f0,f1,len(x)); ph = 2*np.pi*np.cumsum(f)/SR
    y = np.sin(ph) if kind=='sine' else np.sign(np.sin(ph))*0.5
    return y*env(len(x),0.005,d*0.4)*vol
def noise(d, vol=0.3, lp=0.3):
    n = rng.standard_normal(int(SR*d)); k=int(1/lp) if lp<1 else 1
    if k>1: n = np.convolve(n, np.ones(k)/k, mode='same')
    return n*env(len(n),0.002,d*0.7)*vol
def cat(*xs):
    n = sum(len(x) for x in xs); return np.concatenate(xs) if xs else np.zeros(0)
def mix(*parts):
    n = max(len(p[0])+p[1] for p in parts); y = np.zeros(n)
    for x,off in parts: y[off:off+len(x)] += x
    return y
def save(name, y, vol=0.9):
    y = y/ max(1e-6, np.max(np.abs(y))) * vol
    with wave.open(os.path.join(out, name+'.wav'),'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y*32767).astype(np.int16).tobytes())
N = lambda m: 440*2**((m-69)/12)

save('click', mix((tone(880,0.06,'tri',0.6,0.002,0.05),0),(tone(1320,0.05,'sine',0.3,0.002,0.04),int(0.01*SR))))
save('swap', sweep(300,700,0.12,0.5)+noise(0.1,0.08,0.1)[:int(SR*0.12)] if False else sweep(300,700,0.12,0.5))
save('invalid', mix((tone(180,0.14,'square',0.4,0.002,0.1),0),(tone(150,0.14,'square',0.3,0.002,0.1),int(0.08*SR))))
for i in range(5):
    base = [72,74,76,79,81][i]
    save(f'match{i+1}', mix((tone(N(base),0.18,'bell',0.6,0.002,0.15),0),(noise(0.05,0.2,0.2),0)))
save('pop', mix((sweep(900,300,0.1,0.5),0),(noise(0.06,0.25,0.25),0)))
save('combo', cat(*[tone(N(n),0.09,'bell',0.6,0.002,0.07) for n in (72,76,79,84)]))
save('rocket', mix((sweep(200,1800,0.5,0.5),0),(noise(0.5,0.25,0.3),0)))
save('bomb', mix((sweep(140,40,0.6,0.9),0),(noise(0.5,0.7,0.12),0)))
save('rainbow', cat(*[tone(N(n),0.1,'bell',0.55,0.002,0.1) for n in (72,76,79,84,88,91,96)]))
save('lightning', mix((noise(0.35,0.6,0.5),0),(sweep(2400,300,0.3,0.5,'square'),0)))
save('hammer', mix((tone(120,0.18,'sine',0.9,0.001,0.15),0),(noise(0.08,0.6,0.2),0)))
save('shuffle', cat(*[sweep(300+i*90,500+i*90,0.07,0.4) for i in range(6)]))
save('win', cat(*[tone(N(n),d,'bell',0.6,0.004,0.12) for n,d in ((72,0.14),(76,0.14),(79,0.14),(84,0.14),(79,0.1),(84,0.5))]))
save('lose', cat(*[tone(N(n),d,'tri',0.55,0.01,0.2) for n,d in ((67,0.22),(64,0.22),(60,0.22),(55,0.6))]))
save('reward', cat(tone(N(84),0.08,'bell',0.6,0.002,0.06), tone(N(91),0.35,'bell',0.6,0.002,0.3)))
save('coin', cat(tone(N(88),0.06,'bell',0.6,0.002,0.04), tone(N(95),0.22,'bell',0.6,0.002,0.18)))
save('star', cat(*[tone(N(n),0.12,'bell',0.6,0.002,0.1) for n in (79,83,86)]))
save('boss', mix((sweep(120,70,0.5,0.7,'square'),0),(noise(0.4,0.3,0.1),0)))
save('freeze', mix((noise(0.25,0.35,0.9),0),(tone(N(96),0.3,'bell',0.3),0)))
save('wheel', tone(N(84),0.03,'tri',0.5,0.001,0.025))

# ------- musik -------
def synth_music(name, bpm, prog, melody_scale, seed, bars_rep=4, bright=1.0):
    r = np.random.default_rng(seed)
    beat = 60/bpm; bar = beat*4
    total_bars = len(prog)*bars_rep
    n = int(SR*bar*total_bars); y = np.zeros(n+SR*3)
    def add(x, tpos):
        i = int(tpos*SR); y[i:i+len(x)] += x[:len(y)-i]
    for b in range(total_bars):
        ch = prog[b % len(prog)]; t0 = b*bar
        for k,m in enumerate(ch):                      # pad lembut
            d = bar*1.05; x = t(d)
            pad = (np.sin(2*np.pi*N(m)*x)+0.5*np.sin(2*np.pi*N(m)*1.003*x))*0.07
            pad *= np.minimum(1, x/0.4)*np.minimum(1,(d-x)/0.5)
            add(pad, t0)
        bass = tone(N(ch[0]-12), beat*1.9, 'tri', 0.22, 0.01, 0.4)
        add(bass, t0); add(bass, t0+beat*2)
        for s in range(8):                              # arpeggio gemerlap
            m = ch[s % len(ch)] + (12 if s%4>=2 else 0) + 12
            add(tone(N(m), beat*0.5, 'bell', 0.07*bright, 0.003, 0.3), t0+s*beat/2)
        # melodi pentatonik bergantian
        pos = 0
        while pos < 4:
            dur = r.choice([0.5,1,1,1.5,2]) if pos<3 else 1
            dur = min(dur, 4-pos)
            if r.random() < 0.78:
                m = ch[0] + 24 + int(r.choice(melody_scale))
                add(tone(N(m), beat*dur*0.95, 'bell', 0.13*bright, 0.004, 0.35), t0+pos*beat)
            pos += dur
        # perkusi ringan
        if b % 2 == 1 or True:
            for s in range(4):
                add(noise(0.03,0.05,0.5), t0+s*beat+beat/2)
        add(tone(60,0.18,'sine',0.35,0.002,0.15), t0)
        add(tone(60,0.18,'sine',0.3,0.002,0.15), t0+beat*2)
    # gaung melingkar agar loop mulus
    body = y[:n].copy(); tail = y[n:]
    body[:len(tail)] += tail
    for dly, g in ((0.28,0.35),(0.47,0.22)):
        d = int(dly*SR); body += g*np.roll(body, d)
    body = np.tanh(body*1.2)
    body = body/np.max(np.abs(body))*0.8
    wavp = os.path.join(out, name+'.wav')
    with wave.open(wavp,'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((body*32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wavp,'-codec:a','libmp3lame','-b:a','72k',os.path.join(out,name+'.mp3')],check=True)
    os.remove(wavp)

C=[(60,64,67),(57,60,64),(53,57,60),(55,59,62)]       # C Am F G
synth_music('music-menu', 92, C, [0,2,4,7,9,12], 1, 4, 1.0)
G=[(62,66,69),(59,62,66),(55,59,62),(57,61,64)]        # D Bm G A
synth_music('music-game', 108, G, [0,2,4,7,9,7,12], 2, 4, 0.9)
print('audio selesai')
