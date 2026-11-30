#!/usr/bin/env python3
"""Fits scripts/walk-placement.json. Run in the walk-tracks work folder (needs *.track.json, light.json
with each walk's brightest direction, and walk-placement-free.json for walks that don't start at a lift)."""
# Lift-lobby anchor: every walk in a building starts at the same point L. Choose turn per walk
# (light cue + fit) and one L per building so all walks stay inside the footprint.
import json,glob,math,numpy as np
B={'RAQS':(-5.43,-14.71,20,14.29,-14),'RAS':(12.32,-9.36,17.14,13.14,-20),'RIZQ':(30.43,8.86,14.29,27.14,0)}
LOBBY={'Raqs_2ndFloor','Raqs_3rdFloor','Raqs_4thFloor','Raqs_5thFloor','Ras_1stFloor','Ras_2ndFloor','Ras_4thFloor','Ras_5thFloor','Rizq_3rdFloor_1'}  # checked: these start at the lift doors
light=json.load(open('light.json')); MPU=2.0
walks={}
for f in sorted(glob.glob('*.track.json')):
    b=f.split('.')[0]; d=json.load(open(f))
    bid='RAQS' if b.startswith('Raqs') else 'RAS' if b.startswith('Ras') else 'RIZQ'
    x=np.array(d['x'])/MPU; z=np.array(d['z'])/MPU
    walks[b]=(bid,x-x[0],z-z[0])  # relative to start
out={}
for bid,(bx,bz,w,dd,rot) in B.items():
    r=math.radians(rot); C=math.degrees(math.atan2(-bz,-bx))
    names=[n for n in walks if walks[n][0]==bid and n in LOBBY]
    best=None
    for lu in np.linspace(-w/2+1,w/2-1,15):
      for lv in np.linspace(-dd/2+1,dd/2-1,13):
        tot=0; turns={}
        for n in names:
            _,x,z=walks[n]; bt=None
            for turn in range(0,360,6):
                a=math.radians(turn)+r
                u=lu+x*math.cos(a)-z*math.sin(a); v=lv+x*math.sin(a)+z*math.cos(a)
                over=np.clip(np.abs(u)-w/2,0,None).mean()+np.clip(np.abs(v)-dd/2,0,None).mean()
                L=light[n]['dir']; ang=abs(((turn+L)-C+180)%360-180)/180
                s=over*3+ang*1.5
                if bt is None or s<bt[0]: bt=(s,turn)
            tot+=bt[0]; turns[n]=bt[1]
        if best is None or tot<best[0]: best=(tot,lu,lv,turns)
    tot,lu,lv,turns=best
    print(bid,'lobby',round(lu,1),round(lv,1),'score',round(tot,2),turns)
    # lobby in plan: building frame -> plan rotate by -r
    px=bx+lu*math.cos(r)+lv*math.sin(r); pz=bz-lu*math.sin(r)+lv*math.cos(r)
    for n,t in turns.items():
        _,x0,z0=walks[n]; d=json.load(open(f'{n}.track.json'))
        # walk is centred on its mean in data; start offset s0=(x[0],z[0]) in walk frame; centre = L - rot(s0)
        sx=d['x'][0]/MPU; sz=d['z'][0]/MPU; a=math.radians(t)
        cx=px-(sx*math.cos(a)-sz*math.sin(a)); cz=pz-(sx*math.sin(a)+sz*math.cos(a))
        out[n]=dict(turn=t,dx=round(cx-bx,2),dz=round(cz-bz,2))
# Rizq->RAS link walk: keep old placement
old=json.load(open('walk-placement-free.json'))
for n in walks:
    if n not in LOBBY: out[n]=old[n]
json.dump(out,open('walk-placement2.json','w'),indent=1)
