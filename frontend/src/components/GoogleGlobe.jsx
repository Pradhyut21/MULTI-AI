import React, { useRef, useEffect } from "react";

// Full vibrant 3D Earth-style globe with glowing arcs, city dots, and orbital rings
export default function GoogleGlobe({ size = 420 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const W = () => canvas.width;
    const H = () => canvas.height;
    const R = () => Math.min(W(), H()) * 0.36;       // globe radius
    const fov = 900;

    // ── Globe surface particles ────────────────────────────────────────────
    const COLORS = [
      "#60a5fa","#818cf8","#a78bfa","#34d399","#38bdf8",
      "#fb7185","#fbbf24","#f472b6","#4ade80","#c084fc"
    ];
    const particleCount = 320;
    const particles = Array.from({ length: particleCount }, (_, i) => {
      const phi   = Math.acos(1 - 2 * (i / particleCount));
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1;
      return {
        bx: r * Math.sin(phi) * Math.cos(theta),
        by: r * Math.sin(phi) * Math.sin(theta),
        bz: r * Math.cos(phi),
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.sin(phi) * Math.sin(theta),
        z: r * Math.cos(phi),
        color: COLORS[i % COLORS.length],
        size: 0.008 + Math.random() * 0.012,
        glow: Math.random() > 0.75,
      };
    });

    // ── City / hotspot dots (large glowing) ───────────────────────────────
    const cities = [
      { lat:  51.5,  lon:   0,   label: "London",    color: "#38bdf8" },
      { lat:  40.7,  lon: -74,   label: "New York",  color: "#f472b6" },
      { lat:  35.7,  lon: 140,   label: "Tokyo",     color: "#fbbf24" },
      { lat: -33.9,  lon: 151,   label: "Sydney",    color: "#4ade80" },
      { lat:  19.1,  lon:  72.9, label: "Mumbai",    color: "#c084fc" },
      { lat:  55.8,  lon:  37.6, label: "Moscow",    color: "#60a5fa" },
      { lat:  1.3,   lon: 103.8, label: "Singapore", color: "#fb7185" },
      { lat: -23.5,  lon: -46.6, label: "São Paulo", color: "#34d399" },
      { lat:  30.0,  lon:  31.2, label: "Cairo",     color: "#fbbf24" },
      { lat:  37.6,  lon: -122,  label: "SF",        color: "#818cf8" },
    ].map(c => {
      const phi   = (90 - c.lat) * (Math.PI / 180);
      const theta = (c.lon + 180) * (Math.PI / 180);
      return {
        ...c,
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
        pulse: Math.random() * Math.PI * 2,
      };
    });

    // ── Orbital rings ─────────────────────────────────────────────────────
    const makeRing = (tiltX, tiltZ, col, speed) => {
      const pts = Array.from({ length: 140 }, (_, i) => {
        const a = (i / 140) * Math.PI * 2;
        const x = Math.cos(a);
        const y = Math.sin(a) * Math.cos(tiltX);
        const z = Math.sin(a) * Math.sin(tiltZ);
        return { x, y, z, color: col };
      });
      return { pts, speed, angle: 0 };
    };

    const rings = [
      makeRing(0.45, 0.0,  "#818cf8", 0.006),
      makeRing(-0.3, 1.2,  "#38bdf8", 0.009),
      makeRing(1.1,  -0.5, "#f472b6", 0.007),
    ];

    // ── Data arc (curved line between two city dots) ──────────────────────
    const arcs = [
      [0, 6], [1, 4], [2, 7], [3, 9], [5, 8]
    ].map(([a, b]) => ({ a, b, t: Math.random(), speed: 0.005 + Math.random() * 0.008 }));

    // ── Rotation state ────────────────────────────────────────────────────
    let rotY = 0;
    let rotX = 0.18;

    // ── 3D rotate helpers ─────────────────────────────────────────────────
    const rotateY = (x, y, z, a) => ({
      x: x * Math.cos(a) + z * Math.sin(a),
      y,
      z: -x * Math.sin(a) + z * Math.cos(a),
    });
    const rotateX = (x, y, z, a) => ({
      x,
      y: y * Math.cos(a) - z * Math.sin(a),
      z: y * Math.sin(a) + z * Math.cos(a),
    });
    const project = (x, y, z, r) => {
      const scale = fov / (fov + z * r);
      return {
        sx: W() / 2 + x * r * scale,
        sy: H() / 2 + y * r * scale,
        scale,
        depth: z,
      };
    };
    const applyRot = (x, y, z) => {
      const ry = rotateY(x, y, z, rotY);
      return rotateX(ry.x, ry.y, ry.z, rotX);
    };

    // ── Draw a lerped arc between two city positions ───────────────────────
    const drawArc = (arc, r) => {
      const ca = cities[arc.a], cb = cities[arc.b];
      const steps = 40;
      ctx.beginPath();
      let first = true;
      for (let i = 0; i <= steps; i++) {
        const tt = i / steps;
        
        // Interpolate latitude and longitude angles instead of 3D vectors
        // This ensures the path follows the sphere curvature instead of cutting through
        const lat = ca.lat + (cb.lat - ca.lat) * tt;
        const lon = ca.lon + (cb.lon - ca.lon) * tt;
        
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        
        // Base coordinate on sphere surface
        const mx = Math.sin(phi) * Math.cos(theta);
        const my = Math.cos(phi);
        const mz = Math.sin(phi) * Math.sin(theta);
        
        // Add height arc rise (20% maximum altitude)
        const rise = 1 + 0.20 * Math.sin(tt * Math.PI);
        const wx = mx * rise;
        const wy = my * rise;
        const wz = mz * rise;
        
        const rot = applyRot(wx, wy, wz);
        
        // Depth cull: break path if it goes behind the globe
        if (rot.z < -0.2) {
          first = true;
          continue;
        }
        
        const { sx, sy } = project(rot.x, rot.y, rot.z, r);
        if (first) { ctx.moveTo(sx, sy); first = false; }
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = `rgba(251,191,36,${0.25 + arc.t * 0.35})`;
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 6;
      ctx.shadowColor = "#fbbf24";
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Traveling packet dot
      const tt = arc.t;
      const lat = ca.lat + (cb.lat - ca.lat) * tt;
      const lon = ca.lon + (cb.lon - ca.lon) * tt;
      const phi = (90 - lat) * (Math.PI / 180);
      const theta = (lon + 180) * (Math.PI / 180);
      const mx = Math.sin(phi) * Math.cos(theta);
      const my = Math.cos(phi);
      const mz = Math.sin(phi) * Math.sin(theta);
      const rise = 1 + 0.20 * Math.sin(tt * Math.PI);
      const rot = applyRot(mx * rise, my * rise, mz * rise);
      
      if (rot.z >= -0.2) {
        const { sx, sy } = project(rot.x, rot.y, rot.z, r);
        ctx.beginPath();
        ctx.arc(sx, sy, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fbbf24";
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#fbbf24";
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      arc.t = (arc.t + arc.speed) % 1;
    };

    const render = (ts = 0) => {
      ctx.clearRect(0, 0, W(), H());
      const r = R();
      rotY += 0.003;

      // ── Glowing outer halo ──────────────────────────────────────────────
      const grad = ctx.createRadialGradient(W() / 2, H() / 2, r * 0.7, W() / 2, H() / 2, r * 1.35);
      grad.addColorStop(0, "rgba(99,102,241,0.08)");
      grad.addColorStop(0.5, "rgba(139,92,246,0.05)");
      grad.addColorStop(1, "rgba(59,130,246,0)");
      ctx.beginPath();
      ctx.arc(W() / 2, H() / 2, r * 1.35, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // ── Globe base sphere (dark translucent) ────────────────────────────
      const sphereGrad = ctx.createRadialGradient(W()/2 - r*0.25, H()/2 - r*0.25, r*0.1, W()/2, H()/2, r);
      sphereGrad.addColorStop(0, "rgba(30,41,59,0.85)");
      sphereGrad.addColorStop(1, "rgba(15,23,42,0.95)");
      ctx.beginPath();
      ctx.arc(W() / 2, H() / 2, r, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // ── Orbital rings ───────────────────────────────────────────────────
      rings.forEach(ring => {
        ring.angle += ring.speed;
        const cosA = Math.cos(ring.angle), sinA = Math.sin(ring.angle);
        const rotPts = ring.pts.map(p => {
          const rx = p.x * cosA - p.z * sinA;
          const rz = p.x * sinA + p.z * cosA;
          return applyRot(rx, p.y, rz);
        });
        
        ctx.beginPath();
        let first = true;
        rotPts.forEach(rp => {
          const { sx, sy } = project(rp.x, rp.y, rp.z, r * 1.4);
          if (first) { ctx.moveTo(sx, sy); first = false; }
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.strokeStyle = ring.pts[0].color + "44";
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 8;
        ctx.shadowColor = ring.pts[0].color;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });

      // ── Surface particles ────────────────────────────────────────────────
      const sorted = particles.map(p => {
        const rot = applyRot(p.x, p.y, p.z);
        return { ...p, rot, depth: rot.z };
      }).sort((a, b) => a.depth - b.depth);

      sorted.forEach(p => {
        if (p.rot.z < -0.05) return; // cull back hemisphere
        const { sx, sy, scale } = project(p.rot.x, p.rot.y, p.rot.z, r);
        const pr = Math.max(1, p.size * r * scale * 1.5);
        const alpha = 0.3 + p.rot.z * 0.7;
        ctx.beginPath();
        ctx.arc(sx, sy, pr, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        if (p.glow) {
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.color;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      });

      // ── Data arcs ────────────────────────────────────────────────────────
      arcs.forEach(arc => drawArc(arc, r));

      // ── City hotspot dots ────────────────────────────────────────────────
      cities.forEach(c => {
        const rot = applyRot(c.x, c.y, c.z);
        if (rot.z < 0) return;
        const { sx, sy, scale } = project(rot.x, rot.y, rot.z, r);
        c.pulse += 0.04;
        const pulseFactor = 0.7 + 0.3 * Math.sin(c.pulse);

        // Outer ring pulse
        ctx.beginPath();
        ctx.arc(sx, sy, 8 * scale * pulseFactor, 0, Math.PI * 2);
        ctx.strokeStyle = c.color + "55";
        ctx.lineWidth = 1;
        ctx.stroke();

        // Inner dot
        ctx.beginPath();
        ctx.arc(sx, sy, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = c.color;
        ctx.shadowBlur = 14;
        ctx.shadowColor = c.color;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // ── Centre emblem ────────────────────────────────────────────────────
      const cx = W() / 2, cy = H() / 2;
      ctx.save();
      ctx.translate(cx, cy);
      const gr = r * 0.14;
      const lw = r * 0.035;

      const segs = [
        { start: Math.PI * 1.25, end: Math.PI * 1.75, color: "#ef4444" },
        { start: Math.PI * 0.75, end: Math.PI * 1.25, color: "#fbbf24" },
        { start: Math.PI * 0.25, end: Math.PI * 0.75, color: "#22c55e" },
        { start: Math.PI * 1.75, end: Math.PI * 2.25, color: "#60a5fa" },
      ];
      segs.forEach(({ start, end, color }) => {
        ctx.beginPath();
        ctx.arc(0, 0, gr, start, end);
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.shadowBlur = 16;
        ctx.shadowColor = color;
        ctx.stroke();
      });
      // cross-bar (G shape)
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(gr, 0);
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = lw;
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#60a5fa";
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();

      // ── Bottom label ─────────────────────────────────────────────────────
      ctx.font = `bold ${Math.max(9, r * 0.07)}px 'Inter',sans-serif`;
      ctx.fillStyle = "rgba(148,163,184,0.6)";
      ctx.textAlign = "center";
      ctx.letterSpacing = "0.12em";
      ctx.fillText("AETHERIS · GLOBAL OPERATIONS", W() / 2, H() / 2 + r + 22);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", display: "block" }}
      />
    </div>
  );
}
