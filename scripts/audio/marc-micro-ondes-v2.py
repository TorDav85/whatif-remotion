"""Voix XTTS et bruitages du micro-ondes géant, à 30 images/seconde."""
import os
os.environ.setdefault('OMP_NUM_THREADS', '4')
from episode import ROOT, RATE, ffmpeg, run, add, lowpass, thud, window, whoosh
import numpy as np
from scipy.io.wavfile import write

SLUG = 'marc-micro-ondes-v2'

def ambience(length, beats):
    rng = np.random.default_rng(1086)
    t = np.arange(length*RATE)/RATE
    phase = t*2*np.pi
    motor = window(t, 6.85, 35.88, .065)
    fan = lowpass(rng.normal(size=len(t)), 48)
    fx = motor*(.024*np.sin(phase*100)+.012*np.sin(phase*201)+.045*fan)
    for at in (3.17,35.87):
        add(fx, at-.45, whoosh(rng,.45),.12)
        add(fx, at, thud(rng,84,.34,.64),.25)
        add(fx, at+.085, thud(rng,157,.19,.38),.09)
    for at in (6.76,6.94,36.03):
        d = np.arange(int(.115*RATE))/RATE
        add(fx,at,np.sin(2*np.pi*d*1170)*np.sin(np.pi*d/.115)**.48,.065)
    for at in (11.8,13.3,14.55,15.95,21.1,29.4):
        add(fx,at,whoosh(rng,.58),.14)
    for at in (27.7,28.28,30.18,30.38):
        d = np.arange(int(.45*RATE))/RATE
        for hz in (2670,3330,5217):
            add(fx,at+rng.uniform(0,.044),np.sin(2*np.pi*hz*d)*np.exp(-d*17),.026)
    for at in rng.uniform(30.72,33.52,57):
        d = np.arange(int(.095*RATE))/RATE
        add(fx,at,rng.standard_normal(len(d))*np.exp(-d*95),.074)
    for at in (39.14,39.58,40.02,40.48):
        add(fx,at,thud(rng,92,.24,.31),.13)
    p = ROOT/'out'/SLUG
    write(p/'effets.wav',RATE,(np.clip(fx,-.96,.96)*32767).astype(np.int16))
    target = SLUG+'/ambience.wav'
    ffmpeg('-y','-i',p/'music-48s-417c81d90f44.wav','-i',p/'effets.wav',
           '-filter_complex','[0:a]loudnorm=I=-24:TP=-6:LRA=12,aresample=48000[score];[score][1:a]amix=inputs=2:normalize=0,alimiter=limit=0.82:level=false,afade=t=out:st=47.45:d=0.55',
           '-ar','48000','-ac','2',ROOT/'public'/target)
    return target

if __name__ == '__main__':
    run(SLUG,ambience,seed_base=61300,fix_gain=True,measure=True)
