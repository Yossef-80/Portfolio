"use client";

// ------------------------------------------------------------
// Canvas واحد للموقع كله (React Three Fiber)
// النقط هي خيط الربط: بتتشكّل وش فهيم ثم عالم كل فيلم،
// وكل فيلم ليه مجسمات إضافية بتكبر وقت ما يبقى هو الشغّال.
// ------------------------------------------------------------

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
  // كمبيوتر فيجن: بورتريه نقطي بالعمق + عدسة كاميرا + أشعة الفحص
  const visionShape = shape(n, (i) => {
    const k = i % 20;
    if (k < 9) {
      // رأس وكتفين بالعمق (تتبع الانتباه)
      if (k < 5) {
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2 * Math.random() - 1);
        return [Math.sin(v) * Math.cos(u) * 0.68, 0.55 + Math.cos(v) * 0.78, Math.sin(v) * Math.sin(u) * 0.48];
      }
      const x = rnd(2.5);
      const t = Math.random();
      const arch = Math.cos((x / 1.35) * 1.1) * 0.35;
      return [x, -1.25 + t * (0.95 + arch), rnd(0.55)];
    }
    if (k < 16) {
      // حلقة عدسة الكاميرا
      const a = Math.random() * Math.PI * 2;
      const r = 2.55 + rnd(0.26);
      return [Math.cos(a) * r, Math.sin(a) * r, rnd(0.25)];
    }
    // 4 أشعة منظور الكاميرا للداخل
    const c = i % 4;
    const sx = c % 2 ? 1 : -1;
    const sy = c < 2 ? 1 : -1;
    const t = Math.random();
    return [sx * THREE.MathUtils.lerp(2.75, 1.35, t), sy * THREE.MathUtils.lerp(2.1, 0.95, t), THREE.MathUtils.lerp(1.6, -0.9, t)];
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
  return { intro: face, board: face, vision: visionShape, sahm: ring, cvtool: papers, business: funnel, journey: islands, hire: sphere };
}

function makeGlowSprite() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.22, "rgba(255,255,255,0.85)");
  g.addColorStop(0.55, "rgba(255,255,255,0.28)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/* ---------------- النقط المتحولة ---------------- */
function Particles({ count, sprite, reduced }: { count: number; sprite: THREE.CanvasTexture; reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const { viewport, size } = useThree();
  const shapes = useMemo(() => makeShapes(count), [count]);
  const pos = useMemo(() => shape(count, () => [rnd(24), rnd(14), rnd(6)]), [count]);
  const colors = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = 0.616;
      arr[i * 3 + 1] = 1.0;
      arr[i * 3 + 2] = 0.235;
    }
    return arr;
  }, [count]);
  const weights = useMemo(() => Float32Array.from({ length: count }, () => Math.random()), [count]);
  const colorA = useMemo(() => new THREE.Color("#9dff3c"), []);
  const colorB = useMemo(() => new THREE.Color("#eaffe0"), []);
  const targetA = useMemo(() => new THREE.Color(), []);
  const targetB = useMemo(() => new THREE.Color(), []);
  const mix = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const pts = ref.current;
    if (!pts) return;
    const id = stage.film;
    const to = shapes[id];
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
    const t = clock.elapsedTime;
    const boom = 1 + stage.burst * 2.5;
    const [a, b] = colorsFor(id);
    targetA.set(a);
    targetB.set(b);
    colorA.lerp(targetA, 0.06);
    colorB.lerp(targetB, 0.06);

    const narrow = size.width < 961;
    const center = id === "board" || id === "hire";
    const rigX = narrow || center ? 0 : (stage.rtl ? -1 : 1) * viewport.width * 0.23;
    const rigY = narrow ? viewport.height * 0.25 : center ? 0 : 1.15;
    const baseS = narrow ? Math.min(0.62, viewport.width / 7) : Math.min(0.78, viewport.width / 16);
    const rigScale = Math.max(0.05, baseS * (center ? 1.25 : 1));
    const lx = (stage.mx * viewport.width - rigX) / rigScale;
    const ly = (-stage.my * viewport.height - rigY) / rigScale;
    const rlx = (stage.rippleX * viewport.width - rigX) / rigScale;
    const rly = (-stage.rippleY * viewport.height - rigY) / rigScale;
    const hasRipple = !reduced && stage.ripple > 0.01;
    const ringR = (1 - stage.ripple) * 6.5;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      let tx = to[i3] * boom + Math.sin(t + i3) * 0.03;
      let ty = to[i3 + 1] * boom + Math.cos(t * 0.8 + i3) * 0.03;
      let tz = to[i3 + 2] * boom;

      if (!reduced && stage.mActive) {
        const dx = tx - lx;
        const dy = ty - ly;
        const d2 = dx * dx + dy * dy;
        if (d2 < 2.25 && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const f = (1 - d / 1.5) ** 2;
          tx += (dx / d) * f * 0.78;
          ty += (dy / d) * f * 0.78;
          tz += f * 0.45;
        }
      }

      if (hasRipple) {
        const rdx = tx - rlx;
        const rdy = ty - rly;
        const rd = Math.hypot(rdx, rdy);
        const wave = Math.exp(-((rd - ringR) ** 2) * 3.2) * stage.ripple * 0.85;
        if (rd > 0.001 && wave > 0.002) {
          tx += (rdx / rd) * wave;
          ty += (rdy / rd) * wave;
          tz += wave * 0.6;
        }
      }

      pos[i3] += (tx - pos[i3]) * k;
      pos[i3 + 1] += (ty - pos[i3 + 1]) * k;
      pos[i3 + 2] += (tz - pos[i3 + 2]) * k;

      const w = (weights[i] + Math.sin(t * 0.6 + i * 0.05) * 0.15 + 1) % 1;
      mix.copy(colorA).lerp(colorB, w);
      colors[i3] = mix.r;
      colors[i3 + 1] = mix.g;
      colors[i3 + 2] = mix.b;
    }
    stage.burst = Math.max(0, stage.burst - delta * 1.2);
    stage.ripple = Math.max(0, stage.ripple - delta * 1.4);
    pts.geometry.attributes.position.needsUpdate = true;
    pts.geometry.attributes.color.needsUpdate = true;

    const mat = pts.material as THREE.PointsMaterial;
    // نخفّت النقط ورا الكلام اللي في النص
    mat.opacity += ((id === "board" || id === "hire" ? 0.28 : 0.68) - mat.opacity) * k;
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
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial map={sprite} vertexColors size={0.11} transparent opacity={0.68} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* غبار سينمائي خفيف في الخلفية */
function AmbientDust({ count, sprite }: { count: number; sprite: THREE.CanvasTexture }) {
  const ref = useRef<THREE.Points>(null);
  const pos = useMemo(() => shape(count, () => [rnd(18), rnd(11), -2 + rnd(6)]), [count]);
  const color = useMemo(() => new THREE.Color("#9dff3c"), []);
  const target = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const pts = ref.current;
    if (!pts) return;
    const [a] = colorsFor(stage.film);
    target.set(a);
    color.lerp(target, 0.04);
    (pts.material as THREE.PointsMaterial).color.copy(color);
    pts.rotation.y = clock.elapsedTime * 0.025;
    pts.position.y = Math.sin(clock.elapsedTime * 0.18) * 0.25;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial map={sprite} size={0.13} transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

/* إضاءة بتتلوّن حسب الفيلم الحالي */
function DynamicLight() {
  const light = useRef<THREE.PointLight>(null);
  const color = useMemo(() => new THREE.Color("#9dff3c"), []);
  const target = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    if (!light.current) return;
    target.set(colorsFor(stage.film)[0]);
    color.lerp(target, 0.06);
    light.current.color.copy(color);
  });
  return <pointLight ref={light} position={[-3, 2, 4]} intensity={0.9} decay={0} distance={18} />;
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

/* ---- رؤية حاسوبية: عدسة كاميرا، مربعات YOLOv8 تتفلتر بالثقة، ونقاط تتبع ---- */
const VISION_BOXES: { pos: [number, number, number]; score: number; color: string; size: [number, number, number] }[] = [
  { pos: [-0.05, 0.15, 0.2], score: 0.99, color: "#35e1ff", size: [1.55, 2.05, 1.05] },
  { pos: [1.55, -0.35, 0.55], score: 0.97, color: "#ff4d6d", size: [0.95, 0.95, 0.85] },
  { pos: [-1.45, -0.55, 0.65], score: 0.64, color: "#ffd166", size: [0.75, 0.75, 0.75] },
];

const LANDMARKS: [number, number, number][] = [
  [-0.24, 0.72, 0.52],
  [0.24, 0.72, 0.52],
  [0, 0.5, 0.6],
  [-0.2, 0.25, 0.5],
  [0.2, 0.25, 0.5],
  [0, -0.2, 0.45],
];

function Vision() {
  const scan = useRef<THREE.Mesh>(null);
  const boxes = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Mesh>(null);
  const ringB = useRef<THREE.Mesh>(null);
  const kpGroup = useRef<THREE.Group>(null);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);
  const kpLines = useMemo(() => {
    const pairs = [0, 1, 0, 2, 1, 2, 2, 3, 2, 4, 3, 4, 2, 5];
    const g = new THREE.BufferGeometry();
    g.setFromPoints(pairs.map((idx) => new THREE.Vector3(...LANDMARKS[idx])));
    return g;
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const k = Math.min(1, delta * 8);
    if (scan.current) {
      const speed = stage.cvFast ? 1.45 : 0.85;
      scan.current.position.y = -1.7 + ((t * speed) % 3.3);
      (scan.current.material as THREE.MeshBasicMaterial).opacity = stage.cvFast ? 0.22 : 0.12;
    }
    if (ringA.current) ringA.current.rotation.z = t * 0.28;
    if (ringB.current) ringB.current.rotation.z = -t * 0.2;
    boxes.current?.children.forEach((b, i) => {
      const cfg = VISION_BOXES[i];
      const active = cfg.score >= stage.cvConf;
      const pulse = 1 + Math.max(0, Math.sin(t * 2.2 - i * 1.4)) * 0.08;
      const target = active ? pulse : 0.01;
      const cur = b.scale.x / cfg.size[0];
      const next = cur + (target - cur) * k;
      b.scale.set(cfg.size[0] * next, cfg.size[1] * next, cfg.size[2] * next);
      b.visible = next > 0.03;
    });
    kpGroup.current?.children.forEach((dot, i) => {
      if (i >= LANDMARKS.length) return;
      const s = 0.9 + Math.sin(t * 4 + i * 0.8) * 0.25;
      dot.scale.setScalar(s);
    });
  });

  return (
    <>
      <gridHelper args={[7, 14, "#35e1ff", "#1b4a66"]} position={[0, -1.82, 0]} />
      <mesh ref={ringA} position={[0, 0.1, -0.35]}>
        <torusGeometry args={[2.55, 0.032, 10, 48, Math.PI * 1.65]} />
        <meshBasicMaterial color="#35e1ff" transparent opacity={0.55} />
      </mesh>
      <mesh ref={ringB} position={[0, 0.1, -0.45]}>
        <torusGeometry args={[2.82, 0.025, 10, 48, Math.PI * 1.35]} />
        <meshBasicMaterial color="#8a7dff" transparent opacity={0.45} />
      </mesh>
      <mesh ref={scan} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.8, 4.4]} />
        <meshBasicMaterial color="#35e1ff" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <group ref={boxes}>
        {VISION_BOXES.map((b, i) => (
          <lineSegments key={i} geometry={edges} position={b.pos} scale={b.size}>
            <lineBasicMaterial color={b.color} />
          </lineSegments>
        ))}
      </group>
      <group ref={kpGroup}>
        {LANDMARKS.map((p, i) => (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color="#35e1ff" />
          </mesh>
        ))}
        <lineSegments geometry={kpLines}>
          <lineBasicMaterial color="#8a7dff" transparent opacity={0.55} />
        </lineSegments>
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

/* ---- مراجع الـCV الذكي: ورقة CV، ليزر فحص، قلم أحمر، وحلقة التقييم ---- */
const CV_LINES = [1.0, 0.85, 0.95, 0.9, 0.78, 0.96, 0.72];

function School() {
  const paper = useRef<THREE.Group>(null);
  const pen = useRef<THREE.Group>(null);
  const scanner = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Group>(null);
  const crystal = useRef<THREE.Mesh>(null);
  const lineRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cWarn = useMemo(() => new THREE.Color("#ff6b6b"), []);
  const cOk = useMemo(() => new THREE.Color("#7cffb2"), []);
  const cFillOk = useMemo(() => new THREE.Color("#22a861"), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const fixed = stage.cvFixed;
    const k = Math.min(1, delta * 6);

    if (paper.current) {
      paper.current.rotation.z = Math.sin(t * 0.7) * 0.045;
      paper.current.position.y = Math.sin(t * 1.1) * 0.04;
    }

    // حركة الماسح الضوئي (AI Scanline)
    if (scanner.current) {
      scanner.current.position.y = Math.sin(t * 1.5) * 1.28;
      const sm = scanner.current.material as THREE.MeshBasicMaterial;
      sm.color.lerp(fixed ? cOk : cWarn, k);
    }

    // خطوط الـCV الضعيفة بتتحول لأخضر وتطول عند التصحيح
    [2, 5].forEach((idx) => {
      const m = lineRefs.current[idx];
      if (!m) return;
      m.scale.x += ((fixed ? 1.0 : 0.6) - m.scale.x) * k;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.color.lerp(fixed ? cFillOk : cWarn, k);
      mat.emissive.lerp(fixed ? cOk : cWarn, k);
      mat.emissiveIntensity += ((fixed ? 0.45 : 0.35 + Math.sin(t * 4) * 0.12) - mat.emissiveIntensity) * k;
    });

    // القلم الأحمر: بيعلم على الأسطر أو يرتاح فوق لما التقييم ينجح
    if (pen.current) {
      const gx = fixed ? 1.28 : 0.25 + Math.sin(t * 2.5) * 0.65;
      const gy = fixed ? 1.25 + Math.sin(t * 2) * 0.08 : 0.1 - ((t * 0.45) % 1.35);
      const gz = fixed ? 0.55 : 0.42;
      pen.current.position.x += (gx - pen.current.position.x) * k;
      pen.current.position.y += (gy - pen.current.position.y) * k;
      pen.current.position.z += (gz - pen.current.position.z) * k;
      pen.current.rotation.z += ((fixed ? -0.45 : -0.7 + Math.sin(t * 3) * 0.08) - pen.current.rotation.z) * k;
    }

    // حلقة التقييم والكريستالة (BYOK)
    if (halo.current) {
      halo.current.rotation.z = t * 0.6;
      const torus = halo.current.children[0] as THREE.Mesh | undefined;
      if (torus) {
        const tm = torus.material as THREE.MeshStandardMaterial;
        tmp.copy(fixed ? cOk : cWarn);
        tm.color.lerp(tmp, k);
        tm.emissive.lerp(tmp, k);
      }
      const s = fixed ? 1.12 : 0.92;
      halo.current.scale.setScalar(halo.current.scale.x + (s - halo.current.scale.x) * k);
    }
    if (crystal.current) {
      crystal.current.rotation.y = t * 1.4;
      crystal.current.rotation.x = t * 0.9;
      crystal.current.position.set(Math.cos(t * 1.3) * 0.58, Math.sin(t * 1.3) * 0.58, 0.05);
    }
  });

  return (
    <>
      <group ref={paper}>
        {/* إطار خلفي يعطي عمق */}
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[2.44, 3.14]} />
          <meshStandardMaterial color="#121c22" emissive="#7cffb2" emissiveIntensity={0.14} side={THREE.DoubleSide} />
        </mesh>
        {/* ورقة الـCV */}
        <mesh>
          <planeGeometry args={[2.3, 3.0]} />
          <meshStandardMaterial color="#f4f1e6" roughness={0.85} emissive="#e9e4d0" emissiveIntensity={0.08} side={THREE.DoubleSide} />
        </mesh>
        {/* صورة البروفايل والعنوان في أعلى الـCV */}
        <mesh position={[-0.68, 1.04, 0.015]}>
          <circleGeometry args={[0.24, 24]} />
          <meshStandardMaterial color="#7cffb2" emissive="#7cffb2" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0.24, 1.13, 0.015]}>
          <planeGeometry args={[1.15, 0.13]} />
          <meshStandardMaterial color="#2a323b" />
        </mesh>
        <mesh position={[0.14, 0.94, 0.015]}>
          <planeGeometry args={[0.95, 0.075]} />
          <meshStandardMaterial color="#7d8790" />
        </mesh>
        <mesh position={[0, 0.72, 0.015]}>
          <planeGeometry args={[1.86, 0.025]} />
          <meshStandardMaterial color="#c9c4b5" />
        </mesh>

        {/* سطور الـCV */}
        {CV_LINES.map((w, i) => {
          const isIssue = i === 2 || i === 5;
          return (
            <mesh
              key={i}
              ref={(el) => { lineRefs.current[i] = el; }}
              position={[-0.9 + (w * 1.75) / 2, 0.48 - i * 0.25, 0.015]}
            >
              <planeGeometry args={[w * 1.75, 0.085]} />
              <meshStandardMaterial
                color={isIssue ? "#ff6b6b" : "#8c9298"}
                emissive={isIssue ? "#ff4d4d" : "#000000"}
                emissiveIntensity={isIssue ? 0.35 : 0}
              />
            </mesh>
          );
        })}

        {/* شعاع الفحص الذكي */}
        <mesh ref={scanner} position={[0, 0, 0.03]}>
          <planeGeometry args={[2.5, 0.13]} />
          <meshBasicMaterial color="#ff6b6b" transparent opacity={0.42} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* القلم الأحمر بتفاصيله */}
      <group ref={pen} rotation={[0, 0, -0.7]}>
        <mesh position={[0, 0.62, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 1.05, 16]} />
          <meshStandardMaterial color="#e63946" roughness={0.3} emissive="#e63946" emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.092, 0.092, 0.08, 16]} />
          <meshStandardMaterial color="#ffd166" metalness={0.6} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.086, 0.082, 0.14, 16]} />
          <meshStandardMaterial color="#1f242c" roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.05, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.082, 0.2, 16]} />
          <meshStandardMaterial color="#2a2f38" roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.17, 0]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshBasicMaterial color="#ff6b6b" />
        </mesh>
      </group>

      {/* حلقة التقييم + مفتاح API (BYOK) */}
      <group ref={halo} position={[1.45, 0.96, 0.28]}>
        <mesh>
          <torusGeometry args={[0.42, 0.055, 12, 36]} />
          <meshStandardMaterial color="#ff6b6b" emissive="#ff6b6b" emissiveIntensity={0.55} />
        </mesh>
        <mesh ref={crystal}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.6} flatShading />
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
  const smoothPos = useRef(0);
  useFrame(({ clock }, delta) => {
    const m = hero.current;
    if (!m) return;
    const raw = stage.island !== null ? Math.min(1.999, stage.island) : Math.min(1.999, stage.progress * 2.4);
    smoothPos.current += (raw - smoothPos.current) * Math.min(1, delta * 6);
    const x = Math.max(0, Math.min(1.999, smoothPos.current));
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
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      mouse.current.x = nx;
      mouse.current.y = ny;
      stage.mx = nx;
      stage.my = ny;
      stage.mActive = true;
    };
    const leave = () => {
      stage.mActive = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerleave", leave);
    };
  }, []);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const narrow = size.width < 961;
    const center = stage.film === "board" || stage.film === "hire";
    const x = narrow || center ? 0 : (stage.rtl ? -1 : 1) * viewport.width * 0.23;
    const y = narrow ? viewport.height * 0.25 : stage.film === "intro" ? 0.2 : center ? 0 : 1.35;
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
  const [sprite, setSprite] = useState<THREE.CanvasTexture | null>(null);
  useEffect(() => {
    const tex = makeGlowSprite();
    setSprite(tex);
    return () => {
      tex.dispose();
    };
  }, []);

  return (
    <div className="bg3d" aria-hidden="true">
      <Canvas
        dpr={[1, small ? 1.25 : 1.75]}
        camera={{ fov: 45, position: [0, 0, 10] }}
        gl={{ antialias: !small, alpha: true }}
        frameloop={reduced ? "demand" : "always"}
        fallback={<div />}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[4, 6, 5]} intensity={1.35} />
        <DynamicLight />
        {sprite && <AmbientDust count={small ? 80 : 180} sprite={sprite} />}
        <Rig>
          {sprite && <Particles count={small ? 1100 : 2800} sprite={sprite} reduced={reduced} />}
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
