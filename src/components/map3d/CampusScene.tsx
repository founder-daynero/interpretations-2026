"use client";
/**
 * Low-poly 3D model of the campus, built from the same plan coordinates as the routing model:
 * buildings around the courtyard, gates, the visitor's route, numbered stops and a you-are-here ring.
 * Media zones (confusing areas) show a 360° marker that opens the walk-through.
 */
import { Html, Line, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projectPosition, type Placed } from "@/lib/domain/campus";
import { COURTYARD, LANDMARKS } from "@/lib/domain/seed";
import type { Building, Point } from "@/lib/domain/types";
import type { ClientCatalog } from "@/lib/visitor/catalog-context";
import type { RouteStopPoint } from "@/lib/visitor/route-geometry";

export interface Focus {
  x: number;
  z: number;
  distance: number;
  /** Changes on every request so the same target can be re-focused. */
  key: number;
}

interface Palette {
  bg: string;
  ground: string;
  court: string;
  building: string;
  edge: string;
  roof: string;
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
    ground: dark ? "#1c1b36" : "#edecff",
    court: dark ? "#2a2858" : "#d9d6ff",
    building: dark ? "#2c2b55" : "#ffffff",
    edge: v("--blue", "#2f2bff"),
    roof: v("--blue", "#2f2bff"),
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
  onSelect,
}: {
  b: Building;
  pal: Palette;
  selected: boolean;
  onSelect: () => void;
}) {
  const [hover, setHover] = useState(false);
  const geo = useMemo(() => new THREE.BoxGeometry(b.w, b.height, b.d), [b.w, b.height, b.d]);
  const edges = useMemo(() => new THREE.EdgesGeometry(geo), [geo]);
  return (
    <group position={[b.x, b.height / 2, b.z]} rotation={[0, b.rotation, 0]}>
      <mesh
        geometry={geo}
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
        <meshStandardMaterial
          color={pal.building}
          roughness={0.85}
          transparent
          opacity={selected || hover ? 0.55 : 0.92}
        />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={pal.edge} />
      </lineSegments>
      <mesh position={[0, b.height / 2 + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[b.w * 0.98, b.d * 0.98]} />
        <meshStandardMaterial color={pal.roof} opacity={selected ? 0.9 : 0.75} transparent />
      </mesh>
      <Html position={[0, b.height / 2 + 1.5, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: "none" }}>
        <span className="rounded-md bg-bg/90 px-1.5 py-0.5 font-display text-sm font-extrabold whitespace-nowrap text-blue">
          {b.name}
        </span>
      </Html>
    </group>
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
    const toT = new THREE.Vector3(focus.x, 0, focus.z);
    const dir = camera.position.clone().sub(controls.target).normalize();
    anim.current = {
      t0: performance.now(),
      fromT: controls.target.clone(),
      toT,
      fromP: camera.position.clone(),
      toP: toT.clone().add(dir.multiplyScalar(focus.distance)),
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

export interface CampusSceneProps {
  catalog: ClientCatalog;
  stops: RouteStopPoint[];
  legs: Point[][];
  from: Placed;
  collected: string[];
  showAll: boolean;
  focus: Focus | null;
  selectedBuilding: string | null;
  onSelectBuilding: (id: string) => void;
  onSelectProject: (id: string) => void;
  onSelectZone: (id: string) => void;
}

export default function CampusScene(props: CampusSceneProps) {
  const { catalog: c, stops, legs, from, collected, showAll, focus } = props;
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
      <hemisphereLight args={["#ffffff", pal.ground, 1.1]} />
      <directionalLight position={[30, 60, 20]} intensity={1.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[140, 110]} />
        <meshStandardMaterial color={pal.ground} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[COURTYARD.x, 0.01, COURTYARD.z]}
        scale={[COURTYARD.rx, COURTYARD.rz, 1]}
      >
        <circleGeometry args={[1, 64]} />
        <meshStandardMaterial color={pal.court} />
      </mesh>
      {LANDMARKS.map((l) => (
        <mesh key={l.id} position={[l.x, l.height / 2, l.z]} rotation={[0, l.rotation, 0]}>
          <boxGeometry args={[l.w, l.height, l.d]} />
          <meshStandardMaterial color={pal.court} />
        </mesh>
      ))}
      {c.buildings.map((b) => (
        <BuildingBlock
          key={b.id}
          b={b}
          pal={pal}
          selected={props.selectedBuilding === b.id}
          onSelect={() => props.onSelectBuilding(b.id)}
        />
      ))}
      {c.gates
        .filter((g) => g.active)
        .map((g) => (
          <group key={g.id}>
            <Line
              points={g.path.map((p) => [p.x, 0.08, p.z] as [number, number, number])}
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
            const b = c.buildings.find((x) => x.id === p.buildingId);
            return (
              <mesh
                key={p.id}
                position={[q.x, (b?.height ?? 7) + 0.5, q.z]}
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
        const b = c.buildings.find((x) => x.id === s.buildingId);
        const y = (b?.height ?? 7) + 1;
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
                className={`grid size-8 place-items-center rounded-full border-2 border-coral font-display text-sm font-extrabold ${s.index === 1 ? "bg-coral text-[#121218]" : "bg-bg text-ink"}`}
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
            position={[b.x + b.w / 2 - 1, b.height + 2.5, b.z - b.d / 2 + 1]}
            center
            zIndexRange={[20, 10]}
          >
            <button
              className="rounded-full bg-[#121218] px-2 py-1 text-xs font-semibold whitespace-nowrap text-white"
              onClick={() => props.onSelectZone(z.id)}
              aria-label={`360° walk-through: ${z.name}`}
            >
              360°
            </button>
          </Html>
        );
      })}
      <group position={[from.x, 0.1, from.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.6, 2.2, 40]} />
          <meshBasicMaterial color={pal.blue} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.7, 16, 16]} />
          <meshStandardMaterial color={pal.blue} />
        </mesh>
      </group>
      <OrbitControls
        makeDefault
        enableDamping
        maxPolarAngle={Math.PI / 2.2}
        minDistance={12}
        maxDistance={150}
        target={[0, 0, 0]}
      />
      <FitOnMount />
      <CameraRig focus={focus} />
    </Canvas>
  );
}
