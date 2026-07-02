import React, { useRef, useEffect } from "react";

export default function ThreeBrain({ activeAgent }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    // Particle nodes definition (representing parts of the AI Brain / Knowledge Graph)
    const nodeCount = 45;
    const particles = [];
    const connections = [];

    // Brain structure: cluster points closer to the center, in two hemispheres
    for (let i = 0; i < nodeCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      
      const hemisphere = Math.random() > 0.5 ? 1 : -1;
      const r = (50 + Math.random() * 80) * (0.8 + Math.cos(theta) * 0.2);
      
      particles.push({
        x3d: r * Math.sin(phi) * Math.cos(theta) + (hemisphere * 20),
        y3d: r * Math.sin(phi) * Math.sin(theta) * 0.7, // Flattened slightly
        z3d: r * Math.cos(phi),
        baseX: r * Math.sin(phi) * Math.cos(theta) + (hemisphere * 20),
        baseY: r * Math.sin(phi) * Math.sin(theta) * 0.7,
        baseZ: r * Math.cos(phi),
        pulse: Math.random() * Math.PI * 2,
        speed: 0.02 + Math.random() * 0.03,
        size: 2 + Math.random() * 3,
        // Espresso brown or Teal particle colors
        color: hemisphere > 0 ? "rgba(90, 58, 36, " : "rgba(31, 92, 78, "
      });
    }

    // Connect close particles in 3D space
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x3d - particles[j].x3d;
        const dy = particles[i].y3d - particles[j].y3d;
        const dz = particles[i].z3d - particles[j].z3d;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        if (dist < 85) {
          connections.push({ i, j, dist });
        }
      }
    }

    // Active communication pulses traveling along connection paths
    const activePulses = [];
    const triggerPulse = () => {
      if (connections.length === 0) return;
      const conn = connections[Math.floor(Math.random() * connections.length)];
      activePulses.push({
        conn,
        progress: 0,
        speed: 0.03 + Math.random() * 0.04
      });
    };

    let angleX = 0.005;
    let angleY = 0.008;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      // Light mode canvas warm background
      const bgGlow = ctx.createRadialGradient(width/2, height/2, 50, width/2, height/2, width/2);
      bgGlow.addColorStop(0, "rgba(253, 253, 251, 0.95)");
      bgGlow.addColorStop(1, "rgba(247, 247, 244, 0.98)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);
      
      // Rotate points in 3D
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      particles.forEach((p) => {
        let x1 = p.x3d * cosY - p.z3d * sinY;
        let z1 = p.z3d * cosY + p.x3d * sinY;
        let y2 = p.y3d * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.y3d * sinX;
        p.x3d = x1;
        p.y3d = y2;
        p.z3d = z2;
        p.pulse += p.speed;
        const breath = Math.sin(p.pulse) * 2;
        p.x3d += (p.x3d / 100) * breath * 0.08;
        p.y3d += (p.y3d / 100) * breath * 0.08;
      });

      // Sort by Z depth
      const sortedNodes = particles
        .map((p, idx) => ({ p, idx }))
        .sort((a, b) => b.p.z3d - a.p.z3d);

      const fov = 350;
      const cx = width / 2;
      const cy = height / 2;

      if (Math.random() < 0.15 && activePulses.length < 20) {
        triggerPulse();
      }

      // Draw connections
      connections.forEach((conn) => {
        const p1 = particles[conn.i];
        const p2 = particles[conn.j];
        const scale1 = fov / (fov + p1.z3d);
        const scale2 = fov / (fov + p2.z3d);
        const x1_2d = cx + p1.x3d * scale1;
        const y1_2d = cy + p1.y3d * scale1;
        const x2_2d = cx + p2.x3d * scale2;
        const y2_2d = cy + p2.y3d * scale2;
        
        const depthAvg = (p1.z3d + p2.z3d) / 2;
        const alpha = Math.max(0.08, Math.min(0.4, (fov - depthAvg) / (fov * 1.5)));
        
        const isGlowing = activeAgent && activeAgent !== "idle";
        ctx.beginPath();
        ctx.moveTo(x1_2d, y1_2d);
        ctx.lineTo(x2_2d, y2_2d);
        
        // Light theme connection line color
        ctx.strokeStyle = isGlowing
          ? `rgba(90, 58, 36, ${alpha * 1.6})`  // espresso glow
          : `rgba(156, 138, 120, ${alpha})`;    // ink faint
        ctx.lineWidth = isGlowing ? 1.5 : 0.8;
        ctx.stroke();
      });

      // Update and draw active pulses
      for (let i = activePulses.length - 1; i >= 0; i--) {
        const pulse = activePulses[i];
        pulse.progress += pulse.speed;
        
        if (pulse.progress >= 1) {
          activePulses.splice(i, 1);
          continue;
        }
        
        const p1 = particles[pulse.conn.i];
        const p2 = particles[pulse.conn.j];
        const scale1 = fov / (fov + p1.z3d);
        const scale2 = fov / (fov + p2.z3d);
        const x1_2d = cx + p1.x3d * scale1;
        const y1_2d = cy + p1.y3d * scale1;
        const x2_2d = cx + p2.x3d * scale2;
        const y2_2d = cy + p2.y3d * scale2;
        
        const pulseX = x1_2d + (x2_2d - x1_2d) * pulse.progress;
        const pulseY = y1_2d + (y2_2d - y1_2d) * pulse.progress;
        const depthAvg = (p1.z3d + p2.z3d) / 2;
        const size = Math.max(1, Math.min(3, 2 * (fov / (fov + depthAvg))));
        
        ctx.beginPath();
        ctx.arc(pulseX, pulseY, size * 1.5, 0, Math.PI * 2);
        
        // Light mode pulse (espresso/brass/teal)
        ctx.fillStyle = activeAgent && activeAgent !== "idle"
          ? "rgba(31, 92, 78, 0.95)"   // teal pulse
          : "rgba(176, 141, 87, 0.95)"; // brass pulse
        ctx.shadowBlur = 4;
        ctx.shadowColor = activeAgent && activeAgent !== "idle" ? "#1F5C4E" : "#B08D57";
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Draw particle nodes
      sortedNodes.forEach(({ p }) => {
        const scale = fov / (fov + p.z3d);
        const x_2d = cx + p.x3d * scale;
        const y_2d = cy + p.y3d * scale;
        const radius = Math.max(1.5, p.size * scale);
        const alpha = Math.max(0.15, Math.min(0.85, (fov - p.z3d) / (fov * 1.1)));
        
        ctx.beginPath();
        ctx.arc(x_2d, y_2d, radius, 0, Math.PI * 2);
        
        if (activeAgent && activeAgent !== "idle") {
          ctx.fillStyle = `rgba(90, 58, 36, ${alpha})`;
          ctx.shadowBlur = radius;
          ctx.shadowColor = "#5A3A24";
        } else {
          ctx.fillStyle = p.color + alpha + ")";
        }
        
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // AI central core
      ctx.beginPath();
      ctx.arc(cx, cy, 24 + Math.sin(Date.now() / 400) * 3, 0, Math.PI * 2);
      const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 28);
      
      if (activeAgent && activeAgent !== "idle") {
        coreGrad.addColorStop(0, "rgba(90, 58, 36, 0.65)"); // espresso
        coreGrad.addColorStop(0.5, "rgba(90, 58, 36, 0.15)");
        coreGrad.addColorStop(1, "rgba(90, 58, 36, 0)");
      } else {
        coreGrad.addColorStop(0, "rgba(31, 92, 78, 0.55)");  // teal
        coreGrad.addColorStop(0.5, "rgba(31, 92, 78, 0.1)");
        coreGrad.addColorStop(1, "rgba(31, 92, 78, 0)");
      }
      ctx.fillStyle = coreGrad;
      ctx.fill();

      angleX = 0.0005;
      angleY = 0.001;

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [activeAgent]);

  return (
    <div className="relative w-full h-full min-h-[300px] overflow-hidden rounded-2xl border border-black/10 bg-white/40 backdrop-blur-md shadow-sm">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      <div className="absolute bottom-4 left-4 flex flex-col pointer-events-none z-10">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${activeAgent && activeAgent !== "idle" ? "bg-espresso animate-pulse" : "bg-teal-600 animate-ping"}`} />
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5E4A3B]">
            {activeAgent && activeAgent !== "idle" ? `Node Active: ${activeAgent}` : "Orchestrator Standby"}
          </span>
        </div>
      </div>
      <div className="absolute top-4 right-4 text-[9px] font-bold text-teal-800 pointer-events-none bg-teal-50 border border-teal-200/50 px-2 py-0.5 rounded uppercase tracking-wider">
        NVIDIA NIM ACTIVE
      </div>
    </div>
  );
}
