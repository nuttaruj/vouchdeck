"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export function KineticStage3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl =
      canvas.getContext("webgl2", { antialias: true, alpha: true }) ||
      canvas.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 2.1, 5.2);
    camera.lookAt(0, 0, 0);

    const planeGeo = new THREE.PlaneGeometry(14, 9, 28, 18);
    const pos = planeGeo.attributes.position;
    const baseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      baseZ[i] = pos.getZ(i);
    }

    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const mesh = new THREE.Mesh(planeGeo, wireMat);
    mesh.rotation.x = -Math.PI / 2.6;
    scene.add(mesh);

    const ptsMat = new THREE.PointsMaterial({
      color: 0x10b981,
      size: 0.04,
      transparent: true,
      opacity: 0.35,
    });
    const points = new THREE.Points(planeGeo, ptsMat);
    points.rotation.x = mesh.rotation.x;
    scene.add(points);

    const updateSize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 420;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 0.4;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 0.25;
    };
    window.addEventListener("pointermove", onPointerMove);

    let rafId = 0;
    let t = 0;
    const renderFrame = () => {
      if (!prefersReducedMotion) {
        t += 0.012;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          pos.setZ(
            i,
            baseZ[i] +
              Math.sin(x * 0.65 + t) * 0.22 +
              Math.cos(y * 0.75 + t * 0.8) * 0.18
          );
        }
        pos.needsUpdate = true;
      }

      camera.position.x += (pointerX - camera.position.x) * 0.05;
      camera.position.y += (2.1 - pointerY - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      planeGeo.dispose();
      wireMat.dispose();
      ptsMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Ambient radial glow */}
      <div className="absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.16),rgba(16,185,129,0.06)_45%,transparent_72%)] blur-2xl" />
      {!webglFailed && (
        <canvas ref={canvasRef} className="h-full w-full opacity-80" />
      )}
    </div>
  );
}
