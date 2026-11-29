"use client";
/**
 * Low-poly 3D model of the campus, built from the same plan coordinates as the routing model:
 * buildings around the courtyard, gates, the visitor's route, numbered stops and a you-are-here ring.
 * Media zones (confusing areas) show a 360° marker that opens the walk-through.
 *
 * The look follows the courtyard photo: terracotta-tiled ground floors with white upper floors and
 * balcony bands (drawn see-through so ground-floor pins stay visible, and hideable), green lawns,
 * stone paving, black lamp posts and young round-canopy trees.
 */
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projectPosition } from "@/lib/domain/campus";
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import { GROUND_HEIGHT, LAMPS, LAWNS, STOREY_HEIGHT, UPPER_STOREYS, plantTrees } from "./scenery";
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

function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  return {
    bg: v("--bg", "#ffffff"),
    ground: dark ? "#2a2622" : "#d2c6b2",
    court: dark ? "#4a4238" : "#c4ad88",
    paving: dark ? "#4a4238" : "#d6c4a6",
    lawn: dark ? "#2f5a2a" : "#6a9f3f",
    terra: dark ? "#8a4a30" : "#c4673f",
    floor: dark ? "#2c2925" : "#f1e9dc",
    upper: dark ? "#5a5a6e" : "#ffffff",
    upperEdge: dark ? "#8c8ba6" : "#a39d92",
    tree: dark ? "#2e6b2a" : "#4f9a3a",
    trunk: dark ? "#5a4a3c" : "#7a5c44",
    lamp: dark ? "#9a9aa8" : "#2a2a30",
    glow: dark ? "#ffd37a" : "#fff2c8",
    dark,
    ink: v("--ink", "#121218"),
    muted: v("--muted", "#5a5a6c"),
    coral: v("--coral", "#ff5b3a"),
    blue: v("--blue", "#2f2bff"),
    ok: v("--ok", "#138a4b"),
  };
}

function BuildingBlock({
  b,
  pal,
  selected,
  showFloors,
  onSelect,
}: {
  b: Building;
  pal: Palette;
  selected: boolean;
  showFloors: boolean;
  onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const wall = 0.35;
  const walls: [number, number, number, number][] = [
    [b.w, wall, 0, b.d / 2],
    [b.w, wall, 0, -b.d / 2],
    [wall, b.d, b.w / 2, 0],
    [wall, b.d, -b.w / 2, 0],
  ];
  const bands = useMemo(
    () =>
      Array.from({ length: UPPER_STOREYS + 1 }, (_, k) => {
        // Balconies stick out a little on the middle floors.
        const o = k > 0 && k < UPPER_STOREYS ? 0.7 : 0;
        return {
          y: GROUND_HEIGHT + k * STOREY_HEIGHT,
          geo: new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w + o, 0.01, b.d + o)),
        };
      }),
    [b.w, b.d],
  );
  const top = showFloors ? GROUND_HEIGHT + UPPER_HEIGHT : GROUND_HEIGHT;
  const lit = selected || hover;
  return (
    <group position={[b.x, 0, b.z]} rotation={[0, b.rotation, 0]}>
      <mesh
        position={[0, 0.15, 0]}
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
        <boxGeometry args={[b.w, 0.3, b.d]} />
        <meshStandardMaterial color={lit ? pal.blue : pal.floor} roughness={0.9} transparent opacity={lit ? 0.35 : 1} />
      </mesh>
      {walls.map(([w, d, x, z], i) => (
        <mesh key={i} position={[x, GROUND_HEIGHT / 2, z]} raycast={() => null}>
          <boxGeometry args={[w, GROUND_HEIGHT, d]} />
          <meshStandardMaterial color={pal.terra} roughness={0.8} />
        </mesh>
      ))}
      {showFloors && (
        <group>
          <mesh position={[0, GROUND_HEIGHT + UPPER_HEIGHT / 2, 0]} raycast={() => null}>
            <boxGeometry args={[b.w, UPPER_HEIGHT, b.d]} />
            <meshStandardMaterial
              color={pal.upper}
              transparent
              opacity={pal.dark ? 0.3 : lit ? 0.35 : 0.55}
              depthWrite={false}
              roughness={0.9}
            />
          </mesh>
          {bands.map((band) => (
            <lineSegments key={band.y} geometry={band.geo} position={[0, band.y, 0]}>
              <lineBasicMaterial color={pal.upperEdge} transparent opacity={0.75} />
            </lineSegments>
          ))}
          {(
            [
              [b.w / 2, b.d / 2],
              [-b.w / 2, b.d / 2],
              [b.w / 2, -b.d / 2],
              [-b.w / 2, -b.d / 2],
            ] as const
          ).map(([x, z]) => (
            <mesh key={`${x},${z}`} position={[x, GROUND_HEIGHT + UPPER_HEIGHT / 2, z]} raycast={() => null}>
              <boxGeometry args={[0.3, UPPER_HEIGHT, 0.3]} />
              <meshStandardMaterial color={pal.upper} />
            </mesh>
          ))}
        </group>
      )}
      <Html position={[0, top + 2.2, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="rounded-md bg-blue px-1.5 py-0.5 font-display text-sm font-extrabold whitespace-nowrap text-white">
          {b.name}
        </span>
      </Html>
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
            <icosahedronGeometry args={[1.3, 0]} />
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

/** Pulls the camera back on narrow (portrait) screens so the whole campus fits. */
function FitOnMount() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect < 1.2 ? 1.2 / aspect : 1;
    camera.position.set(-30 * k, 55 * k, 60 * k);
    // Only on first mount; later framing is up to the visitor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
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
    if (dir.y < 0.5) dir.set(-30, 55, 60).normalize();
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
function YouAreHere({ at, color }: { at: Here; color: string }) {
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
    <group position={[at.x, 0.1, at.z]}>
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
          className="block rounded-full bg-blue px-2.5 py-1 text-xs font-extrabold whitespace-nowrap text-on-blue shadow"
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
  /** Draw the see-through upper floors. */
  showFloors: boolean;
  focus: Focus | null;
  selectedBuilding: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectProject: (id: string) => void;
  onSelectZone: (id: string) => void;
}

export default function CampusScene(props: CampusSceneProps) {
  const { catalog: c, stops, legs, from, collected, showAll, showFloors, focus } = props;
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
      <hemisphereLight args={["#ffffff", pal.ground, 1.1]} />
      <directionalLight position={[30, 60, 20]} intensity={1.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -1]}>
        <planeGeometry args={[140, 110]} />
        <meshStandardMaterial color={pal.ground} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[COURTYARD.x, 0.03, COURTYARD.z]}
        scale={[COURTYARD.rx + 2.5, COURTYARD.rz + 2.2, 1]}
      >
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color={pal.court} />
      </mesh>
      <Scenery pal={pal} trees={trees} />
      {LANDMARKS.map((l) => (
        <group key={l.id}>
          <mesh position={[l.x, l.height / 2, l.z]} rotation={[0, l.rotation, 0]}>
            <boxGeometry args={[l.w, l.height, l.d]} />
            <meshStandardMaterial color={pal.terra} />
          </mesh>
          <Html position={[l.x, l.height + 1.2, l.z]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
            <span className="rounded-md bg-bg/90 px-1.5 py-0.5 text-xs whitespace-nowrap text-ink">{l.name}</span>
          </Html>
        </group>
      ))}
      {c.buildings.map((b) => (
        <BuildingBlock
          key={b.id}
          b={b}
          pal={pal}
          selected={props.selectedBuilding === b.id}
          showFloors={showFloors}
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
            <Html
              position={[g.path[0].x, 1.5, g.path[0].z]}
              center
              zIndexRange={[10, 0]}
              style={{ pointerEvents: "none" }}
            >
              <span className="rounded-md bg-bg/90 px-1.5 py-0.5 text-xs whitespace-nowrap text-ink">
                {g.name}
                {g.confirmed ? "" : " (?)"}
              </span>
            </Html>
          </group>
        ))}
      {showAll &&
        c.projects
          .filter((p) => !pinned.has(p.id))
          .map((p) => {
            const q = projectPosition(p, c);
            return (
              <mesh
                key={p.id}
                position={[q.x, GROUND_HEIGHT + 0.6, q.z]}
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
          points={leg.map((p) => [p.x, 0.25 + i * 0.01, p.z] as [number, number, number])}
          color={pal.coral}
          lineWidth={i === 0 ? 6 : 3.5}
          transparent
          opacity={i === 0 ? 1 : 0.6}
          depthTest={false}
          renderOrder={10}
        />
      ))}
      {stops.map((s) => {
        const y = GROUND_HEIGHT + 1.5;
        return (
          <group key={s.id} position={[s.x, 0, s.z]}>
            <Line
              points={[
                [0, 0.2, 0],
                [0, y, 0],
              ]}
              color={pal.coral}
              lineWidth={2}
              depthTest={false}
              renderOrder={10}
            />
            <Html position={[0, y + 0.8, 0]} center zIndexRange={[20, 10]}>
              <button
                className={`grid size-8 place-items-center rounded-full border-2 border-coral font-display text-sm font-extrabold ${s.index === 1 ? "bg-coral text-fixed-ink" : "bg-bg text-ink"}`}
                onClick={() => (s.kind === "project" ? props.onSelectProject(s.id) : undefined)}
                aria-label={`Stop ${s.index}: ${s.label}`}
              >
                {s.kind === "event" ? "★" : s.index}
              </button>
            </Html>
          </group>
        );
      })}
      {c.zones.map((z) => {
        const b = c.buildings.find((x) => x.id === z.buildingId);
        if (!b) return null;
        return (
          <Html
            key={z.id}
            position={[
              b.x + b.w / 2 - 1,
              (showFloors ? GROUND_HEIGHT + UPPER_HEIGHT : GROUND_HEIGHT) + 2.5,
              b.z - b.d / 2 + 1,
            ]}
            center
            zIndexRange={[20, 10]}
          >
            <button
              className="rounded-full bg-fixed-ink px-2 py-1 text-xs font-semibold whitespace-nowrap text-white"
              onClick={() => props.onSelectZone(z.id)}
              aria-label={`360° walk-through: ${z.name}`}
            >
              360°
            </button>
          </Html>
        );
      })}
      <YouAreHere at={from} color={pal.blue} />
      <OrbitControls
        makeDefault
        enableDamping
        maxPolarAngle={Math.PI / 2 - 0.02}
        minDistance={8}
        maxDistance={150}
        target={[0, 0, 0]}
      />
      <FitOnMount />
      <CameraRig focus={focus} />
    </Canvas>
  );
}
