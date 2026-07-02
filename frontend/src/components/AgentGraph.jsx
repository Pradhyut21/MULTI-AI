import React, { useRef, useEffect } from "react";

export default function AgentGraph({ activeAgent, steps }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let animationFrameId;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    // Node configuration mapped to the "Espresso & Brass" palette
    const nodes = {
      supervisor: { label: "Supervisor Agent", x: 0, y: -25, color: "#5A3A24", desc: "Coordinates all agents" },
      planner: { label: "Planner Agent", x: -140, y: -100, color: "#5E4A3B", desc: "Formulates questions" },
      task_decomposer: { label: "Task Decomposer", x: -140, y: -20, color: "#9C8A78", desc: "Splits execution DAG" },
      knowledge: { label: "Knowledge (RAG)", x: -90, y: 80, color: "#1F5C4E", desc: "Query indexing & FAISS" },
      tool: { label: "Tool Agent", x: 90, y: 80, color: "#B08D57", desc: "External REST & DB" },
      workflow: { label: "Workflow Agent", x: 140, y: -20, color: "#5A3A24", desc: "Task sequencing" },
      decision: { label: "Decision Agent", x: 140, y: -100, color: "#B08D57", desc: "Confidence check" },
      human_approval: { label: "Approval Gate", x: 0, y: 130, color: "#B08D57", desc: "Human in the Loop" },
      reporting: { label: "Reporting Agent", x: 0, y: -130, color: "#3F6212", desc: "Executive briefings" }
    };

    // Connections
    const links = [
      { from: "supervisor", to: "planner" },
      { from: "planner", to: "task_decomposer" },
      { from: "task_decomposer", to: "workflow" },
      { from: "workflow", to: "knowledge" },
      { from: "workflow", to: "tool" },
      { from: "workflow", to: "decision" },
      { from: "decision", to: "human_approval" },
      { from: "decision", to: "reporting" },
      { from: "human_approval", to: "workflow" }
    ];

    const particles = [];
    const triggerFlow = (fromNode, toNode, color) => {
      particles.push({
        from: fromNode,
        to: toNode,
        progress: 0,
        speed: 0.025 + Math.random() * 0.02,
        color: color || "#5A3A24"
      });
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      
      const cx = width / 2;
      const cy = height / 2;

      // Draw canvas background
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.fillRect(0, 0, width, height);

      // Draw connection wires
      links.forEach((link) => {
        const from = nodes[link.from];
        const to = nodes[link.to];
        const fx = cx + from.x;
        const fy = cy + from.y;
        const tx = cx + to.x;
        const ty = cy + to.y;

        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        
        const isFromActive = activeAgent === link.from;
        const isToActive = activeAgent === link.to;
        
        ctx.strokeStyle = isFromActive || isToActive
          ? "rgba(90, 58, 36, 0.35)" // warm espresso stroke
          : "rgba(156, 138, 120, 0.15)"; // faint warm outline
        ctx.lineWidth = isFromActive || isToActive ? 2 : 1;
        ctx.stroke();
      });

      // Draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.progress += p.speed;
        if (p.progress >= 1) {
          particles.splice(i, 1);
          continue;
        }

        const from = nodes[p.from];
        const to = nodes[p.to];
        const fx = cx + from.x;
        const fy = cy + from.y;
        const tx = cx + to.x;
        const ty = cy + to.y;

        const x = fx + (tx - fx) * p.progress;
        const y = fy + (ty - fy) * p.progress;

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 4;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Triggers flow pulses
      if (activeAgent && activeAgent !== "idle" && Math.random() < 0.08) {
        if (activeAgent !== "supervisor") {
          triggerFlow("supervisor", activeAgent, nodes[activeAgent].color);
        } else {
          const targets = ["planner", "reporting", "workflow"];
          const tgt = targets[Math.floor(Math.random() * targets.length)];
          triggerFlow("supervisor", tgt, nodes[tgt].color);
        }
      }

      // Draw nodes
      Object.keys(nodes).forEach((key) => {
        const node = nodes[key];
        const nx = cx + node.x;
        const ny = cy + node.y;
        const isActive = activeAgent === key;
        
        let isDone = false;
        if (steps) {
          isDone = steps.some(s => s.agent === key && s.status === "completed");
        }

        // Active node background ring
        if (isActive) {
          const glowGrad = ctx.createRadialGradient(nx, ny, 15, nx, ny, 30);
          glowGrad.addColorStop(0, `${node.color}25`);
          glowGrad.addColorStop(1, `${node.color}00`);
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(nx, ny, 30, 0, Math.PI * 2);
          ctx.fill();
        }

        // Outer white border and core circle
        ctx.beginPath();
        ctx.arc(nx, ny, 15, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        
        ctx.strokeStyle = isActive 
          ? node.color 
          : isDone 
            ? "#3F6212" // olive success
            : "rgba(156, 138, 120, 0.4)";
        ctx.lineWidth = isActive ? 2.5 : 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(nx, ny, 5, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? node.color : isDone ? "#3F6212" : "#9C8A78";
        ctx.fill();

        // Node labels
        ctx.font = "bold 11px Inter, system-ui, sans-serif";
        ctx.fillStyle = isActive ? "#20140C" : "#5E4A3B";
        ctx.textAlign = "center";
        
        const offset = node.y > 0 ? 26 : -20;
        ctx.fillText(node.label, nx, ny + offset);
        
        // Node description in JetBrains Mono or Inter
        ctx.font = "9px JetBrains Mono, monospace";
        ctx.fillStyle = isActive ? `${node.color}` : "#9C8A78";
        ctx.fillText(node.desc, nx, ny + offset + (node.y > 0 ? 10 : -10));
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, [activeAgent, steps]);

  return (
    <div className="relative w-full h-full min-h-[380px] overflow-hidden rounded-2xl border border-black/10 bg-white/40 backdrop-blur-md shadow-sm">
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#5E4A3B] font-display">Live Agent Orchestrator Graph</h3>
        <p className="text-[9px] text-[#9C8A78] mt-0.5">Real-time state and message flow monitoring</p>
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
    </div>
  );
}
