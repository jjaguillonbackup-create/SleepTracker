# Genera los 3 sonidos de despertar (WAV mono, loops de 16 s sin cortes). Uso: python3 scripts/make-sounds.py
import math, random, struct, wave
SR, SEC = 16000, 16
N = SR * SEC
random.seed(7)

def save(name, buf):
    peak = max(abs(x) for x in buf) or 1
    with wave.open('native/raw/' + name + '.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(32767 * 0.8 * x / peak)) for x in buf))

def bell(buf, t0, f, amp, dec=1.4):
    n0 = int(t0 * SR)
    for k, (m, a) in enumerate([(1, 1.0), (2.0, .35), (3.01, .12)]):
        w = 2 * math.pi * f * m / SR
        for i in range(int(SR * dec * 4.5)):
            t = i / SR
            env = math.exp(-t / dec * (1 + .6 * k)) * min(1, t * 40)
            buf[(n0 + i) % N] += amp * a * env * math.sin(w * i)   # la cola vuelve al inicio: loop continuo

# Amanecer: campanillas suaves, escala pentatónica ascendente
b = [0.0] * N
for i, f in enumerate([293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 493.88, 440.0]):
    bell(b, i * 2.0, f, .6)
save('amanecer', b)

# Calma: tonos largos que se mezclan despacio (frecuencias múltiplos de 1/16 Hz => loop exacto)
b = [0.0] * N
for f, per in [(146.83, 1), (220.0, 2), (369.99, 4), (554.37, 2)]:
    f = round(f * SEC) / SEC
    for i in range(N):
        t = i / SR
        swell = .5 + .5 * math.sin(2 * math.pi * per * t / SEC - 1.2)
        b[i] += (.25 + .75 * swell) * math.sin(2 * math.pi * f * t)
save('calma', b)

# Olas: ruido marrón con oleaje cada 8 s; fundido de las puntas para repetir sin salto
F = SR * 2
g, x, lp = [], 0.0, 0.0
for i in range(N + F):
    x = x * .995 + (random.random() - .5) * .08
    lp += .18 * (x - lp)
    t = i / SR
    swell = (.5 + .5 * math.sin(2 * math.pi * t / 8 - math.pi / 2)) ** 1.6
    g.append(lp * (.3 + .7 * swell))
b = g[:N]
for i in range(F):
    k = i / F
    b[i] = g[i] * k + g[N + i] * (1 - k)
save('olas', b)
