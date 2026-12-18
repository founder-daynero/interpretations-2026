"use client";
/**
 * Low-poly 3D model of the campus, built from the same plan coordinates as the routing model:
 * buildings around the courtyard, gates, the visitor's route, numbered stops and a you-are-here ring.
 *
 * The look follows the photos on the institute's campus page and the Rta walk footage: square white
 * blocks on brick ground floors, black-framed windows and balconies, open corridors with railings
 * towards the courtyard, roof terraces, a lawn courtyard with stone paths, lamp posts and
 * round-canopy trees, lit by a low sun that casts shadows where the phone can afford it.
 *
 * Floors: pick one and every block is cut away just above it, like a doll's house, so you see that
 * floor's plate with the street-view spots along the route (tap a dot to stand there) and its
 * projects. With no floor picked the blocks are drawn whole.
 */
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projectPosition } from "@/lib/domain/campus";
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import { GROUND_HEIGHT, LAMPS, LAWNS, STOREY_HEIGHT, UPPER_STOREYS, plantTrees } from "./scenery";
import { ROOF_LIFT, blockGeometry, courtSides, type Part } from "./facade";
import { type Stop } from "@/lib/streetview/walks";
import type { Building, Point } from "@/lib/domain/types";
import type { ClientCatalog } from "@/lib/visitor/catalog-context";
import type { Here } from "@/lib/visitor/hooks";
import type { RouteStopPoint } from "@/lib/visitor/route-geometry";
import { inkOn } from "@/lib/theme";
import { type Pointer, pointerIcon } from "@/lib/streetview/pointers";

export interface Focus {
  x: number;
  z: number;
  distance: number;
  /** Changes on every request so the same target can be re-focused. */
  key: number;
  /** Stand at eye level, `distance` east of the target, looking west down the courtyard. */
  eyeLevel?: boolean;
  /** Look down at least this steeply (the camera direction's height, 0 to 1), so no block hides the target. */
  minTilt?: number;
  /** Frame the target this share of the distance above the middle of the view (cards cover the lower half). */
  raise?: number;
  /** Floor of the spot being looked at (a project upstairs): the view is aimed so that spot, not the ground below it, sits at the target. */
  floor?: number;
}

const UPPER_HEIGHT = UPPER_STOREYS * STOREY_HEIGHT;
/** Eye level on the raised walkway the courtyard photo is taken from, looking slightly down. */
const EYE = 1.2;
const EYE_CAMERA = 6.5;

interface Palette {
  bg: string;
  ground: string;
  court: string;
  paving: string;
  lawn: string;
  earth: string;
  terra: string;
  floor: string;
  upper: string;
  tree: string;
  trunk: string;
  lamp: string;
  glow: string;
  dark: boolean;
  ink: string;
  muted: string;
  coral: string;
  blue: string;
  ok: string;
  /** Colours of the blocks' parts (see facade.ts). */
  parts: Record<Part, string>;
  /** Sun shadows, and the size of the shadow map; off on phones that would struggle with them. */
  shadows: false | 1024 | 2048;
}

/**
 * Whether this device gets sun shadows. They need a second render of the whole campus each frame,
 * so they are left off where that would make the map stutter: few CPU cores, little memory, a
 * save-data request or reduced motion. Touch screens get a smaller shadow map.
 */
function shadowQuality(): Palette["shadows"] {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.hardwareConcurrency ?? 8) <= 4) return false;
  if ((nav.deviceMemory ?? 8) <= 3) return false;
  if (nav.connection?.saveData) return false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return matchMedia("(pointer: coarse)").matches ? 1024 : 2048;
}

/**
 * The 3D map's colours: a pale sage plate in light mode and a deep green one in dark mode; the blocks
 * as in the institute's photos (white render, orange brick ground floor, black frames and railings),
 * round a lawn courtyard; pink for selection and "You are here", the route in yellow.
 */
function readPalette(): Palette {
  const dark = typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;
  return {
    parts: {
      render: "#f8f8f5",
      core: "#a9a7a0",
      glass: "#2f3a44",
      frame: "#18191b",
      rail: "#3a3d40",
      roof: "#d7d5cf",
      // The brick is a texture; the colour only tints it.
      brick: "#ffffff",
    },
    shadows: shadowQuality(),
    bg: dark ? "#202b25" : "#edf0e8",
    ground: dark ? "#2a352f" : "#dfe3d8",
    // A lawn courtyard with stone paths and red earth planting circles.
    court: dark ? "#3f6e2e" : "#6f9f45",
    paving: dark ? "#8a8378" : "#d9d1c1",
    lawn: dark ? "#4f8a3c" : "#9cc28a",
    earth: "#a8532f",
    // Orange brick for the ground floor's cut walls and the canteen; white render above.
    terra: "#c25a2e",
    floor: "#d9d4cc",
    upper: "#f8f8f5",
    tree: dark ? "#3f7f3a" : "#8fb27c",
    trunk: "#5a4634",
    lamp: "#1e1e1e",
    glow: "#fbed21",
    dark,
    ink: dark ? "#f4f4ec" : "#111111",
    muted: dark ? "#8c8c8c" : "#8a8a80",
    coral: "#fbed21",
    blue: "#e52e82",
    ok: dark ? "#4ad08a" : "#0f7a45",
  };
}

/** Height of the top of floor `f`'s slab: ground is 0, floor 1 sits on the ground floor, and so on. */
export const floorY = (f: number) => (f === 0 ? 0 : GROUND_HEIGHT + (f - 1) * STOREY_HEIGHT) + 0.3;

let bricks: THREE.CanvasTexture | null = null;
/**
 * Orange brick in running bond, as on the ground floors in the institute's photos. One texture
 * repeat is 1 by 1 plan units: 4 courses of 2 bricks, a little larger than life so it reads at map scale.
 */
function brickTexture(): THREE.CanvasTexture {
  if (bricks) return bricks;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9d8c8";
  g.fillRect(0, 0, 128, 128);
  const shades = ["#c25a2e", "#b8522a", "#cc6634", "#b04c27", "#c9602f"];
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col < 3; col++) {
      const x = col * 64 + (row % 2 ? 32 : 0);
      g.fillStyle = shades[(row * 3 + col + 5) % shades.length];
      g.fillRect(x + 2, row * 32 + 2, 60, 28);
    }
  }
  bricks = new THREE.CanvasTexture(c);
  bricks.wrapS = bricks.wrapT = THREE.RepeatWrapping;
  bricks.colorSpace = THREE.SRGBColorSpace;
  bricks.anisotropy = 4;
  return bricks;
}

/** A block, `storeys` storeys tall: one mesh per material (see facade.ts). */
function Block({ b, pal, storeys, whole }: { b: Building; pal: Palette; storeys: number; whole: boolean }) {
  const court = courtSides(b);
  const seed = b.id.split("").reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const parts = blockGeometry(b.w, b.d, storeys, whole, court, seed);
  return (
    <>
      {(Object.entries(parts) as [Part, THREE.BufferGeometry][]).map(([part, g]) => (
        <mesh key={part} geometry={g} raycast={() => null} castShadow={part !== "rail"} receiveShadow>
          {part === "rail" ? (
            <meshStandardMaterial color={pal.parts.rail} transparent opacity={0.55} depthWrite={false} />
          ) : part === "brick" ? (
            <meshStandardMaterial map={brickTexture()} roughness={0.85} />
          ) : (
            <meshStandardMaterial
              color={pal.parts[part]}
              roughness={part === "glass" ? 0.3 : 0.9}
              metalness={part === "glass" ? 0.2 : 0}
            />
          )}
        </mesh>
      ))}
    </>
  );
}

function BuildingBlock({
  b,
  pal,
  selected,
  floor,
  onSelect,
  glow,
}: {
  b: Building;
  pal: Palette;
  selected: boolean;
  /** Cut the block away above this floor; null draws it whole. */
  floor: number | null;
  onSelect: () => void;
  /** The visitor's exhibition uses this block: a soft halo and roof edge in the show's colour. */
  glow?: string;
}) {
  const [hover, setHover] = useState(false);
  const storeys = 1 + b.upperFloors;
  const full = GROUND_HEIGHT + b.upperFloors * STOREY_HEIGHT;
  // The roof parapet rises above the top storey: the pink roof edge and the tap target sit on it.
  const lift = ROOF_LIFT;
  const cut = floor === null ? storeys : Math.min(floor, storeys - 1);
  const plate = floor === null ? null : floorY(cut);
  const outline = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w, full, b.d)), [b.w, b.d, full]);
  // Each block's roof is edged in pink, so joined blocks (ROOH and RAAH, RAQS and RAS) read as two.
  const roofEdge = useMemo(
    () => new THREE.EdgesGeometry(new THREE.PlaneGeometry(b.w - 0.3, b.d - 0.3).rotateX(-Math.PI / 2)),
    [b.w, b.d],
  );
  const lit = selected || hover;
  const wall = 0.3;
  const low = 1.1;
  const top = plate === null ? full : plate + low;
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.rotation, 0]}>
      {glow && (
        // A soft pool of the show's colour on the ground around the block: noticeable, never loud.
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[b.w + 5, b.d + 5]} />
          <meshBasicMaterial color={glow} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
      {glow && plate === null && (
        // And a light wash of it on the roof, which is what the map mostly shows.
        <mesh position={[0, full + lift + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <planeGeometry args={[b.w - 0.3, b.d - 0.3]} />
          <meshBasicMaterial color={glow} transparent opacity={0.2} depthWrite={false} />
        </mesh>
      )}
      <Block b={b} pal={pal} storeys={cut} whole={plate === null} />
      {plate !== null && (
        <>
          {/* The floor you picked: its plate, and walls cut off at waist height. */}
          <mesh position={[0, plate - 0.15, 0]} raycast={() => null}>
            <boxGeometry args={[b.w, 0.3, b.d]} />
            <meshStandardMaterial color={pal.floor} roughness={0.95} />
          </mesh>
          {(
            [
              [b.w, wall, 0, b.d / 2 - wall / 2],
              [b.w, wall, 0, -b.d / 2 + wall / 2],
              [wall, b.d, b.w / 2 - wall / 2, 0],
              [wall, b.d, -b.w / 2 + wall / 2, 0],
            ] as const
          ).map(([w, d, x, z], i) => (
            <mesh key={i} position={[x, plate + low / 2, z]} raycast={() => null}>
              <boxGeometry args={[w, low, d]} />
              <meshStandardMaterial color={cut === 0 ? pal.terra : pal.upper} roughness={0.85} />
            </mesh>
          ))}
          {/* The floors above, as see-through glass, so the block still reads as a whole building. */}
          <mesh position={[0, (plate + low + full) / 2, 0]} raycast={() => null}>
            <boxGeometry args={[b.w, full - plate - low, b.d]} />
            <meshStandardMaterial color={pal.upper} transparent opacity={0.16} depthWrite={false} />
          </mesh>
          <lineSegments geometry={outline} position={[0, full / 2, 0]} raycast={() => null}>
            <lineBasicMaterial color="#9a9a9a" transparent opacity={0.6} />
          </lineSegments>
        </>
      )}
      {/* The walls tap too: an unseen box the height of the block, so a tap on the side of the model
          (the roof is a thin strip when the camera is low) opens the building like a tap on the roof. */}
      <mesh
        position={[0, ((plate ?? full + lift) + 0.05) / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
      >
        <boxGeometry args={[b.w, (plate ?? full + lift) + 0.05, b.d]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
      {/* Tap target over the whole footprint. */}
      <mesh
        position={[0, (plate ?? full + lift) + 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
      >
        <planeGeometry args={[b.w, b.d]} />
        <meshBasicMaterial color={pal.blue} transparent opacity={lit ? 0.28 : 0} depthWrite={false} />
      </mesh>
      {plate === null && !lit && (
        <lineSegments geometry={roofEdge} position={[0, full + lift + 0.02, 0]} raycast={() => null}>
          <lineBasicMaterial color={glow ?? pal.blue} />
        </lineSegments>
      )}
      {lit && (
        <lineSegments geometry={outline} position={[0, full / 2, 0]} raycast={() => null}>
          <lineBasicMaterial color={pal.blue} />
        </lineSegments>
      )}
      <Html position={[0, top + 2.2, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="border-2 border-[#e52e82] bg-white px-1.5 py-0.5 font-display text-sm whitespace-nowrap text-fixed-ink">
          {b.name}
        </span>
      </Html>
    </group>
  );
}

/**
 * Street-view spots along the route on the picked floor: a dot to tap and stand there. No lines; the
 * route is already drawn, and dots closer than a few metres are merged so they don't stack.
 */
function WalkDots({ stops, floor, onSelectStop }: { stops: Stop[]; floor: number; onSelectStop: (s: Stop) => void }) {
  const y = floorY(floor) + 0.12;
  const shown: Stop[] = [];
  for (const s of stops) {
    if (s.floor !== floor || s.walk.floorTo !== undefined) continue;
    if (shown.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < 3)) continue;
    shown.push(s);
  }
  return (
    <group>
      {shown.map((s) => (
        <mesh
          key={s.id}
          position={[s.x, y + 0.1, s.z]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectStop(s);
          }}
        >
          <cylinderGeometry args={[0.55, 0.55, 0.2, 16]} />
          <meshBasicMaterial color="#3bc0ce" />
        </mesh>
      ))}
    </group>
  );
}

/** Red earth planting circles on the courtyard lawn, as in the institute's photos. */
const EARTH = [
  [-11, -2.2, 1.6],
  [-4, 2.6, 1.3],
  [5, -2.4, 1.5],
  [12, 1.8, 1.2],
] as const;

function Scenery({ pal, trees }: { pal: Palette; trees: { x: number; z: number; scale: number }[] }) {
  return (
    <group>
      {EARTH.map(([x, z, r], i) => (
        <mesh key={i} position={[COURTYARD.x + x, 0.05, COURTYARD.z + z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[r, 28]} />
          <meshStandardMaterial color={pal.earth} />
        </mesh>
      ))}
      {LAWNS.map((l, i) => (
        <mesh key={i} position={[l.x, 0.06, l.z]} rotation={[-Math.PI / 2, 0, l.tilt]} scale={[l.rx, l.rz, 1]}>
          <circleGeometry args={[1, 40]} />
          <meshStandardMaterial color={pal.lawn} />
        </mesh>
      ))}
      {LAMPS.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 1.8, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.07, 0.09, 3.6, 6]} />
            <meshStandardMaterial color={pal.lamp} />
          </mesh>
          <mesh position={[0, 3.7, 0]} raycast={() => null}>
            <sphereGeometry args={[0.28, 10, 8]} />
            <meshBasicMaterial color={pal.glow} />
          </mesh>
        </group>
      ))}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh position={[0, 1, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.16, 0.22, 2, 6]} />
            <meshStandardMaterial color={pal.trunk} />
          </mesh>
          <mesh position={[0, 2 + 1.1 * t.scale, 0]} scale={t.scale} raycast={() => null}>
            <icosahedronGeometry args={[1.3, 1]} />
            <meshStandardMaterial color={pal.tree} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PavedPath({ path, color }: { path: Point[]; color: string }) {
  return (
    <>
      {path.slice(1).map((b, j) => {
        const a = path[j];
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        return (
          <mesh
            key={j}
            position={[(a.x + b.x) / 2, 0.04, (a.z + b.z) / 2]}
            rotation={[0, -Math.atan2(b.z - a.z, b.x - a.x), 0]}
          >
            <boxGeometry args={[len + 2.2, 0.06, 2.2]} />
            <meshStandardMaterial color={color} />
          </mesh>
        );
      })}
    </>
  );
}

/**
 * Draws the sun's shadow map once, and again only when the blocks change (a floor is picked), not
 * every frame: the sun and the blocks stand still, so the shadows do too. That keeps the cost of
 * shadows to one extra render instead of doubling every frame.
 */
function ShadowsOnce({ deps }: { deps: unknown[] }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    // Wait a frame so newly mounted blocks are in the scene before the map is drawn.
    const id = requestAnimationFrame(() => {
      get().gl.shadowMap.needsUpdate = true;
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get, ...deps]);
  return null;
}

/** Starts looking at "you are here" from the south-west, pulled back on narrow (portrait) screens. */
function FitOnMount({ at }: { at: Point }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  useEffect(() => {
    if (!controls) return;
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect < 1.2 ? 1.25 / aspect : 1;
    // Halfway between you and the courtyard, so you and the blocks around you are both in view.
    const tx = at.x * 0.5;
    const tz = at.z * 0.5;
    controls.target.set(tx, 0, tz);
    // Looking down from high up: the courtyard and the paths between the blocks stay in view.
    const start = new THREE.Vector3(-14, 92, 40).normalize().multiplyScalar(clampZoom(101 * k));
    camera.position.set(tx + start.x, start.y, tz + start.z);
    controls.update();
    // Only on first mount; later framing is up to the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);
  return null;
}

/** Stops the map being dragged off the campus: the point you orbit stays over the site. */
function KeepOnCampus() {
  useFrame(({ controls: raw, camera }) => {
    const controls = raw as unknown as { target: THREE.Vector3 } | null;
    if (!controls) return;
    const t = controls.target;
    const cx = Math.max(-40, Math.min(40, t.x));
    const cz = Math.max(-28, Math.min(30, t.z));
    if (cx !== t.x || cz !== t.z || t.y !== 0) {
      camera.position.add(new THREE.Vector3(cx - t.x, 0, cz - t.z));
      t.set(cx, 0, cz);
    }
  });
  return null;
}

const MIN_ZOOM = 30;
const MAX_ZOOM = 130;
const clampZoom = (d: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, d));

function CameraRig({ focus }: { focus: Focus | null }) {
  // OrbitControls registers itself as the default controls (makeDefault).
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const camera = useThree((s) => s.camera);
  const anim = useRef<{
    t0: number;
    fromT: THREE.Vector3;
    toT: THREE.Vector3;
    fromP: THREE.Vector3;
    toP: THREE.Vector3;
  } | null>(null);
  useEffect(() => {
    if (!focus || !controls) return;
    const toT = new THREE.Vector3(focus.x, focus.eyeLevel ? EYE : 0, focus.z);
    const dir = camera.position.clone().sub(controls.target).normalize();
    // Coming down from eye level, swing back to the default bird's-eye angle.
    if (dir.y < 0.5) dir.set(-14, 92, 40).normalize();
    if (focus.minTilt && dir.y < focus.minTilt) {
      const flat = Math.hypot(dir.x, dir.z) || 1;
      const k = Math.sqrt(1 - focus.minTilt ** 2) / flat;
      dir.set(dir.x * k, focus.minTilt, dir.z * k);
    }
    if (focus.raise && !focus.eyeLevel) {
      // Aim a little nearer the camera than the target, so the target sits higher on screen.
      const flat = new THREE.Vector3(dir.x, 0, dir.z).normalize();
      toT.add(flat.multiplyScalar(clampZoom(focus.distance) * focus.raise));
    }
    if (focus.floor && !focus.eyeLevel) {
      const lift = floorY(focus.floor) + 0.3;
      // A point upstairs the ground shows higher on screen than the ground under it: aim past it,
      // along the view, so the point itself lands where the ground target would have.
      const flat = new THREE.Vector3(dir.x, 0, dir.z);
      const hz = flat.length();
      if (hz > 0.01) toT.add(flat.normalize().multiplyScalar(-(lift * hz) / Math.max(0.3, dir.y)));
    }
    const toP = focus.eyeLevel
      ? new THREE.Vector3(focus.x + focus.distance, EYE_CAMERA, focus.z)
      : toT.clone().add(dir.multiplyScalar(clampZoom(focus.distance)));
    anim.current = {
      t0: performance.now(),
      fromT: controls.target.clone(),
      toT,
      fromP: camera.position.clone(),
      toP,
    };
  }, [focus, controls, camera]);
  useFrame(() => {
    const a = anim.current;
    if (!a || !controls) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const k = reduce ? 1 : Math.min(1, (performance.now() - a.t0) / 1100);
    // Ease in and out (cubic): a soft start and a long, gentle settle.
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    controls.target.lerpVectors(a.fromT, a.toT, e);
    camera.position.lerpVectors(a.fromP, a.toP, e);
    controls.update();
    if (k >= 1) anim.current = null;
  });
  return null;
}

/** The "You are here" marker: a rippling ring on the ground, a pin, and a label that always faces the camera. */
function YouAreHere({ at, color, y: base }: { at: Here; color: string; y: number }) {
  const ripple = useRef<THREE.Mesh>(null);
  const still = useMemo(
    () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  useFrame(({ clock }) => {
    const m = ripple.current;
    if (!m || still) return;
    const k = (clock.elapsedTime % 1.8) / 1.8;
    m.scale.setScalar(1 + k * 1.6);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
  });
  const y = GROUND_HEIGHT + 2.4;
  return (
    <group position={[at.x, base, at.z]}>
      <mesh ref={ripple} rotation={[-Math.PI / 2, 0, 0]} renderOrder={11}>
        <ringGeometry args={[1.4, 2.1, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} depthTest={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={11}>
        <circleGeometry args={[1.1, 32]} />
        <meshBasicMaterial color={color} depthTest={false} />
      </mesh>
      <Line
        points={[
          [0, 0.1, 0],
          [0, y, 0],
        ]}
        color={color}
        lineWidth={2.5}
        depthTest={false}
        renderOrder={11}
      />
      <Html position={[0, y + 0.9, 0]} center zIndexRange={[30, 20]} style={{ pointerEvents: "none" }}>
        <span
          className="block bg-[#e52e82] px-2.5 py-1 font-condensed text-xs font-bold tracking-[0.05em] whitespace-nowrap text-white uppercase"
          data-testid="you-are-here"
        >
          You are here
        </span>
      </Html>
    </group>
  );
}

export interface CampusSceneProps {
  catalog: ClientCatalog;
  stops: RouteStopPoint[];
  legs: Point[][];
  /** One colour per leg: the cluster colour of the stop it leads to. */
  legColours?: string[];
  /** Signs for the step being read: floor changes, doors, sharp turns. */
  pointers?: Pointer[];
  from: Here;
  collected: string[];
  showAll: boolean;
  /** Cut every block away above this floor (0 = ground). Null draws whole blocks. */
  floor?: number | null;
  /** Street-view spots to draw as dots on the picked floor (the ones along the route). */
  walkStops?: Stop[];
  onSelectStop?: (s: Stop) => void;
  /** Tapping the courtyard (or its label) opens street view there. */
  onSelectCourtyard?: () => void;
  /** A small animated arrow over the courtyard, nudging a first-time visitor to tap it. Nothing in the scene moves. */
  courtyardHint?: boolean;
  /** Stop drawing while something covers the map (street view): a phone can't run two 3D scenes at once. */
  paused?: boolean;
  focus: Focus | null;
  selectedBuilding: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectProject: (id: string) => void;
  /** The stretch of the route for the step being read: drawn bold and moving, the rest of the route faded. */
  activeLeg?: Point[];
  /** The exact spot a project was opened at ("Show on map"): a sign stands over it. */
  destination?: { x: number; z: number; floor: number; label: string };
  /** The visitor's exhibition: its buildings get a soft halo in its colour. */
  strand?: { buildings: string[]; color: string };
}

/**
 * The step being read: it draws itself in from where the step starts, then a run of light dashes keeps
 * flowing along it in the walking direction. Reduced motion gets the line, still.
 */
function ActiveLeg({ points, y, color }: { points: Point[]; y: number; color: string }) {
  type Line2Like = { geometry: { instanceCount: number }; material: { dashOffset: number } };
  const solid = useRef<Line2Like | null>(null);
  const dash = useRef<Line2Like | null>(null);
  const rim = useRef<Line2Like | null>(null);
  const t0 = useRef(0);
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    t0.current = performance.now();
  }, [points]);
  useFrame(() => {
    const k = reduce ? 1 : Math.min(1, (performance.now() - t0.current) / 700);
    const n = Math.max(1, Math.ceil((1 - (1 - k) ** 3) * (points.length - 1)));
    // Line2 draws one instance per segment: showing the first n draws the line in.
    if (solid.current) solid.current.geometry.instanceCount = n;
    if (rim.current) rim.current.geometry.instanceCount = n;
    if (dash.current) {
      dash.current.geometry.instanceCount = k < 1 ? 0 : points.length - 1;
      if (!reduce) dash.current.material.dashOffset -= 0.06;
    }
  });
  if (points.length < 2) return null;
  const pts = points.map((p) => [p.x, y, p.z] as [number, number, number]);
  return (
    <>
      {/* Drawn over the trees and lamp posts: this is the stretch to read. */}
      <Line
        ref={rim as never}
        points={pts}
        color={inkOn(color) === "#ffffff" ? "#ffffff" : "#0f1238"}
        lineWidth={11}
        depthTest={false}
        renderOrder={9}
      />
      <Line ref={solid as never} points={pts} color={color} lineWidth={8} depthTest={false} renderOrder={10} />
      {!reduce && (
        <Line
          ref={dash as never}
          points={pts.map(([x, , z]) => [x, y + 0.02, z] as [number, number, number])}
          color={inkOn(color)}
          lineWidth={3}
          dashed
          dashSize={0.6}
          gapSize={2.2}
          transparent
          opacity={0.9}
          depthTest={false}
          renderOrder={11}
        />
      )}
    </>
  );
}

export default function CampusScene(props: CampusSceneProps) {
  const { catalog: c, stops, legs, from, collected, showAll, focus } = props;
  const floor = props.floor ?? null;
  const roof = GROUND_HEIGHT + UPPER_HEIGHT;
  // Height things sit at: on the picked floor's plate, or on the roofs when blocks are whole.
  const level = floor === null ? roof : floorY(floor);
  const trees = useMemo(() => {
    const t = plantTrees(c.buildings);
    // Trees in the courtyard lawn, as in the institute's photos, kept off the middle where the paths cross.
    const inner = [-0.75, -0.45, 0.45, 0.75].flatMap((u) =>
      [-0.55, 0.55].map((v) => ({ x: COURTYARD.x + u * COURTYARD.rx, z: COURTYARD.z + v * COURTYARD.rz, scale: 1.5 })),
    );
    return [...t, ...inner];
  }, [c.buildings]);
  const [pal, setPal] = useState<Palette | null>(null);
  useEffect(() => {
    const update = () => setPal(readPalette());
    update();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const pinned = new Set(stops.map((s) => s.id));
  if (!pal) return null;

  return (
    <Canvas
      // Shadows are drawn on demand (see ShadowsOnce), not every frame, and unfiltered: at map scale
      // soft filtering looks the same and halved the frame rate in testing.
      shadows={pal.shadows !== false && { autoUpdate: false, type: THREE.BasicShadowMap }}
      // No filmic tone mapping: it turns the white render grey and the brick brown.
      flat
      camera={{ position: [-30, 55, 60], fov: 45, near: 0.5, far: 600 }}
      dpr={[1, 2]}
      frameloop={props.paused ? "never" : "always"}
      style={{ touchAction: "none" }}
      onPointerMissed={() => props.onSelectBuilding("")}
    >
      <color attach="background" args={[pal.bg]} />
      <fog attach="fog" args={[pal.bg, 110, 240]} />
      {/* Bright tropical sun, as in the footage: warm key light from high in the south, soft sky fill. */}
      <hemisphereLight args={["#ffffff", "#d8c8a8", 1.5]} />
      <directionalLight
        // A low afternoon sun, so the facades facing you are lit, not just the roofs.
        position={[30, 50, 70]}
        intensity={2.2}
        color="#fff6e8"
        castShadow={pal.shadows !== false}
        shadow-mapSize={[pal.shadows || 1024, pal.shadows || 1024]}
        shadow-bias={-0.001}
        shadow-normalBias={0.06}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-camera-near={10}
        shadow-camera-far={200}
      />
      {pal.shadows !== false && <ShadowsOnce deps={[floor, c.buildings]} />}
      {/* The ground runs far past the fog, so it melts into the background instead of ending in a hard
          edge of a different shade. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -1]} receiveShadow>
        <circleGeometry args={[900, 64]} />
        <meshStandardMaterial color={pal.ground} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[COURTYARD.x, 0.03, COURTYARD.z]}
        scale={[COURTYARD.rx + 2.5, COURTYARD.rz + 2.2, 1]}
        receiveShadow
        onClick={(e) => {
          if (!props.onSelectCourtyard) return;
          e.stopPropagation();
          props.onSelectCourtyard();
        }}
      >
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color={pal.court} />
      </mesh>
      {props.courtyardHint && (
        <Html position={[COURTYARD.x, 0.25, COURTYARD.z]} zIndexRange={[25, 15]} style={{ pointerEvents: "none" }}>
          {/* Dressed like the route's "Into RTA" signs: it stands above the lawn on a stalk, and its arrow bobs
              down towards the courtyard. */}
          <div
            data-testid="map-nudge"
            role="status"
            className="flex -translate-x-1/2 -translate-y-full flex-col items-center"
          >
            <span className="rounded-full border-2 border-white bg-[#0f1238] px-3 py-1 font-display text-[13px] whitespace-nowrap text-white shadow-[0_2px_8px_#0005]">
              <span
                aria-hidden
                className="nudge-bob mr-1 inline-block text-[20px] leading-none font-bold text-[#fbed21]"
              >
                ↓
              </span>
              Click to start your journey!
            </span>
            <span className="h-3 w-0.5 bg-[#0f1238]" />
            <span className="size-2.5 translate-y-1/2 rounded-full border-2 border-[#0f1238] bg-[#fbed21]" />
          </div>
        </Html>
      )}
      <Scenery pal={pal} trees={trees} />
      {LANDMARKS.map((l) => (
        <group key={l.id}>
          <mesh position={[l.x, l.height / 2, l.z]} rotation={[0, l.rotation, 0]}>
            <boxGeometry args={[l.w, l.height, l.d]} />
            <meshStandardMaterial color={pal.terra} />
          </mesh>
        </group>
      ))}
      {c.buildings.map((b) => (
        <BuildingBlock
          key={b.id}
          b={b}
          pal={pal}
          selected={props.selectedBuilding === b.id}
          floor={floor}
          onSelect={() => props.onSelectBuilding(b.id)}
          glow={props.strand?.buildings.includes(b.id) ? props.strand.color : undefined}
        />
      ))}
      {c.gates
        .filter((g) => g.active)
        .map((g) => (
          <group key={g.id}>
            <PavedPath path={g.path} color={pal.paving} />
            <Line
              points={g.path.map((p) => [p.x, 0.1, p.z] as [number, number, number])}
              color={pal.muted}
              lineWidth={2}
              dashed={!g.confirmed}
              dashSize={1}
              gapSize={1}
            />
          </group>
        ))}
      {showAll &&
        c.projects
          .filter((p) => !pinned.has(p.id) && (floor === null || p.floor === floor))
          .map((p) => {
            const q = projectPosition(p, c);
            return (
              <mesh
                key={p.id}
                position={[q.x, level + 0.6, q.z]}
                onClick={(e) => {
                  e.stopPropagation();
                  props.onSelectProject(p.id);
                }}
              >
                <sphereGeometry args={[0.6, 12, 12]} />
                <meshStandardMaterial color={collected.includes(p.id) ? pal.ok : pal.muted} />
              </mesh>
            );
          })}
      {legs.map((leg, i) => {
        const tone = props.legColours?.[i] ?? pal.coral;
        const y = (floor === null ? 0.25 : level + 0.2) + i * 0.01;
        const pts = leg.map((p) => [p.x, y, p.z] as [number, number, number]);
        const width = i === 0 ? (props.activeLeg ? 4 : 6) : 3;
        // With a step picked, the rest of the route steps back so that step reads first.
        const opacity = props.activeLeg ? (i === 0 ? 0.3 : 0.18) : i === 0 ? 1 : 0.45;
        return (
          <group key={i}>
            {/* A dark edge under pale lines, a light one under dark lines: white and the tints still read. */}
            <Line
              points={pts}
              color={inkOn(tone) === "#ffffff" ? "#ffffff" : "#0f1238"}
              lineWidth={width + 2.5}
              transparent
              opacity={opacity * 0.7}
            />
            <Line
              points={pts.map(([x, py, z]) => [x, py + 0.005, z] as [number, number, number])}
              color={tone}
              lineWidth={width}
              transparent
              opacity={opacity}
            />
          </group>
        );
      })}
      {props.activeLeg && (
        <ActiveLeg
          points={props.activeLeg}
          y={(floor === null ? 0.25 : level + 0.2) + 0.08}
          color={props.legColours?.[0] ?? pal.coral}
        />
      )}
      {stops.map((s) => (
        // Sits on the roof (or the picked floor) of the stop's building: no stalks crossing the blocks.
        <Html key={s.id} position={[s.x, level + 0.8, s.z]} center zIndexRange={[20, 10]}>
          {/* Filled with the stop's cluster colour, as on its project tile; the next stop is the larger one. */}
          <button
            className={`grid place-items-center rounded-full border-2 border-fixed-ink font-display shadow-[0_0_0_2px_#fff,0_2px_6px_#0006] ${s.index === 1 ? "size-10 text-base" : "size-8 text-sm"}`}
            style={{ background: s.color, color: inkOn(s.color) }}
            onClick={() => (s.kind === "project" ? props.onSelectProject(s.id) : undefined)}
            aria-label={`Stop ${s.index}: ${s.label}`}
          >
            {s.kind === "event" ? "★" : s.index}
          </button>
        </Html>
      ))}
      {floor !== null && props.walkStops && props.onSelectStop && (
        <WalkDots stops={props.walkStops} floor={floor} onSelectStop={props.onSelectStop} />
      )}
      {props.destination && (
        <Html
          position={[props.destination.x, floorY(props.destination.floor) + 0.3, props.destination.z]}
          zIndexRange={[32, 22]}
          style={{ pointerEvents: "none" }}
        >
          <div className="flex -translate-x-1/2 -translate-y-full flex-col items-center" data-testid="map-destination">
            <span className="max-w-[200px] truncate rounded-full border-2 border-white bg-[#0f1238] px-3 py-1 font-display text-[13px] text-white shadow-[0_2px_8px_#0005]">
              <span aria-hidden className="nudge-bob mr-1 inline-block text-[#fbed21]">
                ↓
              </span>
              {props.destination.label}
            </span>
            <span className="h-3 w-0.5 bg-[#0f1238]" />
            <span className="size-3 translate-y-1/2 rounded-full border-2 border-[#0f1238] bg-[#fbed21]" />
          </div>
        </Html>
      )}
      {props.pointers?.map((p, i) => (
        <Html
          key={`${p.x},${p.z},${i}`}
          position={[p.x, (floor === null ? 0.25 : level + 0.2) + 0.1, p.z]}
          zIndexRange={[30, 20]}
          style={{ pointerEvents: "none" }}
        >
          {/* The sign stands above its spot, with a stalk down to a yellow dot on the line. */}
          <div
            className="ptr-3d flex -translate-x-1/2 -translate-y-full flex-col items-center"
            data-testid="map-pointer"
          >
            <span className="rounded-full border-2 border-white bg-[#0f1238] px-3 py-1 font-display text-[13px] whitespace-nowrap text-white shadow-[0_2px_8px_#0005]">
              <span aria-hidden className="mr-1 text-[#fbed21]">
                {pointerIcon(p)}
              </span>
              {p.text}
            </span>
            <span className="h-3 w-0.5 bg-[#0f1238]" />
            <span className="size-2.5 translate-y-1/2 rounded-full border-2 border-[#0f1238] bg-[#fbed21]" />
          </div>
        </Html>
      ))}
      <YouAreHere at={from} color={pal.blue} y={floor !== null && from.floor === floor ? level : 0.1} />
      <OrbitControls
        makeDefault
        enableDamping
        minPolarAngle={0.3}
        // No lower than this: from the side, the blocks hide each other and the route behind them.
        maxPolarAngle={0.95}
        // A narrow zoom band: close enough to read a building, never so close the campus is lost, never
        // so far it shrinks to a speck. Zoom is slowed so one pinch doesn't lurch.
        minDistance={MIN_ZOOM}
        maxDistance={MAX_ZOOM}
        zoomSpeed={0.6}
        rotateSpeed={0.6}
        screenSpacePanning={false}
      />
      <KeepOnCampus />
      <FitOnMount at={from} />
      <CameraRig focus={focus} />
    </Canvas>
  );
}
