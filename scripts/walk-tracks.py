#!/usr/bin/env python3
"""
Turns the 360° walk videos into Street View tracks: src/lib/streetview/walks.data.ts.

For each <name>_web.mp4 in a folder:
  1. Optical flow along the horizon, 4 times a second. A 360° frame's sideways flow is
     c0 + k*sin(az - fwd): c0 is the camera turning, and fwd is where it is walking towards.
  2. Integrate both into a walk (0.28 m per moving step, about walking pace) and close loops.
  3. Stops every 4 m.
Pinning each walk onto its building (turn, dx, dz) lives in scripts/walk-placement.json, first
fitted so the walk sits inside its building with its brightest side facing the courtyard.

The courtyard walk (Courtyard_1, 393 s) is split into four videos on its 1 s keyframes, at 99.099,
197.197 and 295.295 s, to keep each under the media bucket's 50 MB limit. Its parts' tracks are
slices of the whole walk's track (all in one frame), so track the whole video once and slice it.
Courtyard walks are pinned by hand, each part on its own (turn, dx, dz, scale) so heading drift is
corrected part by part, on the landmarks Sidd gave for Courtyard_1 (a loop): 0:08 the RAS-RAQS
ground-floor common area, walking to the RAS side; 0:40 the RAS board; 1:06 the canteen; 1:20 the
RIZQ board; 2:35 the Rooh-Raah reception, Raah side; 2:58 the Rooh reception; 4:16 RANG; 5:20 the
RTA board; the end back at the RAS-RAQS common area. Outdoors the odometry runs long (far-off walls move little), hence their smaller scale.

Usage: python3 scripts/walk-tracks.py <folder of *_web.mp4> [work folder]
Needs ffmpeg, numpy and opencv-python-headless.
"""

import glob, json, math, os, subprocess, sys
import cv2
import numpy as np

FPS, W, H, STEP_M = 4, 720, 360, 0.28
META = {
 'Ras_GroundFloor':('ras-g','RAS ground floor','RAS',0,None),
 'Ras_FirstGroundStaircase':('ras-stairs-g1','RAS stairs, ground to 1st','RAS',0,1),
 'Ras_GroundFirstFloor':('ras-g1','RAS ground to 1st floor','RAS',0,1),
 'Ras_1stFloor':('ras-1','RAS 1st floor','RAS',1,None),
 'Ras_2ndFloor':('ras-2','RAS 2nd floor','RAS',2,None),
 'Ras_4thFloor':('ras-4','RAS 4th floor','RAS',4,None),
 'Ras_5thFloor':('ras-5','RAS 5th floor','RAS',5,None),
 'Raqs_GroundFloor':('raqs-g','RAQS ground floor','RAQS',0,None),
 'Raqs_2ndFloor':('raqs-2','RAQS 2nd floor','RAQS',2,None),
 'Raqs_3rdFloor':('raqs-3','RAQS 3rd floor','RAQS',3,None),
 'Raqs_4thFloor':('raqs-4','RAQS 4th floor','RAQS',4,None),
 'Raqs_5thFloor':('raqs-5','RAQS 5th floor','RAQS',5,None),
 'Rizq_3rdFloor_1':('rizq-3','RIZQ 3rd floor','RIZQ',3,None),
 'Rizq_3rdFloor_2_RasConnection':('rizq-3-ras','RIZQ 3rd floor, link to RAS','RIZQ',3,None),
 'Courtyard_RizqEntrance':('rizq-g','RIZQ ground floor, from the courtyard','RIZQ',0,None),
 'RangRta_GroundFloor':('rang-g','RANG and RTA ground floor','RANG',0,None),
 'Rang_1stFloorElevator':('rang-1-lift','RANG 1st floor, from the lift','RANG',1,None),
 'Rang_1stFloor':('rang-1','RANG 1st floor','RANG',1,None),
 'RangRta_Connector1stFloor':('rang-rta-1','RTA to RANG bridge, 1st floor','RTA',1,None),
 'Rang_2ndFloor':('rang-2','RANG 2nd floor','RANG',2,None),
 'Rang_3rdFloor':('rang-3','RANG 3rd floor','RANG',3,None),
 'Rang_4thFloor':('rang-4','RANG 4th floor','RANG',4,None),
 'RangRta_5thFloor':('rang-5','RANG and RTA 5th floor','RANG',5,None),
 'Rta_2ndFloor':('rta-2','RTA 2nd floor','RTA',2,None),
 'Rta_3rdFloor':('rta-3','RTA 3rd floor','RTA',3,None),
 'Rta_4thFloor':('rta-4','RTA 4th floor','RTA',4,None),
 'SMI_Reception':('rooh-g','ROOH ground floor, the SMI reception','ROOH',0,None),
 'Rooh_1stFloorStaircase':('rooh-stairs-1','ROOH stairs to the 1st floor','ROOH',1,None),
 'Rooh_1stFloor':('rooh-1','ROOH 1st floor','ROOH',1,None),
 'Rooh_3rdFloor':('rooh-3','ROOH 3rd floor','ROOH',3,None),
 'Rooh_4thFloor':('rooh-4','ROOH 4th floor','ROOH',4,None),
 'Rooh_5thFloor':('rooh-5','ROOH 5th floor','ROOH',5,None),
 'Walkway_OutsideSMI_1':('walkway-1','Walkway outside SMI','COURTYARD',0,None),
 'Walkway_OutsideSMI_2':('walkway-2','Walkway outside SMI, second take','COURTYARD',0,None),
 'Courtyard_1_part1':('court-1','Courtyard walk, part 1','COURTYARD',0,None),
 'Courtyard_1_part2':('court-2','Courtyard walk, part 2','COURTYARD',0,None),
 'Courtyard_1_part3':('court-3','Courtyard walk, part 3','COURTYARD',0,None),
 'Courtyard_1_part4':('court-4','Courtyard walk, part 4','COURTYARD',0,None),
}


def odometry(src):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-vf", f"fps={FPS},scale={W}:{H}",
                          "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
    frames = []
    while True:
        b = p.stdout.read(W * H)
        if len(b) < W * H:
            break
        frames.append(np.frombuffer(b, np.uint8).reshape(H, W))
    th = (np.arange(W) + 0.5) / W * 2 * np.pi
    A = np.stack([np.ones(W), np.sin(th), np.cos(th)], 1)
    rows = slice(int(H * 0.30), int(H * 0.48))  # just above the horizon, clear of the person filming
    out = []
    for i in range(1, len(frames)):
        f = cv2.calcOpticalFlowFarneback(frames[i - 1], frames[i], None, 0.5, 5, 25, 3, 7, 1.5, 0)
        um = np.median(f[rows, :, 0], axis=0)
        w = np.ones(W)
        for _ in range(4):
            x, *_ = np.linalg.lstsq(A * w[:, None], um * w, rcond=None)
            r = um - A @ x
            s = np.median(np.abs(r)) * 1.5 + 1e-6
            w = 1 / (1 + (r / s) ** 2)
        c0, c1, c2 = x
        out.append((c0 / W * 360, math.atan2(-c2, c1), math.hypot(c1, c2)))
    return np.array(out)

def track(o):
    yaw, phi, mag = o[:, 0], o[:, 1], o[:, 2]
    k = np.ones(8) / 8
    sx = np.convolve(np.sin(phi) * mag, k, "same"); cx = np.convolve(np.cos(phi) * mag, k, "same")
    R = -np.radians(np.cumsum(yaw))
    psi = np.arctan2(sx, cx) + R
    mov = np.clip(np.hypot(sx, cx) - 1.0, 0, 1)
    x = np.r_[0, np.cumsum(np.cos(psi) * mov * STEP_M)]; z = np.r_[0, np.cumsum(np.sin(psi) * mov * STEP_M)]
    R = np.r_[0, R]; length = float((mov * STEP_M).sum()); closure = float(math.hypot(x[-1], z[-1]))
    loop = closure < 0.12 * length
    if loop:
        t = np.linspace(0, 1, len(x)); x -= t * x[-1]; z -= t * z[-1]
    x -= x.mean(); z -= z.mean()
    dist = np.r_[0, np.cumsum(mov * STEP_M)]
    stops = [0]
    for i in range(1, len(dist)):
        if dist[i] - dist[stops[-1]] >= 4.0:
            stops.append(i)
    if dist[-1] - dist[stops[-1]] > 1.5:
        stops.append(len(dist) - 1)
    return dict(fps=FPS, length=round(length, 1), loop=bool(loop), R=[float(np.degrees(v)) for v in R],
                x=x.tolist(), z=z.tolist(), stops=[i / FPS for i in stops])

if __name__ == "__main__":
    src = sys.argv[1]; work = sys.argv[2] if len(sys.argv) > 2 else "walk-tracks"
    os.makedirs(work, exist_ok=True)
    for name in META:
        out = os.path.join(work, f"{name}.track.json")
        if not os.path.exists(out):
            json.dump(track(odometry(os.path.join(src, f"{name}_web.mp4"))), open(out, "w"))
            print("tracked", name)
    here = os.path.dirname(os.path.abspath(__file__))
    os.chdir(work)
    sys.argv = ["gen", os.path.join(here, "..", "src", "lib", "streetview", "walks.data.ts"),
                os.path.join(here, "walk-placement.json")]
    exec(compile(open(os.path.join(here, "walk-gen.py")).read(), "walk-gen.py", "exec"))
