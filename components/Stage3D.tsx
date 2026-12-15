"use client";

// ------------------------------------------------------------
// Canvas واحد للموقع كله (React Three Fiber)
// النقط هي خيط الربط: بتتشكّل وش فهيم ثم عالم كل فيلم،
// وكل فيلم ليه مجسمات إضافية بتكبر وقت ما يبقى هو الشغّال.
// ------------------------------------------------------------

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { films, type FilmId } from "@/lib/copy";
import { stage } from "@/lib/stage";

const rnd = (a = 1) => (Math.random() - 0.5) * a;

function colorsFor(id: FilmId): [string, string] {
  if (id === "intro" || id === "board") return ["#9dff3c", "#eaffe0"];
  if (id === "hire") return ["#9dff3c", "#ffd166"];
  return films.find((f) => f.id === id)!.colors;
}

function faceShape(n: number) {
  const c = document.createElement("canvas");
  c.width = 120;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const oval = (x: number, y: number, rx: number, ry: number) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.fillStyle = "#fff";
  oval(60, 66, 50, 54);
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillRect(26, 40, 68, 54);
  ctx.globalCompositeOperation = "source-over";
  oval(47, 60, 9, 11);
  oval(73, 60, 9, 11);
  oval(60, 82, 12, 5);
  oval(68, 14, 36, 9); // البيريه
  const img = ctx.getImageData(0, 0, 120, 128).data;
  const px: [number, number][] = [];
  for (let y = 0; y < 128; y += 2) for (let x = 0; x < 120; x += 2) if (img[(y * 120 + x) * 4 + 3] > 120) px.push([x, y]);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y] = px[Math.floor(Math.random() * px.length)];
    out.set([(x - 60) / 22 + rnd(0.08), (64 - y) / 22 + rnd(0.08), rnd(0.5)], i * 3);
  }
  return out;
}

function shape(n: number, fn: (i: number) => [number, number, number]) {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) out.set(fn(i), i * 3);
  return out;
}

const ISLANDS: [number, number, number][] = [
  [-2.1, -1.4, 0.4],
  [0.1, -0.1, -0.4],
  [2.0, 1.4, 0.2],
];

function makeShapes(n: number): Record<FilmId, Float32Array> {
  const face = faceShape(n);
  // مدينة: عمارات من نقط
  const towers = Array.from({ length: 36 }, (_, k) => ({
    x: ((k % 6) - 2.5) * 0.95,
    z: (Math.floor(k / 6) - 2.5) * 0.7,
    h: 0.5 + Math.random() * 2.6,
  }));
  const city = shape(n, () => {
    const t = towers[Math.floor(Math.random() * towers.length)];
    const side = Math.floor(Math.random() * 4);
    const u = rnd(0.55);
    const dx = side < 2 ? u : side === 2 ? -0.275 : 0.275;
    const dz = side >= 2 ? u : side === 0 ? -0.275 : 0.275;
    return [t.x + dx, -1.8 + Math.random() * t.h, t.z + dz];
  });
  const ring = shape(n, () => {
    const a = Math.random() * Math.PI * 2;
    const r = 2.7 + rnd(0.25);
    return [Math.cos(a) * r, -0.9 + rnd(0.08), Math.sin(a) * r];
  });
  const papers = shape(n, (i) => {
    const k = i % 14;
    const cx = Math.sin(k * 2.4) * 2.6;
    const cy = Math.cos(k * 1.7) * 2.0;
    const cz = Math.sin(k * 5.1) * 1.2;
    const u = rnd(0.7);
    const v = rnd(0.95);
    const a = k * 0.7;
    return [cx + u * Math.cos(a) - v * Math.sin(a) * 0.5, cy + v * Math.cos(a) * 0.9 + u * Math.sin(a) * 0.5, cz];
  });
  const funnel = shape(n, () => {
    const t = Math.random();
    const a = Math.random() * Math.PI * 2;
    const r = 0.35 + t * t * 2.2 + t * 0.2;
    return [Math.cos(a) * r, -2 + t * 3.8, Math.sin(a) * r];
  });
  const islands = shape(n, (i) => {
    const [x, y, z] = ISLANDS[i % 3];
    const a = Math.random() * Math.PI * 2;
    const depth = Math.random();
    const r = Math.sqrt(Math.random()) * 0.9 * (1 - depth * 0.8);
    return [x + Math.cos(a) * r, y - depth * 0.8, z + Math.sin(a) * r];
  });
  const sphere = shape(n, () => {
    const v = new THREE.Vector3(rnd(), rnd(), rnd()).normalize().multiplyScalar(2.4 + rnd(0.2));
    return [v.x, v.y, v.z];
  });
  return { intro: face, board: face, vision: city, sahm: ring, cvtool: papers, business: funnel, journey: islands, hire: sphere };
}

/* ---------------- النقط المتحولة ---------------- */
function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const shapes = useMemo(() => makeShapes(count), [count]);
  const pos = useMemo(() => shape(count, () => [rnd(24), rnd(14), rnd(6)]), [count]);
  const color = useMemo(() => new THREE.Color("#9dff3c"), []);
  const target = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const pts = ref.current;
    if (!pts) return;
    const id = stage.film;
    const to = shapes[id];
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
    const t = clock.elapsedTime;
    const boom = 1 + stage.burst * 2.5;
    for (let i = 0; i < count * 3; i += 3) {
      pos[i] += (to[i] * boom + Math.sin(t + i) * 0.03 - pos[i]) * k;
      pos[i + 1] += (to[i + 1] * boom + Math.cos(t * 0.8 + i) * 0.03 - pos[i + 1]) * k;
      pos[i + 2] += (to[i + 2] * boom - pos[i + 2]) * k;
    }
    stage.burst = Math.max(0, stage.burst - delta * 1.2);
    pts.geometry.attributes.position.needsUpdate = true;
    const [a, b] = colorsFor(id);
    target.set(Math.sin(t * 0.7) > 0.4 ? b : a);
    color.lerp(target, 0.04);
    const mat = pts.material as THREE.PointsMaterial;
    mat.color.copy(color);
    // نخفّت النقط ورا الكلام اللي في النص
    mat.opacity += ((id === "board" || id === "hire" ? 0.35 : 0.85) - mat.opacity) * k;
    // الوش يواجه الكاميرا، وباقي العوالم تلف مع الـscroll
    const flat = id === "intro" || id === "board" || id === "cvtool";
    const ry = flat ? Math.sin(t * 0.4) * 0.15 : -0.6 + stage.progress * 1.3 + Math.sin(t * 0.25) * 0.1;
    pts.rotation.y += (ry - pts.rotation.y) * k;
    pts.rotation.x += ((flat ? 0 : 0.28) - pts.rotation.x) * k;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.055} transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* مجموعة بتكبر لما فيلمها يشتغل */
function World({ id, children }: { id: FilmId; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    const g = ref.current;
    if (!g) return;
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 5);
    const s = THREE.MathUtils.lerp(g.scale.x, stage.film === id ? 1 : 0.001, k);
    g.scale.setScalar(s);
    g.visible = s > 0.02;
    g.rotation.y = -0.6 + stage.progress * 1.3 + Math.sin(clock.elapsedTime * 0.25) * 0.1;
    g.rotation.x = 0.28;
  });
  return (
    <group ref={ref} scale={0.001}>
      {children}
    </group>
  );
}

/* ---- خيال علمي: شعاع scan ومربعات detection ---- */
function Vision() {
  const scan = useRef<THREE.Mesh>(null);
  const boxes = useRef<THREE.Group>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (scan.current) scan.current.position.y = -1.8 + ((t * 0.9) % 3.4);
    boxes.current?.children.forEach((b, i) => b.scale.setScalar(0.85 + Math.max(0, Math.sin(t * 2 - i * 1.6)) * 0.25));
  });
  return (
    <>
      <gridHelper args={[7, 14, "#35e1ff", "#1b4a66"]} position={[0, -1.82, 0]} />
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 4.6]} />
        <meshBasicMaterial color="#35e1ff" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={boxes}>
        {[[-1.4, 0.3, 1], [1.5, -0.3, 0.6], [0.2, 1.1, -0.8]].map((p, i) => (
          <lineSegments key={i} geometry={edges} position={p as [number, number, number]}>
            <lineBasicMaterial color={i === 1 ? "#ff4d6d" : "#8a7dff"} />
          </lineSegments>
        ))}
      </group>
    </>
  );
}

/* ---- سرقة: العقل المدبر في النص وخمس محطات ---- */
const STATIONS = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
  return new THREE.Vector3(Math.cos(a) * 2.2, -0.6, Math.sin(a) * 2.2);
});

function Heist() {
  const brain = useRef<THREE.Mesh>(null);
  const orb = useRef<THREE.Mesh>(null);
  const stations = useRef<THREE.Group>(null);
  const goal = useMemo(() => new THREE.Vector3(), []);
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setFromPoints(STATIONS.flatMap((s) => [new THREE.Vector3(0, -0.2, 0), s]));
    return g;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (brain.current) {
      brain.current.rotation.y = t * 0.5;
      brain.current.rotation.z = t * 0.2;
    }
    // الطلب: من العقل للعضو المختار ويرجع
    const k = (Math.sin(t * 2.4) + 1) / 2;
    goal.set(0, -0.2, 0).lerp(STATIONS[stage.agent], k);
    orb.current?.position.copy(goal);
    stations.current?.children.forEach((c, i) => {
      const on = i === stage.agent;
      c.position.y += ((on ? -0.25 : -0.6) - c.position.y) * 0.1;
      c.rotation.y = on ? t * 1.6 : 0;
    });
  });
  return (
    <>
      <gridHelper args={[8, 10, "#ffb000", "#4a3300"]} position={[0, -1.1, 0]} />
      <lineSegments geometry={lines}>
        <lineBasicMaterial color="#ffb000" transparent opacity={0.45} />
      </lineSegments>
      <mesh ref={brain} position={[0, 0, 0]}>
        <icosahedronGeometry args={[0.65, 1]} />
        <meshBasicMaterial color="#ffb000" wireframe />
      </mesh>
      <group ref={stations}>
        {STATIONS.map((p, i) => (
          <group key={i} position={p}>
            <mesh>
              <boxGeometry args={[0.6, 0.6, 0.6]} />
              <meshStandardMaterial color="#2a1c00" emissive={i % 2 ? "#ff4d4d" : "#ffb000"} emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0, 0.58, 0]}>
              <sphereGeometry args={[0.2, 20, 20]} />
              <meshStandardMaterial color="#ffe3a3" emissive="#ffb000" emissiveIntensity={0.35} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={orb}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </>
  );
}

/* ---- مدرسة: ورقة CV كبيرة وقلم أحمر ---- */
function School() {
  const paper = useRef<THREE.Group>(null);
  const pen = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (paper.current) paper.current.rotation.z = Math.sin(t * 0.8) * 0.06;
    if (pen.current) pen.current.position.set(0.3 + Math.sin(t * 2.6) * 0.8, 0.9 - ((t * 0.35) % 2), 0.5);
  });
  return (
    <>
      <group ref={paper}>
        <mesh>
          <planeGeometry args={[2.3, 3]} />
          <meshBasicMaterial color="#f4f1e6" side={THREE.DoubleSide} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} position={[-0.15 - (i % 3) * 0.1, 1.1 - i * 0.28, 0.01]}>
            <planeGeometry args={[1.6 - (i % 3) * 0.25, 0.08]} />
            <meshBasicMaterial color={i === 2 || i === 6 ? "#ff6b6b" : "#9a978c"} />
          </mesh>
        ))}
      </group>
      <group ref={pen} rotation={[0, 0, -0.7]}>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 1.1, 12]} />
          <meshBasicMaterial color="#e63946" />
        </mesh>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.09, 0.22, 12]} />
          <meshBasicMaterial color="#222222" />
        </mesh>
      </group>
    </>
  );
}

/* ---- إعلان: كرات بتنزل في القمع ---- */
function Funnel() {
  const balls = useRef<THREE.InstancedMesh>(null);
  const N = 70;
  const seeds = useMemo(() => Array.from({ length: N }, () => ({ a: Math.random() * 6.28, o: Math.random(), keep: Math.random() })), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const m = balls.current;
    if (!m) return;
    seeds.forEach((s, i) => {
      const p = (clock.elapsedTime * 0.22 + s.o) % 1;
      const h = 1 - p; // 1 فوق، 0 تحت
      const r = (0.25 + h * h * 2.0) * 0.9;
      const a = s.a + p * 7;
      dummy.position.set(Math.cos(a) * r, -2 + h * 3.9, Math.sin(a) * r);
      // مش كل واحد بيوصل للآخر
      dummy.scale.setScalar(p > 0.45 && s.keep > 0.3 ? Math.max(0, 1 - (p - 0.45) * 4) : 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={balls} args={[undefined, undefined, N]} frustumCulled={false}>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.5} />
      </instancedMesh>
      {[1.7, 0.4, -0.9, -2].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[[2.0, 0.95, 0.42, 0.26][i], 0.025, 8, 60]} />
          <meshBasicMaterial color="#ffe347" />
        </mesh>
      ))}
    </>
  );
}

/* ---- مغامرة: جزر طايرة وفهيم بينط بينها ---- */
function Adventure() {
  const hero = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = hero.current;
    if (!m) return;
    const x = Math.min(1.999, stage.progress * 2.4);
    const i = Math.floor(x);
    const f = x - i;
    const a = ISLANDS[i];
    const b = ISLANDS[i + 1];
    m.position.set(
      THREE.MathUtils.lerp(a[0], b[0], f),
      THREE.MathUtils.lerp(a[1], b[1], f) + 0.45 + Math.sin(f * Math.PI) * 1.1 + Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.08,
      THREE.MathUtils.lerp(a[2], b[2], f)
    );
    m.rotation.y = clock.elapsedTime;
  });
  return (
    <>
      {ISLANDS.map((p, i) => (
        <group key={i} position={p}>
          <mesh>
            <cylinderGeometry args={[0.95, 0.85, 0.2, 24]} />
            <meshStandardMaterial color="#2f6b1f" emissive="#a6ff4d" emissiveIntensity={0.18} />
          </mesh>
          <mesh position={[0, -0.6, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.85, 1, 7]} />
            <meshStandardMaterial color="#3d5a78" emissive="#4dc3ff" emissiveIntensity={0.12} flatShading />
          </mesh>
        </group>
      ))}
      <mesh ref={hero}>
        <icosahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#9dff3c" emissive="#9dff3c" emissiveIntensity={0.6} flatShading />
      </mesh>
    </>
  );
}

/* مكان المشهد: يمين على الديسكتوب، فوق على الموبايل */
function Rig({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const { viewport, size } = useThree();
  const mouse = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      mouse.current.x = e.clientX / window.innerWidth - 0.5;
      mouse.current.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const narrow = size.width < 961;
    const center = stage.film === "board" || stage.film === "hire";
    const x = narrow || center ? 0 : viewport.width * 0.23;
    const y = narrow ? viewport.height * 0.25 : center ? 0 : 1.15;
    const s = narrow ? Math.min(0.62, viewport.width / 7) : Math.min(0.78, viewport.width / 16);
    g.position.x += (x - g.position.x) * 0.06;
    g.position.y += (y - g.position.y) * 0.06;
    g.scale.setScalar(g.scale.x + ((center ? s * 1.25 : s) - g.scale.x) * 0.06);
    g.rotation.y += (mouse.current.x * 0.35 - g.rotation.y) * 0.05;
    g.rotation.x += (mouse.current.y * 0.2 - g.rotation.x) * 0.05;
  });
  return <group ref={ref}>{children}</group>;
}

export default function Stage3D() {
  const small = typeof window !== "undefined" && window.innerWidth < 961;
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div className="bg3d" aria-hidden="true">
      <Canvas
        dpr={[1, small ? 1.25 : 1.75]}
        camera={{ fov: 45, position: [0, 0, 10] }}
        gl={{ antialias: !small, alpha: true }}
        frameloop={reduced ? "demand" : "always"}
        fallback={<div />}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 6, 5]} intensity={1.6} />
        <Rig>
          <Particles count={small ? 1100 : 2800} />
          <World id="vision"><Vision /></World>
          <World id="sahm"><Heist /></World>
          <World id="cvtool"><School /></World>
          <World id="business"><Funnel /></World>
          <World id="journey"><Adventure /></World>
        </Rig>
      </Canvas>
    </div>
  );
}
