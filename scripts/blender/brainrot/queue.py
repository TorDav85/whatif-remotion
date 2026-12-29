"""Rendu Cycles par plans, avec reprise, contrôle de temps et journal individuel."""
import sys,time,os,subprocess,re,datetime
from pathlib import Path
from statistics import median
here=Path(__file__).resolve().parent
cache=here.parents[2]/'.cache/pain2'
directory=cache/'frames'
exe=Path(r'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe')
cuts=[0,60,108,216,240,276,324,384,432,504,576,648,720,792,864,912,960,1032,1080,1152,1200,1248,1296,1380,1440]
def now():return datetime.datetime.now().strftime('%H:%M:%S')
def main():
    first=int(sys.argv[1])
    target=datetime.datetime.fromisoformat(sys.argv[2]).timestamp()
    stop=int(sys.argv[3]) if len(sys.argv)>3 else 1440
    speed=2.9
    for i,(l,r) in enumerate(zip(cuts,cuts[1:])):
        l=max(l,first);r=min(stop,r)
        if l>=r:continue
        unseen=lambda f:not (directory/f'{f:04d}.png').is_file()
        if not any(map(unseen,range(l,r))):continue
        left=sum(unseen(f) and not (109<=f<216 or 648<=f<720) for f in range(l,1440))
        aim=(target-time.time())/max(1,left)
        w,spp=720,6
        if aim<speed*5.6:spp=5
        if aim<speed*4.6:spp=4
        if aim<speed*3.65:spp=3
        if aim<speed*2.85:w=630
        if aim<speed*2.2:w=540
        if aim<speed*1.65:spp=2
        if aim<speed*1.04:w=450
        log=cache/f'batch-{l}.log'
        print(now(),l,r,'taille',w,'spp',spp,'objectif',round(aim,2),'s/image',flush=True)
        for retry in range(2):
            with log.open('w') as file:
                result=subprocess.run([exe,'-b','--factory-startup','--disable-autoexec','--offline-mode','--python-exit-code','1',
                   '-P',str(here/'gravity.py'),'--','render',str(l),str(r),str(w),str(spp)],stdout=file,stderr=subprocess.STDOUT)
            if result.returncode==0 and not any(map(unseen,range(l,r))):break
        else: raise RuntimeError(log)
        times=[float(x) for x in re.findall(r'FRAME temp-\d+.png ([\d.]+)',log.read_text(errors='replace'))]
        if times:
            current=median(times[-20:])/(w/720)**2/spp
            speed=.18*speed+.82*current
            print(now(),'terminé',r,'médiane',round(median(times),2),'s/image',flush=True)
if __name__=='__main__':main()
