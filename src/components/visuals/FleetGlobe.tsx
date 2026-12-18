"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { Material, Mesh } from "three";
import { FleetLattice } from "@/components/visuals/FleetLattice";

/**
 * The hero object, in real 3D: a dot-matrix earth, a control plane at Gurugram,
 * and command channels arcing out to devices, each carrying a travelling pulse.
 *
 * Everything is generated: the land dots come from public-domain Natural Earth
 * outlines (public/data/land-dots.json, built by a script), and every surface is
 * a shader. three.js is imported lazily, so the hero copy paints first. Rendering
 * pauses off screen; reduced motion gets one still frame; no WebGL falls back to
 * the 2D canvas lattice.
 */

// Device sites. Decorative: they make the fleet read as a fleet, not a claim.
const HUB = { lat: 28.46, lon: 77.03 };
const SITES: Array<{ lat: number; lon: number }> = [
  { lat: 19.07, lon: 72.88 },
  { lat: 12.97, lon: 77.59 },
  { lat: 22.57, lon: 88.36 },
  { lat: 17.38, lon: 78.48 },
  { lat: 26.91, lon: 75.79 },
  { lat: 30.73, lon: 76.78 },
  { lat: 25.2, lon: 55.27 },
  { lat: 1.35, lon: 103.82 },
  { lat: 51.5, lon: -0.12 },
  { lat: 50.11, lon: 8.68 },
  { lat: 40.71, lon: -74.0 },
  { lat: 37.77, lon: -122.42 },
  { lat: 35.68, lon: 139.69 },
  { lat: -33.87, lon: 151.21 },
  { lat: 13.75, lon: 100.5 },
  { lat: 24.71, lon: 46.68 },
  { lat: -1.29, lon: 36.82 },
  { lat: 52.52, lon: 13.4 },
];

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function FleetGlobe({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!webglAvailable()) {
      setFallback(true);
      return;
    }

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [THREE, { EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }, dots] =
        await Promise.all([
          import("three"),
          import("three/examples/jsm/postprocessing/EffectComposer.js"),
          import("three/examples/jsm/postprocessing/RenderPass.js"),
          import("three/examples/jsm/postprocessing/UnrealBloomPass.js"),
          import("three/examples/jsm/postprocessing/OutputPass.js"),
          fetch("/data/land-dots.json").then((r) => r.json() as Promise<number[]>),
        ]);
      if (disposed) return;

      const R = 1;
      const toVec = (lat: number, lon: number, r = R) => {
        const phi = ((90 - lat) * Math.PI) / 180;
        const theta = ((lon + 180) * Math.PI) / 180;
        return new THREE.Vector3(
          -r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(theta)
        );
      };

      // ---- Renderer, scene, camera ------------------------------------------
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setClearColor(0x000000, 0);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      host.appendChild(renderer.domElement);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, 0.35, 5.7);
      camera.lookAt(0, 0, 0);

      const world = new THREE.Group(); // tilt + parallax
      const globe = new THREE.Group(); // spin
      world.add(globe);
      world.rotation.z = 0.32;
      world.rotation.x = 0.18;
      scene.add(world);

      // Face India toward the camera at rest.
      const hubVec = toVec(HUB.lat, HUB.lon);
      const baseSpin = Math.atan2(-hubVec.x, hubVec.z) - 0.35;
      globe.rotation.y = baseSpin;

      // ---- Core sphere: near-black with a cool fresnel rim ------------------
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(R * 0.995, 96, 96),
        new THREE.ShaderMaterial({
          uniforms: {},
          vertexShader: /* glsl */ `
            varying vec3 vN; varying vec3 vV;
            void main(){
              vec4 mv = modelViewMatrix * vec4(position,1.);
              vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: /* glsl */ `
            varying vec3 vN; varying vec3 vV;
            void main(){
              float f = pow(1. - max(dot(vN, vV), 0.), 5.5);
              vec3 base = vec3(0.008, 0.010, 0.022);
              vec3 rim = mix(vec3(0.15,0.3,0.95), vec3(0.55,0.35,1.0), f);
              // A soft key light from upper left, so the sphere has form.
              float key = max(dot(vN, normalize(vec3(-0.6,0.5,0.6))), 0.);
              gl_FragColor = vec4(base + base*key*3.0 + rim*f*0.75, 1.);
            }`,
        })
      );
      globe.add(core);

      // ---- Atmosphere: back-face additive halo ------------------------------
      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.16, 64, 64),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: /* glsl */ `
            varying vec3 vN; varying vec3 vV;
            void main(){
              vec4 mv = modelViewMatrix * vec4(position,1.);
              vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: /* glsl */ `
            varying vec3 vN; varying vec3 vV;
            void main(){
              float i = pow(clamp(0.66 + dot(vN, vV), 0., 1.), 7.0);
              vec3 c = mix(vec3(0.2,0.42,1.0), vec3(0.6,0.4,1.0), 0.35);
              gl_FragColor = vec4(c * i * 0.9, i);
            }`,
        })
      );
      world.add(atmosphere);

      // ---- Land dots ---------------------------------------------------------
      const count = dots.length / 2;
      const dotPos = new Float32Array(count * 3);
      const dotSeed = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        const v = toVec(dots[i * 2], dots[i * 2 + 1], R * 1.002);
        dotPos.set([v.x, v.y, v.z], i * 3);
        dotSeed[i] = Math.random();
      }
      const dotGeo = new THREE.BufferGeometry();
      dotGeo.setAttribute("position", new THREE.BufferAttribute(dotPos, 3));
      dotGeo.setAttribute("seed", new THREE.BufferAttribute(dotSeed, 1));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const dotMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uHub: { value: hubVec.clone() },
          uSize: { value: 2.3 * dpr },
        },
        vertexShader: /* glsl */ `
          attribute float seed;
          uniform float uTime; uniform vec3 uHub; uniform float uSize;
          varying float vA; varying vec3 vC;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.);
            vec3 n = normalize(normalMatrix * normalize(position));
            float facing = dot(n, normalize(-mv.xyz));
            // Light falls off toward the limb; the far side is dropped.
            vA = smoothstep(-0.05, 0.45, facing);
            float tw = 0.75 + 0.25 * sin(uTime * 1.3 + seed * 40.);
            // Warmth near the control plane, cool blue elsewhere.
            float near = smoothstep(0.55, 0.98, dot(normalize(position), normalize(uHub)));
            vC = mix(vec3(0.55,0.68,1.0), vec3(1.0,0.66,0.38), near) * tw * 0.95;
            gl_PointSize = uSize * (0.75 + 0.5*seed) * (3.6 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vA; varying vec3 vC;
          void main(){
            vec2 d = gl_PointCoord - 0.5;
            float r = dot(d,d);
            if (r > 0.25) discard;
            float soft = smoothstep(0.25, 0.05, r);
            gl_FragColor = vec4(vC, vA * soft);
          }`,
      });
      globe.add(new THREE.Points(dotGeo, dotMat));

      // ---- Command channels: arcs with travelling pulses -------------------
      const arcMats: InstanceType<typeof THREE.ShaderMaterial>[] = [];
      const arcVertex = /* glsl */ `
        varying float vU;
        void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
      const arcFragment = /* glsl */ `
        uniform float uTime; uniform float uPhase; uniform float uSpeed;
        varying float vU;
        void main(){
          float head = fract(uTime * uSpeed + uPhase);
          float d = vU - head;
          float trail = smoothstep(-0.32, 0.0, d) * (1. - smoothstep(0.0, 0.015, d));
          float baseA = 0.32 * smoothstep(0., 0.06, vU) * (1. - smoothstep(0.94, 1., vU));
          vec3 cool = vec3(0.35,0.55,1.0);
          vec3 hot = vec3(1.0,0.6,0.28);
          vec3 c = cool * baseA + hot * trail * 2.4;
          gl_FragColor = vec4(c, max(baseA, trail));
        }`;
      SITES.forEach((site, i) => {
        const a = hubVec.clone();
        const b = toVec(site.lat, site.lon);
        const dist = a.angleTo(b);
        const lift = 1 + 0.12 + dist * 0.22;
        const mid = a.clone().add(b).normalize().multiplyScalar(lift);
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const mat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uPhase: { value: (i * 0.137) % 1 },
            uSpeed: { value: 0.18 + ((i * 7) % 5) * 0.03 },
          },
          vertexShader: arcVertex,
          fragmentShader: arcFragment,
        });
        arcMats.push(mat);
        globe.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.0032, 6, false), mat));
      });

      // ---- Device nodes and the control plane --------------------------------
      const nodeMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute float seed; attribute float hub;
          uniform float uTime; varying float vHub; varying float vPulse; varying float vA;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.);
            vec3 n = normalize(normalMatrix * normalize(position));
            vA = smoothstep(-0.1, 0.3, dot(n, normalize(-mv.xyz)));
            vHub = hub; vPulse = 0.5 + 0.5*sin(uTime*2.2 + seed*6.28);
            gl_PointSize = (hub > 0.5 ? 46. : 20. + 8.*vPulse) * (3.6 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vHub; varying float vPulse; varying float vA;
          void main(){
            vec2 d = gl_PointCoord - 0.5; float r = length(d);
            float core = smoothstep(0.12, 0.0, r);
            float halo = smoothstep(0.5, 0.0, r) * 0.35;
            float ring = smoothstep(0.03, 0.0, abs(r - (0.18 + 0.25*vPulse))) * (1.-vPulse) * 0.8;
            vec3 c = vHub > 0.5 ? vec3(1.0,0.72,0.42) : vec3(0.55,0.75,1.0);
            gl_FragColor = vec4(c * (core*2.2 + halo + ring), (core+halo+ring) * vA);
          }`,
      });
      const nodeGeo = new THREE.BufferGeometry();
      const nodePos: number[] = [];
      const nodeSeed: number[] = [];
      const nodeHub: number[] = [];
      [HUB, ...SITES].forEach((s, i) => {
        const v = toVec(s.lat, s.lon, R * 1.006);
        nodePos.push(v.x, v.y, v.z);
        nodeSeed.push(Math.random());
        nodeHub.push(i === 0 ? 1 : 0);
      });
      nodeGeo.setAttribute("position", new THREE.Float32BufferAttribute(nodePos, 3));
      nodeGeo.setAttribute("seed", new THREE.Float32BufferAttribute(nodeSeed, 1));
      nodeGeo.setAttribute("hub", new THREE.Float32BufferAttribute(nodeHub, 1));
      globe.add(new THREE.Points(nodeGeo, nodeMat));

      // ---- Orbit ring with a satellite --------------------------------------
      const orbit = new THREE.Group();
      orbit.rotation.set(1.15, 0.2, 0.5);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x6d8cff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false });
      orbit.add(new THREE.Mesh(new THREE.TorusGeometry(R * 1.42, 0.0016, 6, 256), ringMat));
      const sat = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 12, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.4, 0.8) })
      );
      orbit.add(sat);
      world.add(orbit);

      // ---- Post: bloom -------------------------------------------------------
      const composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.35, 0.42);
      composer.addPass(bloom);
      composer.addPass(new OutputPass());

      // ---- Sizing, interaction, loop ------------------------------------------
      function resize() {
        if (!host) return;
        const w = Math.max(1, host.clientWidth);
        const h = Math.max(1, host.clientHeight);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
        bloom.setSize(w * dpr, h * dpr);
        camera.aspect = w / h;
        // Keep the whole globe in frame on tall, narrow screens.
        camera.position.z = camera.aspect < 0.9 ? 5.7 / Math.max(camera.aspect, 0.55) * 0.9 : 5.7;
        camera.updateProjectionMatrix();
      }

      let tx = 0, ty = 0, px = 0, py = 0;
      const onMove = (e: PointerEvent) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 0.35;
        ty = (e.clientY / window.innerHeight - 0.5) * 0.22;
      };
      let scrollK = 0;
      const onScroll = () => {
        scrollK = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
      };

      let frame = 0;
      let visible = true;
      const t0 = performance.now();

      function render(now: number) {
        const t = reduced ? 6 : (now - t0) / 1000;
        px += (tx - px) * 0.04;
        py += (ty - py) * 0.04;
        globe.rotation.y = baseSpin + t * 0.045 + scrollK * 0.6;
        world.rotation.y = px;
        world.rotation.x = 0.18 + py;
        camera.position.y = 0.35 - scrollK * 0.4;
        camera.lookAt(0, -0.28, 0);
        dotMat.uniforms.uTime.value = t;
        nodeMat.uniforms.uTime.value = t;
        arcMats.forEach((m) => (m.uniforms.uTime.value = t));
        const sa = t * 0.35;
        sat.position.set(Math.cos(sa) * R * 1.42, Math.sin(sa) * R * 1.42, 0);
                composer.render();
        if (!reduced && visible && !disposed) frame = requestAnimationFrame(render);
      }

      resize();
      onScroll();
      render(performance.now());
      setReady(true);

      const ro = new ResizeObserver(() => {
        resize();
        if (reduced) render(performance.now());
      });
      ro.observe(host);
      const io = new IntersectionObserver(([entry]) => {
        const was = visible;
        visible = entry.isIntersecting;
        if (visible && !was && !reduced) {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(render);
        }
      });
      io.observe(host);
      if (!reduced) {
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
      }

      cleanup = () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        scene.traverse((o) => {
          const m = o as Mesh;
          m.geometry?.dispose();
          const mat = m.material as Material | Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
          else mat?.dispose();
        });
        composer.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => {
      if (!disposed) setFallback(true);
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduced]);

  if (fallback) return <FleetLattice className={className} />;

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ opacity: ready ? 1 : 0, transition: "opacity 1.2s ease" }}
      role="img"
      aria-label="A dot-matrix globe with a control plane in Gurugram sending command pulses along arcs to devices around the world."
    />
  );
}
