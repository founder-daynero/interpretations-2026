"use client";
/**
 * Street View-style walk through the real 360° footage.
 *
 * You stand at a stop and drag to look around. Chevrons on the floor step you to the next stop
 * along the walk (the video plays between them, so you see the real walk), back, or across onto
 * another walk or the stairs. Floor chips jump up or down. When a project is picked, a guide arrow
 * at the bottom always points at it, its pin shows in the view when you face it, and the chevron
 * that heads its way turns pink.
 *
 * The picture is turned every frame by the walk's recovered heading, so "ahead" in the view is a
 * real direction on the campus plan, and your view stays steady while the video moves.
 */
import { Html } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projectPosition } from "@/lib/domain/campus";
import { currentPin, type Project, type RoomPin } from "@/lib/domain/types";
import type { ClientCatalog } from "@/lib/visitor/catalog-context";
import {
  aheadOnRoute,
  entrancesAt,
  floorsWithWalks,
  goalStop,
  headingOffset,
  legsFrom,
  routeGraph,
  routeTo,
  showsBuilding,
  type Leg,
  linksFrom,
  nearestStop,
  OUTDOORS,
  placeName,
  positionAt,
  videoUrl,
  type Link,
  type Stop,
  type Walk,
} from "@/lib/streetview/walks";

const EYE = 1.6;
const PINK = "#e52e82";
const YELLOW = "#fbed21";

const floorShort = (f: number) => (f === 0 ? "G" : String(f));
const wrap0 = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const floorLong = (f: number) => (f === 0 ? "Ground floor" : `Floor ${f}`);

/** One leg of a route in words: "Take the lift down to the ground floor", "Out to the courtyard", "Into RIZQ". */
function legText(l: Leg, prev: string, c: ClientCatalog): string {
  if (l.kind === "lift") {
    const ride = `lift ${l.toFloor! < l.floor ? "down" : "up"} to ${floorLong(l.toFloor!).toLowerCase()}`;
    return l.buildingId !== prev ? `Into ${c.buildingName(l.buildingId)}, ${ride}` : `Take the ${ride}`;
  }
  if (l.buildingId === OUTDOORS) return prev === OUTDOORS ? "Cross the courtyard" : "Out to the courtyard";
  if (l.buildingId !== prev) return `Into ${c.buildingName(l.buildingId)}`;
  return `Along the ${floorLong(l.floor).toLowerCase()}`;
}

interface View {
  /** Plan bearing you are looking along, radians. */
  yaw: number;
  pitch: number;
  fov: number;
}

/** One <video> element and its texture: seek to a stop, or play forward to the next one. */
class WalkPlayer {
  readonly video: HTMLVideoElement;
  readonly texture: THREE.VideoTexture;
  private goal: number | null = null;
  constructor() {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    this.video = v;
    this.texture = new THREE.VideoTexture(v);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }
  get time() {
    return this.video.currentTime;
  }
  /** Show second `t` of `url`, paused. Calls back once the frame is there (or on failure). */
  show(url: string, t: number, done: () => void, failed: () => void) {
    const v = this.video;
    this.goal = null;
    v.pause();
    const seek = () => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        // A paused video doesn't always report the new frame, so push it to the GPU by hand.
        this.texture.needsUpdate = true;
        done();
      };
      v.addEventListener("seeked", finish, { once: true });
      // Seeking to where the video already is may not fire "seeked"; and never leave you on a black screen.
      if (Math.abs(v.currentTime - t) < 0.01) setTimeout(finish, 0);
      setTimeout(finish, 6000);
      v.currentTime = t;
    };
    if (v.src !== url) {
      v.src = url;
      v.addEventListener("loadedmetadata", seek, { once: true });
      v.addEventListener("error", failed, { once: true });
      v.load();
    } else seek();
  }
  /** Play forward (a little faster than walking pace) until second `t`, then pause. */
  playTo(t: number, done: () => void, failed: () => void) {
    const v = this.video;
    this.goal = t;
    v.playbackRate = 1.75;
    v.play().catch(failed);
    // Over a slow connection the video can stall while it buffers, which would leave you mid-step with no
    // arrows. If it stops making progress, give up playing and jump straight to the stop instead.
    let last = v.currentTime;
    let lastMoved = performance.now();
    const check = () => {
      if (this.goal !== t) return;
      if (v.currentTime >= t || v.ended) {
        v.pause();
        this.goal = null;
        done();
        return;
      }
      const now = performance.now();
      if (v.currentTime !== last) {
        last = v.currentTime;
        lastMoved = now;
      } else if (now - lastMoved > 1500) {
        v.pause();
        this.goal = null;
        failed();
        return;
      }
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  }
  dispose() {
    this.goal = null;
    this.video.pause();
    this.video.removeAttribute("src");
    this.texture.dispose();
  }
}

function Pano({ player, walk }: { player: WalkPlayer; walk: Walk }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(50, 72, 36);
    g.scale(-1, 1, 1);
    return g;
  }, []);
  // A black disc under your feet hides the person holding the camera.
  const cap = useMemo(() => new THREE.SphereGeometry(48, 48, 8, 0, Math.PI * 2, Math.PI - 0.62, 0.62), []);
  useFrame(() => {
    mesh.current?.rotation.set(0, -headingOffset(walk, player.time), 0);
  });
  return (
    <>
      <mesh ref={mesh} geometry={geo}>
        <meshBasicMaterial map={player.texture} />
      </mesh>
      <mesh geometry={cap}>
        <meshBasicMaterial color="#000000" side={THREE.BackSide} />
      </mesh>
    </>
  );
}

/** Points the camera along `view` every frame. */
function LookRig({ view }: { view: React.RefObject<View> }) {
  useFrame((state) => {
    const camera = state.camera as THREE.PerspectiveCamera;
    const v = view.current;
    camera.position.set(0, 0, 0);
    const c = Math.cos(v.pitch);
    camera.lookAt(Math.cos(v.yaw) * c, Math.sin(v.pitch), Math.sin(v.yaw) * c);
    if (Math.abs(camera.fov - v.fov) > 0.01) {
      camera.fov = v.fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

const chevronGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.55, 0);
  s.lineTo(-0.15, 0.55);
  s.lineTo(-0.15, 0.25);
  s.lineTo(0.2, 0);
  s.lineTo(-0.15, -0.25);
  s.lineTo(-0.15, -0.55);
  s.closePath();
  return new THREE.ShapeGeometry(s);
})();

function Chevron({
  link,
  highlight,
  disabled,
  onGo,
  row = 0,
}: {
  link: Link;
  /** Labels of arrows that point nearly the same way are stacked, so they don't overlap. */
  row?: number;
  highlight: boolean;
  disabled: boolean;
  onGo: () => void;
}) {
  const [hover, setHover] = useState(false);
  // Far enough out that the arrows sit close to eye level: nearer in, they drop off the bottom of the
  // screen as soon as you zoom in or look up a little.
  const dist = 6;
  const x = Math.cos(link.bearing) * dist;
  const z = Math.sin(link.bearing) * dist;
  const color = highlight ? PINK : hover ? "#ffffff" : YELLOW;
  return (
    <group position={[x, -EYE + 0.02, z]} rotation={[0, -link.bearing, 0]}>
      {/* Tilted up towards you a little, so it reads as an arrow and not a sliver on the ground. */}
      <group rotation={[0, 0, 0.45]}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          scale={1.7}
          geometry={chevronGeo}
          onClick={(e) => {
            e.stopPropagation();
            if (!disabled) onGo();
          }}
          onPointerOver={() => setHover(true)}
          onPointerOut={() => setHover(false)}
        >
          <meshBasicMaterial color={color} transparent opacity={disabled ? 0.35 : 0.95} depthTest={false} />
        </mesh>
      </group>
      {/* A bigger invisible hit area, so the chevron is easy to tap on a phone. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) onGo();
        }}
      >
        <circleGeometry args={[1.8, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {(((link.kind === "across" || link.kind === "stairs") && link.label) || highlight) && (
        <Html position={[0.2, 0.7 + row * 0.8, 0]} center zIndexRange={[20, 10]}>
          <button
            type="button"
            disabled={disabled}
            onClick={onGo}
            className={`block cursor-pointer px-1.5 py-0.5 font-condensed text-[12px] font-bold tracking-[0.05em] whitespace-nowrap uppercase ${highlight ? "bg-[#e52e82] text-white" : "bg-black/85 text-white"}`}
          >
            {highlight ? (link.kind === "across" ? `This way: ${link.label}` : "This way") : link.label}
          </button>
        </Html>
      )}
    </group>
  );
}

/** A sign on a building entrance seen in the footage (no footage inside it yet). */
function EntranceSign({ bearing, label }: { bearing: number; label: string }) {
  const d = 9;
  return (
    <Html position={[Math.cos(bearing) * d, 0.2, Math.sin(bearing) * d]} center zIndexRange={[18, 8]}>
      <span className="pointer-events-none flex flex-col items-center" data-testid="sv-entrance">
        <span className="border-2 border-black bg-white px-1.5 py-0.5 font-condensed text-[12px] font-bold tracking-[0.05em] whitespace-nowrap text-black uppercase">
          {label}
        </span>
        <span className="text-lg leading-none text-white drop-shadow-[0_1px_0_#000]">▼</span>
      </span>
    </Html>
  );
}

function TargetPin({ bearing, label }: { bearing: number; label: string }) {
  const d = 14;
  return (
    <Html position={[Math.cos(bearing) * d, 0.6, Math.sin(bearing) * d]} center zIndexRange={[30, 20]}>
      <span className="pointer-events-none flex flex-col items-center" data-testid="sv-target-pin">
        <span className="border-2 border-black bg-[#fbed21] px-2 py-1 font-condensed text-[13px] font-bold tracking-[0.04em] whitespace-nowrap text-black uppercase">
          {label}
        </span>
        <span className="h-6 w-0.5 bg-[#fbed21]" />
        <span className="size-3 rounded-full border-2 border-black bg-[#e52e82]" />
      </span>
    </Html>
  );
}

/** Drag to look, wheel or pinch to zoom. Taps go through to the chevrons. */
function useLookControls(el: React.RefObject<HTMLDivElement | null>, view: React.RefObject<View>) {
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const v = view.current;
      if (pts.size === 2) {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) v.fov = Math.max(35, Math.min(95, v.fov * (pinch / d)));
        pinch = d;
        return;
      }
      const k = (v.fov / node.clientHeight) * (Math.PI / 180);
      v.yaw -= (e.clientX - p.x) * k;
      v.pitch = Math.max(-1.2, Math.min(1.2, v.pitch + (e.clientY - p.y) * k));
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = view.current;
      v.fov = Math.max(35, Math.min(95, v.fov + e.deltaY * 0.04));
    };
    const key = (e: KeyboardEvent) => {
      const v = view.current;
      if (e.key === "ArrowLeft") v.yaw -= 0.15;
      else if (e.key === "ArrowRight") v.yaw += 0.15;
    };
    node.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
    node.addEventListener("wheel", wheel, { passive: false });
    addEventListener("keydown", key);
    return () => {
      node.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      node.removeEventListener("wheel", wheel);
      removeEventListener("keydown", key);
    };
  }, [el, view]);
}

function MiniMap({
  catalog,
  walks,
  stop,
  here,
  yaw,
  target,
  path,
}: {
  catalog: ClientCatalog;
  walks: Walk[];
  stop: Stop;
  here: { x: number; z: number };
  yaw: number;
  target: { x: number; z: number } | null;
  /** The route there, as plan points (walking legs only). */
  path?: { x: number; z: number }[];
}) {
  const b = catalog.buildings.find((x) => x.id === stop.walk.buildingId);
  // Frame the current building and its neighbours, centred on you.
  const r = 26;
  const vb = `${here.x - r} ${here.z - r} ${r * 2} ${r * 2}`;
  const sameFloor = walks.filter((w) => w.floor === stop.floor && w.floorTo === undefined);
  const cone = 9;
  return (
    <svg
      viewBox={vb}
      className="size-full"
      role="img"
      aria-label={`Mini map: you are in ${b?.name ?? "the courtyard"}, ${floorLong(stop.floor).toLowerCase()}`}
    >
      <rect x={here.x - r} y={here.z - r} width={r * 2} height={r * 2} fill="#0b0b0b" />
      {catalog.buildings.map((x) => (
        <g key={x.id} transform={`translate(${x.x} ${x.z}) rotate(${(-x.rotation * 180) / Math.PI})`}>
          <rect
            x={-x.w / 2}
            y={-x.d / 2}
            width={x.w}
            height={x.d}
            fill={x.id === b?.id ? "#ffffff" : "#3a3a3a"}
            stroke={PINK}
            strokeWidth={0.35}
          />
          <text
            y={x.id === b?.id ? -x.d / 2 - 1 : 1.2}
            textAnchor="middle"
            fontSize={3.2}
            fill={x.id === b?.id ? "#ffffff" : "#bdbdbd"}
            transform={`rotate(${(x.rotation * 180) / Math.PI})`}
            style={{ fontFamily: "var(--font-heading)" }}
          >
            {x.name}
          </text>
        </g>
      ))}
      {sameFloor.map((w) => (
        <polyline
          key={w.id}
          points={w.stops
            .map((t) => positionAt(w, t))
            .map((p) => `${p.x},${p.z}`)
            .join(" ")}
          fill="none"
          stroke={w === stop.walk ? "#111111" : "#9a9a9a"}
          strokeWidth={0.5}
          strokeDasharray={w === stop.walk ? undefined : "1 1"}
        />
      ))}
      {target && (
        <>
          {path && path.length > 1 ? (
            <polyline
              points={[here, ...path].map((q) => `${q.x},${q.z}`).join(" ")}
              fill="none"
              stroke={YELLOW}
              strokeWidth={0.6}
              strokeLinejoin="round"
            />
          ) : (
            <line x1={here.x} y1={here.z} x2={target.x} y2={target.z} stroke={YELLOW} strokeWidth={0.6} />
          )}
          <circle cx={target.x} cy={target.z} r={1.4} fill={YELLOW} stroke="#000" strokeWidth={0.4} />
        </>
      )}
      <path
        d={`M${here.x},${here.z} L${here.x + Math.cos(yaw - 0.5) * cone},${here.z + Math.sin(yaw - 0.5) * cone} A${cone},${cone} 0 0 1 ${here.x + Math.cos(yaw + 0.5) * cone},${here.z + Math.sin(yaw + 0.5) * cone} Z`}
        fill={PINK}
        opacity={0.45}
      />
      <circle cx={here.x} cy={here.z} r={1.5} fill={PINK} stroke="#fff" strokeWidth={0.5} />
    </svg>
  );
}

export interface StreetViewProps {
  catalog: ClientCatalog;
  walks: Walk[];
  stops: Stop[];
  start: Stop;
  /** The project to guide you to, if any. */
  target: Project | null;
  onTarget: (id: string | null) => void;
  onClose: () => void;
  /**
   * Team dashboard only: pin this project's room. Shows a "Pin room here" bar that saves the stop you
   * stand at and the way you face.
   */
  pinning?: { project: Project; onPin: (pin: RoomPin) => void; status?: string; busy?: boolean };
}

export default function StreetView({
  catalog: c,
  walks,
  stops,
  start,
  target,
  onTarget,
  onClose,
  pinning,
}: StreetViewProps) {
  const [player] = useState(() => new WalkPlayer());
  useEffect(() => {
    if (process.env.NODE_ENV === "development") (window as unknown as { __walk: WalkPlayer }).__walk = player;
    return () => player.dispose();
  }, [player]);
  const [stop, setStop] = useState(start);
  const [moving, setMoving] = useState(false);
  const [fade, setFade] = useState(true);
  const [failed, setFailed] = useState(false);
  const [startYaw] = useState(() => linksFrom(start, stops).find((l) => l.kind === "forward")?.bearing ?? 0);
  const view = useRef<View>({ yaw: startYaw, pitch: -0.08, fov: 75 });
  const wrapRef = useRef<HTMLDivElement>(null);
  useLookControls(wrapRef, view);
  const clipUrls = useMemo(() => c.zones.flatMap((z) => z.clips.map((x) => x.url)), [c.zones]);
  const metres = c.settings.metresPerUnit;

  // HUD values that follow the camera: refreshed a few times a second, not every frame.
  const [hud, setHud] = useState({ yaw: startYaw, x: start.x, z: start.z });
  useEffect(() => {
    const id = setInterval(() => {
      const p = moving ? positionAt(stop.walk, player.time) : stop;
      setHud({ yaw: view.current.yaw, x: p.x, z: p.z });
    }, 120);
    return () => clearInterval(id);
  }, [player, stop, moving]);

  /** Show `to`, fading over the jump (a seek in the same video, or a different video). */
  const arrive = useCallback(
    (to: Stop) =>
      player.show(
        videoUrl(to.walk, clipUrls),
        to.t,
        () => {
          setStop(to);
          setFade(false);
          setFailed(false);
        },
        () => setFailed(true),
      ),
    [player, clipUrls],
  );
  const jump = (to: Stop) => {
    setFade(true);
    setMoving(false);
    setTimeout(() => arrive(to), 160);
  };

  useEffect(() => {
    arrive(start);
  }, [arrive, start]);

  // Development only: jump to a stop and face a bearing, for checking arrows against the footage.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    (window as unknown as { __sv: unknown }).__sv = {
      jumpTo: (id: string, yaw: number) => {
        const s = stops.find((x) => x.id === id);
        if (!s) return;
        view.current.yaw = yaw;
        setFade(true);
        arrive(s);
      },
      links: (id: string) => linksFrom(stops.find((x) => x.id === id)!, stops),
      entrances: (id: string) => entrancesAt(stops.find((x) => x.id === id)!, stops),
    };
  }, [arrive, stops]);

  const go = (l: Link) => {
    if (moving) return;
    if (l.kind === "forward" && l.to.walk === stop.walk && l.to.index === stop.index + 1) {
      // Play the real walk to the next stop.
      setMoving(true);
      const next = l.to;
      player.playTo(
        next.t,
        () => {
          setMoving(false);
          setStop(next);
        },
        () => jump(next),
      );
    } else {
      // Through a doorway: arrive facing away from the door you came through.
      if (l.face !== undefined) view.current.yaw = l.face;
      jump(l.to);
    }
  };

  const links = useMemo(() => linksFrom(stop, stops), [stop, stops]);
  const entrances = useMemo(() => entrancesAt(stop, stops), [stop, stops]);
  // Stack the labels of arrows that point nearly the same way.
  const rows = useMemo(() => {
    const out = new Map<Link, number>();
    const labelled = links
      .filter((l) => (l.kind === "across" || l.kind === "stairs") && l.label)
      .sort((a, b) => wrap0(a.bearing) - wrap0(b.bearing));
    labelled.forEach((l, i) => {
      const prev = labelled[i - 1];
      out.set(l, prev && Math.abs(wrap0(l.bearing - prev.bearing)) < 0.6 ? (out.get(prev) ?? 0) + 1 : 0);
    });
    return out;
  }, [links]);
  const floors = floorsWithWalks(walks, stop.walk.buildingId);

  // Wayfinding to the chosen project: a real route over the walks and lifts. Changing buildings goes down to
  // the ground floor, out across the courtyard and in again, never straight through walls.
  const tp = target ? projectPosition(target, c) : null;
  const graph = useMemo(() => routeGraph(stops), [stops]);
  const goal = useMemo(
    () => (target && tp ? goalStop(stops, tp, target.buildingId, target.floor, currentPin(target)) : undefined),
    [stops, target, tp],
  );
  const route = useMemo(() => (goal ? routeTo(graph, stops, goal) : undefined), [graph, stops, goal]);
  const guide = useMemo(() => {
    if (!target || !tp || !goal || !route) return null;
    const hop = route.next.get(stop.id);
    const legs = legsFrom(route, stop);
    // Arrived: on the project's floor (or outside its building) and no further move is needed.
    const here = !hop || (legs.length === 0 && stop.walk.buildingId === goal.walk.buildingId);
    // At a pinned room's own stop, point the way the team faced when they pinned its door.
    const pin = currentPin(target);
    const atDoor = Boolean(pin && stop.id === goal.id);
    const aim = here ? tp : aheadOnRoute(route, stop);
    const bearing = atDoor && pin ? pin.heading : Math.atan2(aim.z - stop.z, aim.x - stop.x);
    // Metres still to walk along the route (lifts don't count).
    let m = 0;
    const path: { x: number; z: number }[] = [];
    for (let s: Stop = stop, i = 0; i < 400; i++) {
      const h = route.next.get(s.id);
      if (!h) break;
      if (h.kind === "walk") m += Math.hypot(h.to.x - s.x, h.to.z - s.z);
      path.push({ x: h.to.x, z: h.to.z });
      s = h.to;
    }
    m = Math.round(m * metres);
    const lift = hop?.kind === "lift" ? hop : undefined;
    const best = hop?.kind === "walk" ? links.find((l) => l.to.id === hop.to.id) : undefined;
    const steps = legs.map((l, i) => legText(l, i ? legs[i - 1].buildingId : stop.walk.buildingId, c));
    const indoorsElsewhere = goal.walk.buildingId === OUTDOORS && target.buildingId !== OUTDOORS;
    return { bearing, m, here, atDoor, lift, best, steps, indoorsElsewhere, path };
  }, [target, tp, goal, route, stop, links, metres, c]);

  const nearby = c.projects.filter((p) => p.buildingId === stop.walk.buildingId && p.floor === stop.floor);

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-black text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Street view"
      data-testid="street-view"
    >
      <div className="relative min-h-0 flex-1 touch-none select-none" ref={wrapRef}>
        {
          <Canvas flat camera={{ fov: 75, near: 0.1, far: 200, position: [0, 0, 0] }} dpr={[1, 2]}>
            <Pano player={player} walk={stop.walk} />
            <LookRig view={view} />
            {!moving &&
              !fade &&
              links.map((l) => (
                <Chevron
                  key={`${l.kind}-${l.to.id}`}
                  link={l}
                  row={rows.get(l) ?? 0}
                  highlight={guide?.best === l}
                  disabled={moving}
                  onGo={() => go(l)}
                />
              ))}
            {!moving && !fade && entrances.map((e) => <EntranceSign key={e.label} {...e} />)}
            {guide && !fade && (
              <TargetPin
                bearing={guide.bearing}
                label={`${target!.n}. ${target!.title}${guide.here ? "" : ` · ${guide.steps[0] ?? `${guide.m} m`}`}`}
              />
            )}
          </Canvas>
        }
        <div
          className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-150 ${fade ? "opacity-100" : "opacity-0"}`}
        />
        {failed && (
          <p className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-sm">
            This footage couldn&apos;t load. Check your connection and try again.
            <br />
            <span className="text-[12px] text-white/70">
              If it keeps happening, the video {stop.walk.file} may not be uploaded yet.
            </span>
          </p>
        )}

        {/* Top: where you are, close. */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start gap-2">
          <p
            className="pointer-events-auto flex min-h-10 min-w-0 items-center gap-2 border-2 border-white bg-black px-3 text-[13px]"
            data-testid="sv-here"
          >
            <span className="inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
            <span className="truncate">
              <strong>You are here:</strong>{" "}
              {stop.walk.buildingId === OUTDOORS && !stop.walk.id.startsWith("court-")
                ? stop.walk.label
                : placeName(stop.walk.buildingId, c.buildings)}
              {stop.walk.buildingId === OUTDOORS ? "" : `, ${floorLong(stop.floor).toLowerCase()}`}
            </span>
          </p>
          <button
            className="pointer-events-auto ml-auto grid size-11 flex-none place-items-center border-2 border-white bg-black text-2xl"
            onClick={onClose}
            aria-label="Back to the map"
          >
            ×
          </button>
        </div>

        {/* Right: floors in this building. */}
        {floors.length > 1 && (
          <div
            role="group"
            aria-label="Floor"
            className="absolute top-16 right-3 flex flex-col overflow-hidden border-2 border-white bg-black font-display text-lg"
          >
            {[...floors].reverse().map((f) => (
              <button
                key={f}
                aria-pressed={f === stop.floor}
                aria-label={floorLong(f)}
                disabled={moving}
                onClick={() => {
                  const s = nearestStop(stops, stop, stop.walk.buildingId, f);
                  if (s && s.id !== stop.id) jump(s);
                }}
                className={`size-11 ${f === stop.floor ? "bg-[#fbed21] text-black" : "text-white"}`}
              >
                {floorShort(f)}
              </button>
            ))}
          </div>
        )}

        {/* Mini map. */}
        <div className="absolute bottom-3 left-3 size-[132px] overflow-hidden border-2 border-white sm:size-[170px]">
          <MiniMap
            catalog={c}
            walks={walks}
            stop={stop}
            here={{ x: hud.x, z: hud.z }}
            yaw={hud.yaw}
            target={tp && guide ? { x: tp.x, z: tp.z } : null}
            path={guide?.path}
          />
        </div>

        {/* Guide: the arrow points along the route (a few steps ahead), with the next steps in words. */}
        {guide && (
          <div
            className="absolute right-3 bottom-3 flex max-w-[calc(100%-160px)] flex-col items-end gap-1 sm:right-1/2 sm:translate-x-1/2 sm:items-center"
            data-testid="sv-guide"
          >
            {!guide.lift && (
              <svg
                viewBox="-20 -20 40 40"
                className="pointer-events-none size-14 drop-shadow-[0_2px_0_#000]"
                style={{ transform: `rotate(${((guide.bearing - hud.yaw) * 180) / Math.PI}deg)` }}
                aria-hidden
              >
                <path d="M0,-17 L13,9 L0,3 L-13,9 Z" fill={YELLOW} stroke="#000" strokeWidth={2.5} />
              </svg>
            )}
            <span className="pointer-events-none bg-black/85 px-2 py-0.5 text-right text-[12px] leading-tight sm:text-center">
              <strong className="font-condensed tracking-[0.04em] uppercase">
                {target!.n}. {target!.title}
              </strong>
              <br />
              {guide.here ? (
                guide.indoorsElsewhere ? (
                  `${c.buildingName(target!.buildingId)} is here. Go in: it's on the ${floorLong(target!.floor).toLowerCase()}${target!.room ? `, room ${target!.room}` : ""}`
                ) : guide.atDoor ? (
                  `The door is this way${target!.room ? `: room ${target!.room}` : ""}`
                ) : (
                  "It's here: look around"
                )
              ) : (
                <span data-testid="sv-steps">
                  <span className="font-semibold text-[#fbed21]">{guide.steps[0] ?? "Follow the arrows"}</span>
                  {guide.steps[1] && <>, then {guide.steps[1][0].toLowerCase() + guide.steps[1].slice(1)}</>}
                  {guide.m > 0 && <> · {guide.m} m to walk</>}
                </span>
              )}
            </span>
            {guide.lift && (
              <button
                onClick={() => jump(guide.lift!.to)}
                disabled={moving || fade}
                className="min-h-11 border-2 border-black bg-[#fbed21] px-3 font-condensed text-[15px] font-semibold tracking-[0.04em] text-black uppercase disabled:opacity-40"
              >
                Take the lift to {floorLong(guide.lift.toFloor).toLowerCase()}
              </button>
            )}
          </div>
        )}
      </div>

      {pinning && (
        <div
          className="flex flex-none flex-wrap items-center gap-x-3 gap-y-2 border-t-2 border-white bg-[#fbed21] p-2.5 text-black"
          data-testid="sv-pin"
        >
          <p className="min-w-0 flex-1 text-[13px] leading-snug">
            <strong>
              Pinning {pinning.project.n}. {pinning.project.title}
              {pinning.project.room ? `, room ${pinning.project.room}` : ""}
            </strong>
            <br />
            {pinning.status ??
              (!showsBuilding(stop.walk, pinning.project.buildingId) || stop.floor !== pinning.project.floor
                ? `Go to ${c.buildingName(pinning.project.buildingId)}, ${floorLong(pinning.project.floor).toLowerCase()}, with the arrows or the floor buttons.`
                : "Step to the stop nearest the door, drag to face the door, then pin.")}
          </p>
          <button
            onClick={() =>
              pinning.onPin({
                walk: stop.walk.id,
                t: stop.t,
                x: Math.round(stop.x * 100) / 100,
                z: Math.round(stop.z * 100) / 100,
                heading: Math.round(view.current.yaw * 1000) / 1000,
                building: pinning.project.buildingId,
                floor: stop.floor,
              })
            }
            disabled={moving || fade || pinning.busy}
            className="min-h-11 border-2 border-black bg-black px-4 font-condensed text-[15px] font-semibold tracking-[0.04em] text-[#fbed21] uppercase disabled:opacity-40"
          >
            {pinning.busy ? "Saving…" : "Pin room here"}
          </button>
        </div>
      )}
      {/* Bottom bar: the same moves as the chevrons, plus picking a project to find. */}
      <div className="flex flex-none flex-wrap items-center gap-2 border-t-2 border-white bg-black p-2.5">
        {links
          .filter((l) => l.kind === "back" || l.kind === "forward")
          .sort((a) => (a.kind === "back" ? -1 : 1))
          .map((l) => (
            <button
              key={l.to.id}
              onClick={() => go(l)}
              disabled={moving || fade}
              className="min-h-11 border-2 border-white px-3 font-condensed text-[15px] font-semibold tracking-[0.04em] uppercase disabled:opacity-40"
            >
              {l.kind === "back" ? "← Back" : "Forward →"}
            </button>
          ))}
        {!pinning && (
          <select
            aria-label="Find a project"
            className="min-h-11 min-w-0 flex-1 border-2 border-white bg-black px-2 font-condensed text-[15px] font-semibold tracking-[0.04em] uppercase"
            value={target?.id ?? ""}
            onChange={(e) => onTarget(e.target.value || null)}
          >
            <option value="">Find a project</option>
            {nearby.length > 0 && (
              <optgroup label={`On this floor (${nearby.length})`}>
                {nearby.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.n}. {p.title}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="All projects">
              {c.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.n}. {p.title} ({c.buildingName(p.buildingId)})
                </option>
              ))}
            </optgroup>
          </select>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {moving ? "Walking" : `Stop ${stop.index + 1} of ${stop.walk.stops.length}, ${stop.walk.label}`}
      </p>
    </div>
  );
}
