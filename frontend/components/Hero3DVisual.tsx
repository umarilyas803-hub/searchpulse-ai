"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "./ThemeProvider";

interface NodePoint {
  x: number;
  y: number;
  z: number;
  label: string;
  color: string;
}

const AGENT_NODES: NodePoint[] = [
  { x: 0, y: -1, z: 0.2, label: "SEO Core", color: "#22D3EE" },
  { x: 0.95, y: -0.3, z: 0.3, label: "AEO Graph", color: "#8B5CF6" },
  { x: 0.6, y: 0.8, z: -0.2, label: "GEO / llms.txt", color: "#B8F34A" },
  { x: -0.6, y: 0.8, z: 0.4, label: "Bug Forensic", color: "#22D3EE" },
  { x: -0.95, y: -0.3, z: -0.3, label: "Rival Radar", color: "#8B5CF6" },
  { x: 0, y: 0.1, z: 0.95, label: "Critic Gate", color: "#B8F34A" },
];

export function Hero3DVisual() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();
  const [reducedMotion, setReducedMotion] = useState(false);
  const pointerRef = useRef({ rx: 0.25, ry: 0 });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      setReducedMotion(mq.matches);
      const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener("change", listener);
      return () => mq.removeEventListener("change", listener);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let angleY = 0.4;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.31;

      if (!reducedMotion) {
        angleY += 0.0055;
      }
      const rotY = angleY + pointerRef.current.ry;
      const rotX = pointerRef.current.rx;

      const project = (x: number, y: number, z: number) => {
        // Rotate Y
        const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
        const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
        // Rotate X
        const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
        const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);

        const fov = 3.2;
        const scale = fov / (fov + z2);
        return {
          px: cx + x1 * radius * scale,
          py: cy + y2 * radius * scale,
          z: z2,
          scale,
        };
      };

      // Wireframe latitude/longitude rings
      ctx.strokeStyle =
        theme === "dark" ? "rgba(34, 211, 238, 0.16)" : "rgba(8, 145, 178, 0.2)";
      ctx.lineWidth = 1;

      for (let lat = -0.6; lat <= 0.6; lat += 0.6) {
        ctx.beginPath();
        const rLat = Math.sqrt(Math.max(0, 1 - lat * lat));
        for (let i = 0; i <= 36; i++) {
          const theta = (i / 36) * Math.PI * 2;
          const p = project(Math.cos(theta) * rLat, lat, Math.sin(theta) * rLat);
          if (i === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();
      }

      const projectedNodes = AGENT_NODES.map((n) => ({
        ...n,
        ...project(n.x, n.y, n.z),
      }));

      // Connect agent nodes
      for (let i = 0; i < projectedNodes.length; i++) {
        for (let j = i + 1; j < projectedNodes.length; j++) {
          const a = projectedNodes[i];
          const b = projectedNodes[j];
          ctx.beginPath();
          ctx.moveTo(a.px, a.py);
          ctx.lineTo(b.px, b.py);
          ctx.strokeStyle =
            theme === "dark"
              ? "rgba(139, 92, 246, 0.26)"
              : "rgba(124, 58, 237, 0.22)";
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      // Sort back-to-front and draw glowing nodes
      projectedNodes
        .sort((a, b) => b.z - a.z)
        .forEach((n) => {
          const r = 5.5 * n.scale;
          ctx.beginPath();
          ctx.arc(n.px, n.py, r * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `${n.color}28`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(n.px, n.py, r, 0, Math.PI * 2);
          ctx.fillStyle = n.color;
          ctx.fill();

          ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
          ctx.fillStyle = theme === "dark" ? "#f1f5f9" : "#0f172a";
          ctx.fillText(n.label, n.px + r + 6, n.py + 4);
        });

      ctx.restore();
      if (!reducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [theme, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    pointerRef.current = { rx: 0.25 + ny * 0.7, ry: nx * 0.9 };
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className="relative w-full h-[300px] sm:h-[340px] rounded-3xl border sp-surface overflow-hidden shadow-2xl flex items-center justify-center"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 30% 25%, rgba(34,211,238,0.22), transparent 55%), radial-gradient(circle at 75% 75%, rgba(139,92,246,0.22), transparent 55%)",
        }}
      />
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D SearchPulse AI Agent Lattice"
        className="w-full h-full block"
      />
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] sp-text-muted">
        <span className="font-semibold">3D Agent Swarm Topology</span>
        <span>Move pointer to orbit · {reducedMotion ? "Reduced Motion" : "60 FPS"}</span>
      </div>
    </div>
  );
}