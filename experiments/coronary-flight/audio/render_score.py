"""Original 20-second stereo score for the VERBA Heart coronary fly-through.

Reproduce with: python3 render_score.py
Requires Python 3.10+, numpy and scipy. No assets, samples or network.
Musical sound design only, not a clinical recording.
"""
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io.wavfile import write

MASTER = .71
FS = 48000
DURATION = 20
N = DURATION * FS
TAU = 2 * np.pi
rng = np.random.default_rng(710369)
u = rng.uniform


def times(duration):
    return np.arange(round(duration * FS)) / FS


def filt(x, cutoff, mode="lowpass", order=2):
    sos = signal.butter(order, cutoff, btype=mode, fs=FS, output="sos")
    return signal.sosfilt(sos, x, axis=0)


def colour(t, lo, hi, order=2):
    x = filt(rng.standard_normal(len(t)), [lo, hi], "bandpass", order)
    return x / max(1.e-9, x.std())


def ease(t, duration):
    x = np.clip(t / duration, 0, 1)
    return x*x*(3.-2.*x)


def bed():
    return np.zeros((N, 2))


def place(target, start, audio, level=1, pan=0):
    a = round(start * FS)
    b = min(N, a + len(audio))
    x = audio[:b-a] * level
    target[a:b, 0] += x * np.sqrt(1.-pan)
    target[a:b, 1] += x * np.sqrt(1.+pan)


def energy(x):
    return np.mean(x*x)**.5


def rms_set(x, rms):
    return x * rms / max(energy(x), 1.e-10)


def level(x):
    return round(float(20*np.log10(x+1.e-12)), 2)


def stats(name, x):
    print(name, "dBFS peak", level(abs(x).max()), "RMS", level(energy(x)),
          "4s RMS", [level(energy(part)) for part in np.array_split(x, 5)],
          flush=True)


pulse, stream, keys, strings = bed(), bed(), bed(), bed()
t = times(DURATION)


def valve(second, accent):
    """Layer rapidly damped resonances with two near-coincident onsets."""
    h = times(.32)
    modes = ([(58, .058, 1.), (84, .043, .68), (115, .038, .42),
              (142, .031, .24), (204, .024, .11), (281, .015, .06)],
             [(78, .041, 1.), (110, .033, .74), (149, .025, .51),
              (188, .027, .29), (235, .018, .14), (308, .012, .052)])[second]
    x = np.zeros_like(h)
    detune = 1+u(-.024, .024)
    for j, (f, decay, amp) in enumerate(modes):
        delay = [0., .007, .0025, .011][j % 4] + (.011 if j == 1 and not second else 0)
        a = np.maximum(h-delay, 0)
        phi = TAU*f*detune*(a + .0031*(1.-np.exp(-46*a)))
        y = np.sin(phi + u(-.85, .85))*.94 + .18*colour(h, .77*f, 1.28*f, 3)
        x += y * amp * np.exp(-a/(decay*u(.90, 1.10))) * ease(a, .013 if j < 2 else .007)
    x += .21 * colour(h, 53, 133, 3) * np.exp(-h/.069)*ease(h, .012)
    x += .034 * colour(h, 155, 500, 2) * np.exp(-h/.037)*ease(h, .009)
    return rms_set(x*ease(.32-h, .10), accent)


for k in range(DURATION):
    distance = np.interp(k, [0, 1, 4, 6, 9, 11, 15, 18, 19],
                         [.93, .97, 1., 1.08, .87, .76, .60, .42, .21])
    distance *= 1 + .038*np.sin(k*TAU/4.8)
    for i, offset in enumerate((.13, .47)):
        beat = valve(i, [.117, .065][i])
        start = k+offset
        assert round(start*FS) == k*FS+[6240,22560][i]
        place(pulse, start, beat, distance, -.036 + .024*np.sin(k*.35))


def string_group(begin, peak, end, note, strength, center):
    """Slow undulating bow envelopes. Independent tuning on four desks."""
    f0 = 440*2**((note-69)/12)
    for desk in range(4):
        a = max(.0, begin+u(-.16, .16))
        b = end+u(-.15,.15)
        h = times(b-a)
        vibrato = np.sin(TAU*h*u(4.2,5.2) + u(-3.,3.) + .53*np.sin(TAU*.41*h))
        wobble = np.arange(0, b-a+.45, .42)
        drift = np.interp(h, wobble, rng.normal(0, .00079, len(wobble)))
        gain = np.interp(h, wobble, u(.83,1.12,len(wobble)))
        tuning = (desk-1.5)*.0016 + vibrato*u(.0015,.0035) + drift
        phase = TAU*f0/FS * np.cumsum(1+tuning)
        x = np.zeros_like(h)
        for j, amp in enumerate([1., .55, .34, .22, .16, .12, .084, .074,
                                 .035, .021, .014, .011, .007], 1):
            if f0*j > 3400: break
            k = amp * u(.76,1.11) * min(1, (1180/(f0*j))**1.35)
            x += k * np.sin(phase*j + u(-3.14,3.14))
        x += .032*colour(h, 205,2150)
        pan = np.clip(center+(desk-1.5)*.365,-.9,.9)
        envelope = ease(h,peak-a+u(-.14,.14))*ease(b-a-h,min(2.55,(b-a)*.51))
        place(strings,a,x*envelope*gain,.46*strength,pan)


def chord(a, peak, b, notes, weights):
    for n,w in zip(notes,weights):
        string_group(a,peak,b,n,w,u(-.27,.27))


chord(.00, 1.65, 4.97, [50,57,64,66], [.16,.114,.081,.066])
chord(2.28, 4.42, 6.70, [47,54,62,69], [.144,.114,.077,.050])
chord(4.64, 6.56, 9.62, [43,50,59,66,74], [.179,.121,.094,.101,.039])
chord(7.08, 9.32,11.32, [45,52,57,62,71], [.164,.123,.114,.09,.051])
chord(8.83,10.24,11.62,[61,73],[.075,.053])
chord(9.85,11.65,14.75,[47,54,62,66,69,76],[.157,.102,.088,.084,.071,.046])
chord(12.36,14.33,16.84,[43,50,59,66,74],[.156,.122,.108,.083,.048])
chord(14.16,15.39,17.15,[45,52,61,64,69],[.122,.079,.067,.058,.050])
chord(15.15,16.84,20.38,[38,50,57,62,66,74],[.116,.137,.09,.091,.106,.058])


def felt(start, note, velocity, sustain):
    """Accented string with combined soundboard coupling and high-end rolloff."""
    h = times(sustain+.55)
    f0 = 440*2**((note-69)/12)
    stiff = .000139+.000002*max(0,note-60)**2
    pitch_pan = (note-64)*.0175
    x = np.zeros_like(h)
    for j, amp in enumerate([1., .46, .248, .11, .085, .043, .035, .020,
                              .016, .012, .011, .008, .005],1):
        f = f0*j*np.sqrt((1+stiff*j*j)/(1+stiff))
        if f > 5250: break
        s = TAU*f*h
        phase = .38*j + u(-.22,.22)
        decay = 2.05*(240/f0)**.28 / j**.653
        trio = (.54*np.sin(s+phase) + .26*np.sin(1.00065*s+phase+.22)
                + .20*np.sin(.99918*s+phase-.26))
        e = (.75*np.exp(-h/decay) + .25*np.exp(-h*5.8/decay)) * ease(h,.011/np.sqrt(j)+.0016)
        x += amp*trio*e*min(1.,(1900/f)**1.6)*(.78+velocity*.2)**(j-1)
    x *= ease(sustain+.55-h,.64)
    p = np.clip(pitch_pan + u(-.06,.06),-.4,.4)
    place(keys,start,x,velocity,p)
    h = times(.4)
    knock = .128*colour(h,83,178)*np.exp(-h/.044)+.035*colour(h,248,910)*np.exp(-h/.031)
    knock += .012*colour(h,840,2900)*np.exp(-h/.037)
    place(keys,start-.006,knock*ease(h,.009)*ease(.40-h,.08),velocity,p)


for hit in [
    (.37,50,.41,3.27), (.42,57,.29,3.19), (.71,69,.62,3.56),
    (1.94,76,.35,2.8), (2.47,74,.47,3.27), (3.69,47,.36,2.62),
    (3.79,62,.29,2.87), (4.82,66,.38,3.28),
    (6.03,43,.45,2.53), (6.17,59,.24,2.6), (6.54,69,.46,2.28), (7.59,74,.51,2.16),
    (8.27,45,.34,2.42), (8.38,64,.32,2.34), (9.30,73,.44,1.6),
    (10.63,47,.42,3.34), (10.70,54,.31,3.4), (10.83,62,.34,3.1),
    (11.16,76,.39,2.75), (11.88,74,.48,3.0), (12.92,69,.38,2.6),
    (13.75,43,.39,2.14), (13.82,59,.24,2.23), (14.02,66,.41,2.4),
    (14.82,64,.25,2.29), (15.28,73,.26,1.16),
    (15.99,50,.42,4.01), (16.06,57,.30,3.9), (16.26,66,.34,3.7),
    (16.44,69,.31,3.5), (16.96,76,.25,2.95), (17.38,74,.39,2.64),
]:
    felt(*hit)

# Continuous low, rounded flow without hiss. A small acceleration follows the
# second sound. The mix expands in stereo when the camera enters the lumen.
u_phase = ((t-.45) % 1.0)
rise = np.exp(-np.square((u_phase-.225)/.183))
entry = ease(t-4.45,2.28)
inside = ease(t-9.55,1.68)
envelope = (.31+.50*entry+.43*inside)*(.79+.26*rise)
mono = .61*colour(t,62,142,3) + .29*colour(t,152,319,3) + .058*colour(t,362,647,3)
for ch in range(2):
    wash = .55*colour(t,91,258,3)+.104*colour(t,270,648,3)
    stream[:,ch] = (mono+(.53+.38*inside)*wash)*envelope
for j, peak in enumerate([6.0,10.65]):
    window = np.exp(-((t-peak)/np.where(t<peak,.76,.55))**2)
    pan = (ease(t-peak+1.,2.)*1.55-.775)*(-1 if j==1 else 1)
    surge = .54*colour(t,65,166,4)+.42*colour(t,145,412,3)+.1*colour(t,503,1030,3)
    for ch,sign in enumerate([-1,1]):
        stream[:,ch] += (surge + .19*colour(t,155,540,3))*np.sqrt(1+sign*pan)*window*(1.25+.30*j)


def room(sound,decay,offset):
    """Two original impulse responses with a low, soft, diffuse tail."""
    h=times(decay*1.12)
    z=bed()
    for side in range(2):
        ir=colour(h,140,2100)*np.exp(-6.9*h/decay)
        ir+= .44*colour(h,420,5600)*np.exp(-10*h/decay)
        ir*=ease(h-offset,.046)
        ir/=np.linalg.norm(ir)
        for tap in [0.,.008,.013,.028,.051,.069,.103]:
            ir[round((tap+offset+u(-.003,.003))*FS)]+=u(-.13,.13)
        z[:,side]=signal.oaconvolve(sound[:,side]*.80+sound[:,1-side]*.20,ir)[:N]
    return z


keys=rms_set(keys,.121)
strings=rms_set(strings,.079)
pulse=rms_set(pulse,.079)
stream=rms_set(stream,.017)
wet=.083*room(keys+strings+pulse*.29,1.04,.012)
wet+=.180*room(keys*.9+strings+stream*.44,4.14,.039)
for name,a in [('Piano',keys),('Strings',strings),('Heart',pulse),('Flow',stream),('Hall',wet)]:
    stats(name,a)
mix=keys+strings+pulse+stream+wet
mix=filt(filt(mix,30,'highpass'),8100,'lowpass')
mix*= (ease(t,.117)*ease(DURATION-t,2.42))[:,None]
mix=.93*np.tanh(.94*mix)
mix*=MASTER
stats('Master',mix)
assert mix.shape==(960000,2)
assert np.isfinite(mix).all() and np.abs(mix).max()<.92
print('Stereo correlation',np.corrcoef(mix.T)[0,1])
out=np.rint(32767*mix).astype(np.int16)
assert abs(out[0]).max()==0 and abs(out[-1]).max()==0
write(Path(__file__).with_name("score.wav"),FS,out)
