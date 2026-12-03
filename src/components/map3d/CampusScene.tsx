"use client";
/**
 * Low-poly 3D model of the campus, built from the same plan coordinates as the routing model:
 * buildings around the courtyard, gates, the visitor's route, numbered stops and a you-are-here ring.
 *
 * The look follows the courtyard walk footage: rounded, terracotta-tiled ground floors tucked under
 * cream upper floors that overhang them like a canopy, ribbon windows and balcony slabs with dark
 * railings on every storey, stone paving, green lawns, lamp posts and round-canopy trees, on the
 * brand's black map plate.
 *
 * Floors: pick one and every block is cut away just above it, like a doll's house, so you see that
 * floor's plate with its street-view walks (dotted lines; tap a dot to stand there) and its
 * projects. With no floor picked the blocks are drawn whole.
 */
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projectPosition } from "@/lib/domain/campus";
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import { GROUND_HEIGHT, LAMPS, LAWNS, STOREY_HEIGHT, UPPER_STOREYS, plantTrees } from "./scenery";
import { positionAt, type Stop, type Walk } from "@/lib/streetview/walks";
import type { Building, Point } from "@/lib/domain/types";
import type { ClientCatalog } from "@/lib/visitor/catalog-context";
import type { Here } from "@/lib/visitor/hooks";
import type { RouteStopPoint } from "@/lib/visitor/route-geometry";

export interface Focus {
  x: number;
  z: number;
  distance: number;
  /** Changes on every request so the same target can be re-focused. */
  key: number;
  /** Stand at eye level, `distance` east of the target, looking west down the courtyard. */
  eyeLevel?: boolean;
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
  terra: string;
  floor: string;
  upper: string;
  upperEdge: string;
  window: string;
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
}

/**
 * The 3D map in the v1.11 guide's look: a pale sage plate in light mode and a deep green one in dark
 * mode, cream buildings on terracotta ground floors, pink for selection and "You are here", the route
 * in yellow.
 */
function readPalette(): Palette {
  const dark = typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;
  return {
    bg: dark ? "#202b25" : "#edf0e8",
    ground: dark ? "#2a352f" : "#dfe3d8",
    // Grey-brown flagstone paving and bright lawns, as in the courtyard footage.
    court: dark ? "#5d564e" : "#cfc8bb",
    paving: dark ? "#6b645b" : "#d6cfc2",
    lawn: dark ? "#4f8a3c" : "#9cc28a",
    // Orange terracotta tiles on the ground floors, cream render above.
    terra: "#d0673f",
    floor: "#d9d4cc",
    upper: "#efe6d2",
    upperEdge: "#3a3a3a",
    window: "#39424c",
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

let tiles: THREE.CanvasTexture | null = null;
/** The ground floors' square terracotta tiles with pale grout, as a repeating texture. */
function tileTexture(): THREE.CanvasTexture {
  if (tiles) return tiles;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3d9c8";
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#ffffff";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
  tiles = new THREE.CanvasTexture(c);
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
  tiles.colorSpace = THREE.SRGBColorSpace;
  return tiles;
}

/** How far the ground floor is tucked in under the floors above, and how round the corners are. */
const TUCK = 1.1;
const corner = (b: Building) => Math.min(b.w, b.d) * 0.16;

const prisms = new Map<string, THREE.BufferGeometry>();
/**
 * A block with rounded corners in plan and straight sides, `h` tall, standing on y = 0. Side UVs
 * run in plan units around the outline and up the height, so a texture tiles at a real size.
 */
function prism(w: number, d: number, h: number, r: number): THREE.BufferGeometry {
  const key = [w, d, h, r].map((v) => v.toFixed(2)).join(",");
  const hit = prisms.get(key);
  if (hit) return hit;
  const rr = Math.max(0.01, Math.min(r, w / 2 - 0.01, d / 2 - 0.01));
  const x = w / 2;
  const z = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + rr, -z);
  shape.lineTo(x - rr, -z);
  shape.quadraticCurveTo(x, -z, x, -z + rr);
  shape.lineTo(x, z - rr);
  shape.quadraticCurveTo(x, z, x - rr, z);
  shape.lineTo(-x + rr, z);
  shape.quadraticCurveTo(-x, z, -x, z - rr);
  shape.lineTo(-x, -z + rr);
  shape.quadraticCurveTo(-x, -z, -x + rr, -z);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 6 });
  // Extruded along +z: stand it up so the height runs along +y.
  g.rotateX(-Math.PI / 2);
  prisms.set(key, g);
  return g;
}

/**
 * One storey of a block. The ground floor is rounded and tiled in terracotta, set back under the
 * floors above. Upper storeys are cream, with a ribbon of windows and a balcony slab with a railing.
 */
function Storey({ b, k, pal }: { b: Building; k: number; pal: Palette }) {
  const h = k === 0 ? GROUND_HEIGHT : STOREY_HEIGHT;
  const y0 = k === 0 ? 0 : GROUND_HEIGHT + (k - 1) * STOREY_HEIGHT;
  const r = corner(b);
  const map = useMemo(() => {
    if (k !== 0) return null;
    const t = tileTexture().clone();
    // Four tiles to a texture repeat, each tile about 0.45 units square.
    t.repeat.set(1 / 1.8, 1 / 1.8);
    t.needsUpdate = true;
    return t;
  }, [k]);
  if (k === 0)
    return (
      <mesh geometry={prism(b.w - 2 * TUCK, b.d - 2 * TUCK, h, r - TUCK / 2)} raycast={() => null}>
        <meshStandardMaterial color={pal.terra} map={map} roughness={0.8} />
      </mesh>
    );
  return (
    <group position={[0, y0, 0]}>
      <mesh geometry={prism(b.w + 0.8, b.d + 0.8, 0.24, r + 0.4)} raycast={() => null}>
        <meshStandardMaterial color={pal.upper} roughness={0.9} />
      </mesh>
      {/* Railing along the balcony edge. */}
      <mesh position={[0, 0.24, 0]} geometry={prism(b.w + 0.7, b.d + 0.7, 0.8, r + 0.35)} raycast={() => null}>
        <meshStandardMaterial color={pal.lamp} transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.24, 0]} geometry={prism(b.w, b.d, h - 0.24, r)} raycast={() => null}>
        <meshStandardMaterial color={pal.upper} roughness={0.85} />
      </mesh>
      <mesh
        position={[0, h * 0.38, 0]}
        geometry={prism(b.w + 0.06, b.d + 0.06, h * 0.34, r + 0.03)}
        raycast={() => null}
      >
        <meshStandardMaterial color={pal.window} roughness={0.35} />
      </mesh>
    </group>
  );
}

function BuildingBlock({
  b,
  pal,
  selected,
  floor,
  onSelect,
}: {
  b: Building;
  pal: Palette;
  selected: boolean;
  /** Cut the block away above this floor; null draws it whole. */
  floor: number | null;
  onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const storeys = 1 + b.upperFloors;
  const full = GROUND_HEIGHT + b.upperFloors * STOREY_HEIGHT;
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
      {Array.from({ length: cut }, (_, k) => (
        <Storey key={k} b={b} k={k} pal={pal} />
      ))}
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
      {/* Tap target over the whole footprint. */}
      <mesh
        position={[0, (plate ?? full) + 0.05, 0]}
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
        <lineSegments geometry={roofEdge} position={[0, full + 0.02, 0]} raycast={() => null}>
          <lineBasicMaterial color={pal.blue} />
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

/** Street-view walks on the picked floor: a dotted line per walk, and a dot at each stop to stand on. */
function WalkPaths({
  walks,
  stops,
  floor,
  onSelectStop,
}: {
  walks: Walk[];
  stops: Stop[];
  floor: number;
  onSelectStop: (s: Stop) => void;
}) {
  const y = floorY(floor) + 0.12;
  const onFloor = walks.filter((w) => w.floor === floor && w.floorTo === undefined);
  return (
    <group>
      {onFloor.map((w) => (
        <Line
          key={w.id}
          points={Array.from({ length: 40 }, (_, i) => {
            const p = positionAt(w, (i / 39) * (w.r.length / w.fps));
            return [p.x, y, p.z] as [number, number, number];
          })}
          color="#3bc0ce"
          lineWidth={2}
          dashed
          dashSize={0.6}
          gapSize={0.4}
        />
      ))}
      {stops
        .filter((s) => s.floor === floor && s.walk.floorTo === undefined && s.index % 2 === 0)
        .map((s) => (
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

function Scenery({ pal, trees }: { pal: Palette; trees: { x: number; z: number; scale: number }[] }) {
  return (
    <group>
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
    camera.position.set(tx - 14 * k, 92 * k, tz + 40 * k);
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
    const cx = Math.max(-48, Math.min(48, t.x));
    const cz = Math.max(-34, Math.min(34, t.z));
    if (cx !== t.x || cz !== t.z || t.y !== 0) {
      camera.position.add(new THREE.Vector3(cx - t.x, 0, cz - t.z));
      t.set(cx, 0, cz);
    }
  });
  return null;
}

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
    const toP = focus.eyeLevel
      ? new THREE.Vector3(focus.x + focus.distance, EYE_CAMERA, focus.z)
      : toT.clone().add(dir.multiplyScalar(focus.distance));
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
    const k = reduce ? 1 : Math.min(1, (performance.now() - a.t0) / 900);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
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
  from: Here;
  collected: string[];
  showAll: boolean;
  /** Cut every block away above this floor (0 = ground). Null draws whole blocks. */
  floor?: number | null;
  /** Street-view walks, drawn as dotted paths on the picked floor. */
  walks?: Walk[];
  walkStops?: Stop[];
  onSelectStop?: (s: Stop) => void;
  /** Tapping the courtyard (or its label) opens street view there. */
  onSelectCourtyard?: () => void;
  focus: Focus | null;
  selectedBuilding: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectProject: (id: string) => void;
}

export default function CampusScene(props: CampusSceneProps) {
  const { catalog: c, stops, legs, from, collected, showAll, focus } = props;
  const floor = props.floor ?? null;
  const roof = GROUND_HEIGHT + UPPER_HEIGHT;
  // Height things sit at: on the picked floor's plate, or on the roofs when blocks are whole.
  const level = floor === null ? roof : floorY(floor);
  const trees = useMemo(() => plantTrees(c.buildings), [c.buildings]);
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
      camera={{ position: [-30, 55, 60], fov: 45, near: 0.5, far: 600 }}
      dpr={[1, 2]}
      style={{ touchAction: "none" }}
      onPointerMissed={() => props.onSelectBuilding("")}
    >
      <color attach="background" args={[pal.bg]} />
      <fog attach="fog" args={[pal.bg, 110, 240]} />
      {/* Bright tropical sun, as in the footage: warm key light from high in the south, soft sky fill. */}
      <hemisphereLight args={["#ffffff", "#8a7a6a", 1.5]} />
      <directionalLight position={[20, 70, 45]} intensity={1.6} color="#fff6e8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -1]}>
        <planeGeometry args={[140, 110]} />
        <meshStandardMaterial color={pal.ground} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[COURTYARD.x, 0.03, COURTYARD.z]}
        scale={[COURTYARD.rx + 2.5, COURTYARD.rz + 2.2, 1]}
        onClick={(e) => {
          if (!props.onSelectCourtyard) return;
          e.stopPropagation();
          props.onSelectCourtyard();
        }}
      >
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color={pal.court} />
      </mesh>
      {props.onSelectCourtyard && (
        <Html position={[COURTYARD.x, 1.2, COURTYARD.z]} center zIndexRange={[15, 5]}>
          <button
            onClick={props.onSelectCourtyard}
            className="flex items-center gap-1.5 rounded-full border-2 border-fixed-ink bg-[#3bc0ce] px-2.5 py-1 font-condensed text-[13px] font-bold tracking-[0.04em] whitespace-nowrap text-fixed-ink uppercase"
            data-testid="courtyard-street-view"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </svg>
            Courtyard street view
          </button>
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
      {legs.map((leg, i) => (
        <Line
          key={i}
          points={leg.map(
            (p) => [p.x, (floor === null ? 0.25 : level + 0.2) + i * 0.01, p.z] as [number, number, number],
          )}
          color={pal.coral}
          lineWidth={i === 0 ? 6 : 3}
          transparent
          opacity={i === 0 ? 1 : 0.45}
        />
      ))}
      {stops.map((s) => (
        // Sits on the roof (or the picked floor) of the stop's building: no stalks crossing the blocks.
        <Html key={s.id} position={[s.x, level + 0.8, s.z]} center zIndexRange={[20, 10]}>
          <button
            className={`grid size-8 place-items-center rounded-full border-2 border-yellow font-display text-sm ${s.index === 1 ? "bg-yellow text-fixed-ink" : "bg-fixed-ink text-yellow"}`}
            onClick={() => (s.kind === "project" ? props.onSelectProject(s.id) : undefined)}
            aria-label={`Stop ${s.index}: ${s.label}`}
          >
            {s.kind === "event" ? "★" : s.index}
          </button>
        </Html>
      ))}
      {floor !== null && props.walks && props.walkStops && props.onSelectStop && (
        <WalkPaths walks={props.walks} stops={props.walkStops} floor={floor} onSelectStop={props.onSelectStop} />
      )}
      <YouAreHere at={from} color={pal.blue} y={floor !== null && from.floor === floor ? level : 0.1} />
      <OrbitControls
        makeDefault
        enableDamping
        minPolarAngle={0.3}
        // No lower than this: from the side, the blocks hide each other and the route behind them.
        maxPolarAngle={0.95}
        minDistance={12}
        maxDistance={170}
        screenSpacePanning={false}
      />
      <KeepOnCampus />
      <FitOnMount at={from} />
      <CameraRig focus={focus} />
    </Canvas>
  );
}
