"use client";

// -----------------------------------------------------------
// خلفية نقط ثلاثية الأبعاد (React Three Fiber)
// النقط بتتهرب من الماوس وبترجع لبلاصتها — وبيومض أحمر
// مع لحظة ختم الـGuardrail (window event: "guardrail:slam")
// -----------------------------------------------------------

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";

const GREEN = new THREE.Color("#9dff3c");
const RED = new THREE.Color("#ff3b30");

// تجميع أهداف: نرسم وش توكن على canvas ونقطّعه لنقاط
function sampleTokenShape(n: number): Float32Array {
  const W = 120;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return new Float32Array(n * 3);

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(60, 62, 50, 56, 0, 0, Math.PI * 2);
  ctx.fill();

  // نقصّ الشاشة
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillRect(26, 32, 68, 56);

  // ونرجّع العينين والفم — «كائن بعينين»
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.ellipse(47, 54, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(73, 54, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(60, 72, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const img = ctx.getImageData(0, 0, W, H).data;
  const pairs: number[] = [];
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      if (img[(y * W + x) * 4 + 3] > 120) pairs.push(x, y);
    }
  }
  const total = pairs.length / 2;
  const out = new Float32Array(n * 3);
  if (total === 0) return out;

  // ترتيب عشوائي عشان التجميع يبان «بينفجر ويتجمّع»
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  for (let i = 0; i < n; i++) {
    const p = order[i % total] * 2;
    const x = pairs[p] + (Math.random() - 0.5) * 1.8;
    const y = pairs[p + 1] + (Math.random() - 0.5) * 1.8;
    out[i * 3] = (x / W - 0.5) * 8.8;
    out[i * 3 + 1] = ((H / 2 - y) / H) * 9.4 + 0.3;
    out[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
  }
  return out;
}

function useMouseRef() {
  const mouse = useRef({ x: 0, y: 0, active: false });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      mouse.current.x = (e.clientX / w) * 2 - 1;
      mouse.current.y = -((e.clientY / h) * 2 - 1);
      mouse.current.active = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return mouse;
}

function Dust() {
  const mouse = useMouseRef();
  const { size } = useThree();

  const count = useMemo(
    () => (typeof window !== "undefined" && window.innerWidth < 769 ? 520 : 1500),
    []
  );
  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const data = useMemo(() => {
    const home = new Float32Array(count * 3);
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const x = (Math.random() - 0.5) * 22;
      const y = (Math.random() - 0.5) * 13;
      const z = (Math.random() - 0.5) * 4 - 0.5;
      home[i3] = x;
      home[i3 + 1] = y;
      home[i3 + 2] = z;
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
      phase[i] = Math.random() * Math.PI * 2;
    }
    return { home, pos, vel, phase };
  }, [count]);

  const pointsRef = useRef<THREE.Points>(null);
  const colorRef = useRef(GREEN.clone());
  const flashRef = useRef(0);
  const morphRef = useRef<{ active: boolean; targets: Float32Array | null }>({
    active: false,
    targets: null,
  });

  useEffect(() => {
    const onFlash = () => {
      flashRef.current = 1;
    };
    const onMorphOn = () => {
      if (!morphRef.current.targets) {
        morphRef.current.targets = sampleTokenShape(count);
      }
      morphRef.current.active = true;
    };
    const onMorphOff = () => {
      morphRef.current.active = false;
    };
    window.addEventListener("guardrail:slam", onFlash);
    window.addEventListener("token:morph:on", onMorphOn);
    window.addEventListener("token:morph:off", onMorphOff);
    return () => {
      window.removeEventListener("guardrail:slam", onFlash);
      window.removeEventListener("token:morph:on", onMorphOn);
      window.removeEventListener("token:morph:off", onMorphOff);
    };
  }, [count]);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const geo = pts.geometry as THREE.BufferGeometry;
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // تحويل الماوس إلى إحداثيات العالم على مستوى z=0
    let mx = 0;
    let my = 0;
    const hasMouse = mouse.current.active;
    if (hasMouse) {
      const cam = state.camera as THREE.PerspectiveCamera;
      const dist = cam.position.z;
      const halfH = Math.tan((cam.fov * Math.PI) / 360) * dist;
      mx = mouse.current.x * halfH * (size.width / size.height);
      my = mouse.current.y * halfH;
    }

    const R = 2.1;
    const R2 = R * R;

    // وضع التجميع: النقط بتتجمّع في وش توكن
    const morph = morphRef.current;
    if (morph.active && morph.targets) {
      const k = 1 - Math.exp(-dt * 5.5);
      const tg = morph.targets;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        arr[i3] += (tg[i3] - arr[i3]) * k;
        arr[i3 + 1] += (tg[i3 + 1] - arr[i3 + 1]) * k;
        arr[i3 + 2] += (tg[i3 + 2] - arr[i3 + 2]) * k;
        data.vel[i3] = 0;
        data.vel[i3 + 1] = 0;
        data.vel[i3 + 2] = 0;
      }
      posAttr.needsUpdate = true;
    } else {

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      if (reduced) {
        arr[i3] = data.home[i3];
        arr[i3 + 1] = data.home[i3 + 1];
        arr[i3 + 2] = data.home[i3 + 2];
        continue;
      }

      // نزيف خفيف حول البلاصة
      const hx = data.home[i3] + Math.sin(t * 0.4 + data.phase[i]) * 0.35;
      const hy =
        data.home[i3 + 1] +
        Math.cos(t * 0.33 + data.phase[i] * 1.7) * 0.35 +
        Math.sin(t * 0.12) * 0.2;
      const hz = data.home[i3 + 2];

      let ax = (hx - arr[i3]) * 1.6;
      let ay = (hy - arr[i3 + 1]) * 1.6;
      let az = (hz - arr[i3 + 2]) * 1.6;

      // النقط بتهرب من الماوس
      if (hasMouse) {
        const dx = arr[i3] - mx;
        const dy = arr[i3 + 1] - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const f = ((R - d) / R) * 26;
          ax += (dx / d) * f;
          ay += (dy / d) * f;
        }
      }

      data.vel[i3] = (data.vel[i3] + ax * dt) * 0.9;
      data.vel[i3 + 1] = (data.vel[i3 + 1] + ay * dt) * 0.9;
      data.vel[i3 + 2] = (data.vel[i3 + 2] + az * dt) * 0.9;

      arr[i3] += data.vel[i3] * dt;
      arr[i3 + 1] += data.vel[i3 + 1] * dt;
      arr[i3 + 2] += data.vel[i3 + 2] * dt;
    }
    posAttr.needsUpdate = true;
    }

    // وميض أحمر عند ختم الـGuardrail
    if (flashRef.current > 0) {
      flashRef.current = Math.max(0, flashRef.current - dt * 2.2);
    }
    const target = flashRef.current > 0 ? RED : GREEN;
    colorRef.current.lerp(target, 0.15);
    (pts.material as THREE.PointsMaterial).color.copy(colorRef.current);
    (pts.material as THREE.PointsMaterial).opacity =
      0.55 + flashRef.current * 0.4;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        color={GREEN}
        transparent
        opacity={0.6}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  );
}

export default function Background3D() {
  return (
    <div className="bg3d" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 50, position: [0, 0, 10] }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        style={{ width: "100%", height: "100%" }}
      >
        <Dust />
      </Canvas>
    </div>
  );
}
