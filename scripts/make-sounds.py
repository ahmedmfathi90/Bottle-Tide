"""Renders the game's sound effects to assets/sounds/*.wav.

Run from the project root:  python scripts/make-sounds.py
"""
import math
import os
import random
import struct
import wave

RATE = 44100
OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sounds')


def exp_ramp(v0, v1, t0, t1, t):
    if t <= t0:
        return v0
    if t >= t1:
        return v1
    return v0 * (v1 / v0) ** ((t - t0) / (t1 - t0))


def wave_value(kind, phase):
    if kind == 'triangle':
        p = (phase / (2 * math.pi)) % 1.0
        return 4 * abs(p - 0.5) - 1
    return math.sin(phase)


def add_tone(buf, start, length, kind, freq_at, gain_at):
    first = int(start * RATE)
    count = int(length * RATE)
    phase = 0.0
    for i in range(count):
        t = i / RATE
        phase += 2 * math.pi * freq_at(t) / RATE
        idx = first + i
        if idx < len(buf):
            buf[idx] += wave_value(kind, phase) * gain_at(t)


def write(name, buf):
    os.makedirs(OUT_DIR, exist_ok=True)
    # Short fade at both ends so playback never clicks.
    fade = int(0.003 * RATE)
    for i in range(min(fade, len(buf))):
        k = i / fade
        buf[i] *= k
        buf[-1 - i] *= k
    peak = max(1e-9, max(abs(s) for s in buf))
    scale = 0.9 / peak if peak > 0.9 else 1.0
    frames = b''.join(struct.pack('<h', int(max(-1, min(1, s * scale)) * 32767)) for s in buf)
    with wave.open(os.path.join(OUT_DIR, name), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(frames)


def tap():
    buf = [0.0] * int(0.11 * RATE)
    add_tone(buf, 0, 0.095, 'sine',
             lambda t: exp_ramp(980, 1420, 0, 0.06, t),
             lambda t: exp_ramp(0.11, 0.001, 0, 0.09, t))
    return buf


def pour(bubbles):
    buf = [0.0] * int((bubbles * 0.052 + 0.1) * RATE)
    for i in range(bubbles):
        base = 360 + i * 75 + (i % 2) * 35
        add_tone(buf, i * 0.052, 0.08, 'sine',
                 lambda t, b=base: exp_ramp(b, b * 1.48, 0, 0.065, t),
                 lambda t: exp_ramp(0.001, 0.09, 0, 0.015, t) if t < 0.015
                 else exp_ramp(0.09, 0.001, 0.015, 0.075, t))
    return buf


def add_noise(buf, start, length, gain_at, smooth=0.0, seed=1):
    """White noise; smooth (0..0.99) darkens it with a one-pole low-pass."""
    rnd = random.Random(seed)
    first = int(start * RATE)
    prev = 0.0
    for i in range(int(length * RATE)):
        n = rnd.uniform(-1, 1)
        prev = prev * smooth + n * (1 - smooth)
        idx = first + i
        if idx < len(buf):
            buf[idx] += prev * gain_at(i / RATE)


def add_ting(buf, start, freq, level, decay):
    # Glass rings with a slightly out-of-tune upper partial.
    for mult, amp in ((1.0, 1.0), (2.76, 0.35), (5.4, 0.12)):
        add_tone(buf, start, decay, 'sine',
                 lambda t, f=freq * mult: f,
                 lambda t, a=amp: level * a * exp_ramp(1, 0.001, 0, decay, t))


# Pitch steps for each finished bottle in a level: C, D, E, G, A, C
CAP_STEPS = [1.0, 1.1225, 1.2599, 1.4983, 1.6818, 2.0]


def cap_close(step):
    buf = [0.0] * int(0.75 * RATE)
    # Cap sliding down: short airy whoosh
    add_noise(buf, 0, 0.12, lambda t: 0.05 * math.sin(math.pi * t / 0.12), smooth=0.85, seed=3)
    # Cork seats on the glass
    add_noise(buf, 0.12, 0.03, lambda t: exp_ramp(0.45, 0.001, 0, 0.03, t), smooth=0.6, seed=7)
    add_tone(buf, 0.12, 0.06, 'sine',
             lambda t: exp_ramp(260, 140, 0, 0.05, t),
             lambda t: exp_ramp(0.35, 0.001, 0, 0.06, t))
    # Glass ting, higher for every bottle finished
    add_ting(buf, 0.15, 1318.5 * CAP_STEPS[step], 0.16, 0.55)
    return buf


def confetti_win():
    buf = [0.0] * int(2.1 * RATE)
    # Party popper: sharp pop plus a puff of air
    add_noise(buf, 0, 0.05, lambda t: exp_ramp(0.9, 0.001, 0, 0.05, t), smooth=0.3, seed=11)
    add_tone(buf, 0, 0.08, 'sine',
             lambda t: exp_ramp(180, 70, 0, 0.07, t),
             lambda t: exp_ramp(0.5, 0.001, 0, 0.08, t))
    add_noise(buf, 0.02, 0.35, lambda t: 0.12 * exp_ramp(1, 0.001, 0, 0.35, t), smooth=0.7, seed=12)
    # Confetti crackle
    rnd = random.Random(5)
    for _ in range(26):
        t0 = 0.08 + rnd.random() * 0.9
        add_noise(buf, t0, 0.012, lambda t: exp_ramp(0.18, 0.001, 0, 0.012, t),
                  smooth=0.2, seed=rnd.randint(0, 9999))
    # Fanfare: G C E G, then a held C major chord
    notes = [(0.12, 392.0), (0.22, 523.25), (0.32, 659.25), (0.42, 783.99)]
    for t0, f in notes:
        add_tone(buf, t0, 0.3, 'triangle', lambda t, f=f: f,
                 lambda t: 0.16 * exp_ramp(1, 0.001, 0, 0.3, t))
    for f in (523.25, 659.25, 783.99, 1046.5):
        add_tone(buf, 0.55, 1.3, 'triangle', lambda t, f=f: f,
                 lambda t: 0.1 * (t / 0.02 if t < 0.02 else exp_ramp(1, 0.001, 0.02, 1.3, t)))
    # Sparkle shimmer on top
    for i, f in enumerate((2093.0, 2637.0, 3136.0, 2637.0, 3520.0, 4186.0)):
        add_ting(buf, 0.6 + i * 0.09, f, 0.05, 0.4)
    return buf


def coin():
    buf = [0.0] * int(0.5 * RATE)
    add_tone(buf, 0, 0.09, 'sine', lambda t: 987.77,
             lambda t: exp_ramp(0.18, 0.02, 0, 0.09, t))
    add_tone(buf, 0.08, 0.4, 'sine', lambda t: 1318.5,
             lambda t: exp_ramp(0.2, 0.001, 0, 0.4, t))
    add_tone(buf, 0.08, 0.4, 'sine', lambda t: 2637.0,
             lambda t: exp_ramp(0.05, 0.001, 0, 0.25, t))
    return buf


if __name__ == '__main__':
    write('tap.wav', tap())
    write('pour-short.wav', pour(5))
    write('pour-long.wav', pour(7))
    for i in range(len(CAP_STEPS)):
        write(f'cap-{i + 1}.wav', cap_close(i))
    write('win.wav', confetti_win())
    write('coin.wav', coin())
    print('sounds written to', os.path.normpath(OUT_DIR))
