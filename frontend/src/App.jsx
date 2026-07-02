import { useState, useEffect, useRef } from "react";
import { api } from "./api/client";
import ExecutiveReport from "./components/ExecutiveReport";
import GoogleGlobe from "./components/GoogleGlobe";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";

// ─── Agent icon & color map ──────────────────────────────────────────────────
const AGENT_META = {
  tool:           { icon: "🔧", color: "#6366f1", label: "Tool Agent" },
  knowledge:      { icon: "📚", color: "#0ea5e9", label: "Knowledge Agent" },
  workflow:       { icon: "⚙️",  color: "#8b5cf6", label: "Workflow Agent" },
  decision:       { icon: "🧠", color: "#f59e0b", label: "Decision Agent" },
  human_approval: { icon: "🛡️", color: "#ef4444", label: "Human Approval" },
  execution:      { icon: "🚀", color: "#10b981", label: "Execution Agent" },
  reporting:      { icon: "📊", color: "#3b82f6", label: "Reporting Agent" },
  supervisor:     { icon: "🎯", color: "#ec4899", label: "Supervisor" },
  idle:           { icon: "💤", color: "#6b7280", label: "Idle" },
};

const SCENARIOS = [
  {
    id: "health",
    icon: "🏥",
    color: "#ef4444",
    bg: "rgba(239,68,68,0.08)",
    border: "rgba(239,68,68,0.25)",
    title: "Public Health Warning",
    subtitle: "Air Quality Incident Response",
    description: "Inspects Zone 4 air quality logs, retrieves safety guidelines, and dispatches a confidence-gated citizen health alert.",
    query: "Investigate Zone 4 air quality sensor logs and draft a health warning.",
    docId: "smartcomm",
    badge: "🔴 Critical",
  },
  {
    id: "solar",
    icon: "⚡",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.08)",
    border: "rgba(245,158,11,0.25)",
    title: "Solar Grid Balancing",
    subtitle: "Microgrid Optimization",
    description: "Monitors solar battery levels, references hydro redirect plans, and requests operator clearance to divert reserves.",
    query: "Analyze Zone B microgrid solar generation offsets and suggest water conservation redirects.",
    docId: "smartcomm",
    badge: "🟡 Moderate",
  },
  {
    id: "transit",
    icon: "🚌",
    color: "#10b981",
    bg: "rgba(16,185,129,0.08)",
    border: "rgba(16,185,129,0.25)",
    title: "Transit Rerouting",
    subtitle: "Congestion Management",
    description: "Queries traffic databases, verifies detour rules, and saves updated route schedules to the municipal directory.",
    query: "Address the traffic congestion spike near the central corridor and adjust transit routes.",
    docId: "smartcomm",
    badge: "🟢 Routine",
  },
];

// ─── Step progress item ──────────────────────────────────────────────────────
function StepRow({ step, index, isActive }) {
  const meta = AGENT_META[step.agent] || AGENT_META.idle;
  const statusColor = {
    completed: "#10b981",
    in_progress: meta.color,
    failed: "#ef4444",
    pending: "#6b7280",
    paused: "#f59e0b",
  }[step.status] || "#6b7280";

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06 }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 14px",
        borderRadius: 10,
        background: isActive ? `${meta.color}12` : "transparent",
        border: `1px solid ${isActive ? meta.color + "40" : "transparent"}`,
        marginBottom: 4,
        transition: "all 0.3s",
      }}
    >
      {/* Status dot / spinner */}
      <div style={{ position: "relative", flexShrink: 0 }}>
        {step.status === "in_progress" ? (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            style={{
              width: 20, height: 20, borderRadius: "50%",
              border: `2px solid ${meta.color}30`,
              borderTopColor: meta.color,
            }}
          />
        ) : (
          <div style={{
            width: 20, height: 20, borderRadius: "50%",
            background: step.status === "completed" ? "#10b981" : step.status === "failed" ? "#ef4444" : "#1e293b",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 10, fontWeight: 700, color: "#fff",
          }}>
            {step.status === "completed" ? "✓" : step.status === "failed" ? "✗" : step.status === "paused" ? "⏸" : index + 1}
          </div>
        )}
      </div>

      {/* Icon + label */}
      <span style={{ fontSize: 16, lineHeight: 1 }}>{meta.icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {meta.label}
        </div>
        <div style={{ fontSize: 10, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {step.action}
        </div>
      </div>

      {/* Status badge */}
      <span style={{
        fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 20,
        background: `${statusColor}18`, color: statusColor,
        border: `1px solid ${statusColor}40`, textTransform: "uppercase",
        flexShrink: 0, letterSpacing: "0.04em",
      }}>
        {step.status === "in_progress" ? "Running…" : step.status}
      </span>
    </motion.div>
  );
}

// ─── Live progress HUD ───────────────────────────────────────────────────────
function ProgressHUD({ workflowState, elapsedTime, onApprove, onReject, isApprovalPending }) {
  if (!workflowState) return null;
  const steps = workflowState.steps || [];
  const done = steps.filter(s => s.status === "completed").length;
  const total = steps.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const activeAgent = steps.find(s => s.status === "in_progress")?.agent || "supervisor";
  const meta = AGENT_META[activeAgent] || AGENT_META.supervisor;
  const isPaused = workflowState.status === "paused_for_approval";
  const isReporting = workflowState.status === "reporting";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: "rgba(15,23,42,0.97)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 16,
        padding: 20,
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {!isPaused && !isReporting && (
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              style={{ width: 8, height: 8, borderRadius: "50%", background: meta.color }}
            />
          )}
          {isPaused && <span style={{ fontSize: 18 }}>🛡️</span>}
          {isReporting && (
            <motion.span
              animate={{ rotate: [0, 15, -15, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ fontSize: 18, display: "inline-block" }}
            >📊</motion.span>
          )}
          <span style={{ fontSize: 13, fontWeight: 700, color: isPaused ? "#f59e0b" : isReporting ? "#3b82f6" : meta.color }}>
            {isPaused ? "⚠️ Human Approval Required" : isReporting ? "Compiling Executive Report…" : `${meta.label} Running`}
          </span>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 10, color: "#64748b", fontFamily: "monospace" }}>
          <span>⏱ {elapsedTime}s</span>
          <span style={{ color: "#475569" }}>RUN {workflowState.run_id?.slice(-6)?.toUpperCase()}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 10, color: "#94a3b8" }}>
          <span style={{ fontFamily: "monospace" }}>
            {isPaused ? "AWAITING OPERATOR CLEARANCE" : isReporting ? "GENERATING FINAL REPORT" : `EXECUTING STEP ${done + 1} OF ${total}`}
          </span>
          <span style={{ fontWeight: 700, color: "#e2e8f0" }}>{pct}%</span>
        </div>
        <div style={{ height: 6, background: "#1e293b", borderRadius: 999, overflow: "hidden" }}>
          <motion.div
            animate={{ width: `${isPaused ? pct : isReporting ? 95 : pct}%` }}
            transition={{ duration: 0.5 }}
            style={{
              height: "100%",
              borderRadius: 999,
              background: isPaused
                ? "linear-gradient(90deg,#f59e0b,#ef4444)"
                : isReporting
                ? "linear-gradient(90deg,#3b82f6,#8b5cf6)"
                : `linear-gradient(90deg,${meta.color},${meta.color}cc)`,
              boxShadow: `0 0 10px ${meta.color}60`,
            }}
          />
        </div>
      </div>

      {/* Steps list */}
      <div style={{ maxHeight: 260, overflowY: "auto", paddingRight: 2 }}>
        {steps.map((step, i) => (
          <StepRow key={step.id} step={step} index={i} isActive={step.status === "in_progress"} />
        ))}
      </div>

      {/* Telemetry */}
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        {[
          { label: "Confidence", value: `${((workflowState.confidence || 0.92) * 100).toFixed(0)}%`, color: "#10b981" },
          { label: "Steps Done", value: `${done}/${total}`, color: "#6366f1" },
          { label: "Elapsed", value: `${elapsedTime}s`, color: "#f59e0b" },
        ].map(m => (
          <div key={m.label} style={{
            flex: 1, background: "#0f172a", border: "1px solid #1e293b",
            borderRadius: 8, padding: "7px 10px", textAlign: "center",
          }}>
            <div style={{ fontSize: 9, color: "#64748b", marginBottom: 2, textTransform: "uppercase", letterSpacing: "0.05em" }}>{m.label}</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: m.color, fontFamily: "monospace" }}>{m.value}</div>
          </div>
        ))}
      </div>

      {/* Approval panel */}
      {isPaused && workflowState.approval_payload && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: 14, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: 10, padding: 14,
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, color: "#fca5a5", marginBottom: 6 }}>
            🛡️ Operator Clearance Required
          </div>
          <div style={{ fontSize: 11, color: "#fde68a", marginBottom: 4 }}>
            <b>Task:</b> {workflowState.approval_payload.task}
          </div>
          <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 12 }}>
            <b>Reason:</b> {workflowState.approval_payload.reason}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => onApprove("Approved by operator.")}
              disabled={isApprovalPending}
              style={{
                flex: 1, background: "linear-gradient(135deg,#10b981,#059669)",
                border: "none", borderRadius: 8, color: "#fff",
                fontSize: 12, fontWeight: 700, padding: "10px 0",
                cursor: isApprovalPending ? "not-allowed" : "pointer",
                opacity: isApprovalPending ? 0.6 : 1,
              }}
            >
              {isApprovalPending ? "Approving…" : "✓ Approve"}
            </button>
            <button
              onClick={() => onReject("Rejected by operator.")}
              disabled={isApprovalPending}
              style={{
                flex: 1, background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)",
                borderRadius: 8, color: "#fca5a5",
                fontSize: 12, fontWeight: 700, padding: "10px 0",
                cursor: isApprovalPending ? "not-allowed" : "pointer",
                opacity: isApprovalPending ? 0.6 : 1,
              }}
            >
              ✗ Reject
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

// ─── Chat message bubble ─────────────────────────────────────────────────────
function ChatBubble({ msg }) {
  const isUser = msg.sender === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start", marginBottom: 12 }}
    >
      {!isUser && (
        <div style={{
          width: 28, height: 28, borderRadius: "50%", background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
          flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 13, marginRight: 8, alignSelf: "flex-start", marginTop: 2,
        }}>🤖</div>
      )}
      {msg.status === "report" ? (
        <div style={{ maxWidth: "95%", width: "100%" }}>
          <ExecutiveReport report={msg.report} query={msg.query} />
        </div>
      ) : (
        <div style={{
          maxWidth: "82%", padding: "10px 14px", borderRadius: isUser ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
          background: isUser
            ? "linear-gradient(135deg,#6366f1,#8b5cf6)"
            : msg.status === "error"
            ? "rgba(239,68,68,0.12)"
            : msg.status === "success"
            ? "rgba(16,185,129,0.12)"
            : "rgba(255,255,255,0.06)",
          border: isUser ? "none" : `1px solid ${msg.status === "error" ? "rgba(239,68,68,0.25)" : msg.status === "success" ? "rgba(16,185,129,0.25)" : "rgba(255,255,255,0.08)"}`,
          color: isUser ? "#fff" : msg.status === "error" ? "#fca5a5" : "#e2e8f0",
          fontSize: 13, lineHeight: 1.5,
        }}>
          {msg.text}
        </div>
      )}
    </motion.div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("landing"); // "landing" | "console"
  const [chatMessages, setChatMessages] = useState([
    {
      id: "welcome", sender: "agent", status: "info",
      text: "👋 Welcome, Municipal Safety Operator. Select a scenario from the landing page, or type a custom query below. I will autonomously plan, retrieve, decide, and report."
    }
  ]);
  const [queryText, setQueryText] = useState("Investigate Zone 4 air quality sensor logs and draft a health warning.");
  const [selectedWorkflowType, setSelectedWorkflowType] = useState("health");
  const [selectedDocId, setSelectedDocId] = useState("smartcomm");
  const [activeRunId, setActiveRunId] = useState(null);
  const [workflowState, setWorkflowState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isApprovalPending, setIsApprovalPending] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [backendOk, setBackendOk] = useState(null);

  const pollRef = useRef(null);
  const clockRef = useRef(null);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    // check backend health
    api.healthCheck().then(() => setBackendOk(true)).catch(() => setBackendOk(false));
  }, []);

  const handleFileUploadTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    appendMsg({
      sender: "agent",
      status: "info",
      text: `Ingesting document "${file.name}" into local semantic index...`
    });

    try {
      const res = await api.uploadDocument(file);
      setSelectedDocId(res.data.doc_id);
      appendMsg({
        sender: "agent",
        status: "success",
        text: `Successfully indexed "${file.name}". Vector chunks registered. Ready for RAG tasks.`
      });
    } catch (err) {
      appendMsg({
        sender: "agent",
        status: "error",
        text: `Failed to index "${file.name}". Verify file layout.`
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isSubmitting, workflowState]);

  const startClock = () => {
    stopClock(); setElapsedTime(0);
    clockRef.current = setInterval(() => setElapsedTime(p => p + 1), 1000);
  };
  const stopClock = () => { clearInterval(clockRef.current); clockRef.current = null; };
  const startPolling = (runId) => {
    stopPolling();
    const tick = async () => {
      await pollWorkflow(runId);
      // Only schedule next tick if we are still submitting and not completed
      if (pollRef.current) {
        pollRef.current = setTimeout(tick, 2000);
      }
    };
    pollRef.current = setTimeout(tick, 2000);
  };
  const stopPolling = () => {
    if (pollRef.current) {
      clearTimeout(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => { stopPolling(); stopClock(); }, []);

  const appendMsg = (msg) => setChatMessages(p => [...p, { id: `m-${Date.now()}`, ...msg }]);

  const triggerWorkflow = async (scenarioQuery, scenarioType, scenarioDocId) => {
    const q = scenarioQuery || queryText;
    const wt = scenarioType || selectedWorkflowType;
    const did = scenarioDocId || selectedDocId;
    if (!q.trim() || isSubmitting) return;

    setQueryText("");
    setIsSubmitting(true);
    setWorkflowState(null);
    startClock();
    setScreen("console");

    appendMsg({ sender: "user", text: q });
    appendMsg({ sender: "agent", status: "info", text: "🚀 Initializing autonomous workflow… Planning tasks now." });

    try {
      const res = await api.startWorkflow({ query: q, workflow_type: wt, doc_id: did });
      const data = res.data;
      setWorkflowState(data);
      setActiveRunId(data.run_id);
      appendMsg({ sender: "agent", status: "success", text: `✅ Workflow initialized. ${data.steps?.length || 0} agent tasks queued. Executing now…` });

      if (data.status === "completed") {
        handleComplete(data);
      } else if (data.status === "paused_for_approval") {
        stopClock();
        setIsSubmitting(false); // unlock input
      } else {
        startPolling(data.run_id);
      }
    } catch (err) {
      stopClock();
      setIsSubmitting(false);
      appendMsg({ sender: "agent", status: "error", text: `❌ Failed to start workflow: ${err.response?.data?.detail || err.message}` });
    }
  };

  const pollWorkflow = async (runId) => {
    try {
      const res = await api.getWorkflow(runId);
      const data = res.data;
      setWorkflowState(data);
      if (data.status === "completed") {
        stopPolling();
        handleComplete(data);
      } else if (data.status === "paused_for_approval") {
        stopPolling();
        stopClock();
        setIsSubmitting(false); // unlock input
      } else if (data.status === "failed" || data.status === "rejected") {
        stopPolling();
        stopClock();
        setIsSubmitting(false);
        appendMsg({ sender: "agent", status: "error", text: "❌ Workflow failed or was rejected." });
      }
    } catch {
      stopPolling();
      stopClock();
      setIsSubmitting(false);
    }
  };

  const handleComplete = (data) => {
    stopClock();
    setIsSubmitting(false);
    appendMsg({ sender: "agent", status: "report", report: data.report, query: data.query });
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
  };

  const handleApprove = async (comments) => {
    if (isApprovalPending) return;
    setIsApprovalPending(true);
    try {
      const res = await api.approveWorkflow(activeRunId, { comments });
      const data = res.data;
      setWorkflowState(data);
      appendMsg({ sender: "agent", status: "success", text: "✅ Operator approved. Resuming execution pipeline…" });
      startClock();
      if (data.status === "running" || data.status === "reporting") {
        startPolling(activeRunId);
      } else if (data.status === "completed") {
        handleComplete(data);
      }
    } catch (err) {
      appendMsg({ sender: "agent", status: "error", text: `Approval failed: ${err.response?.data?.detail || err.message}` });
    } finally {
      setIsApprovalPending(false);
    }
  };

  const handleReject = async (comments) => {
    if (isApprovalPending) return;
    setIsApprovalPending(true);
    try {
      const res = await api.rejectWorkflow(activeRunId, { comments });
      setWorkflowState(res.data);
      appendMsg({ sender: "agent", status: "error", text: "🚫 Operator rejected checkpoint. Workflow cancelled." });
    } catch {
      // ignore
    } finally {
      setIsApprovalPending(false);
    }
  };

  // ── LANDING ────────────────────────────────────────────────────────────────
  if (screen === "landing") {
    return (
      <div style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg,#0f0c29 0%,#1a1040 40%,#0d1b2a 100%)",
        color: "#e2e8f0", fontFamily: "'Inter','Segoe UI',sans-serif",
        display: "flex", flexDirection: "column",
        overflow: "auto",
      }}>
        {/* Top bar — no sign-in */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "16px 32px", borderBottom: "1px solid rgba(255,255,255,0.06)",
          flexShrink: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>🏙️</span>
            <span style={{ fontSize: 15, fontWeight: 800, background: "linear-gradient(90deg,#818cf8,#c084fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Aetheris AI
            </span>
            <span style={{ fontSize: 10, color: "#475569", marginLeft: 4 }}>Enterprise Multi-Agent Platform</span>
          </div>
          {/* Backend status pill — right side, no login */}
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "5px 14px", borderRadius: 20,
            background: backendOk ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
            border: `1px solid ${backendOk ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
            fontSize: 11, color: backendOk ? "#34d399" : "#f87171", fontWeight: 600,
          }}>
            <span style={{
              width: 7, height: 7, borderRadius: "50%",
              background: backendOk ? "#10b981" : "#ef4444",
              boxShadow: backendOk ? "0 0 8px #10b981" : "none",
              animation: backendOk ? "pulse 2s infinite" : "none",
            }} />
            {backendOk ? "AI Engine Online · NVIDIA NIM" : "Backend Offline"}
          </span>
        </div>

        {/* Hero section: globe + right panel */}
        <div style={{
          flex: 1, display: "flex", alignItems: "stretch",
          maxWidth: 1200, margin: "0 auto", width: "100%", padding: "32px 32px 0",
          gap: 40,
        }}>
          {/* LEFT: 3D Globe */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            style={{
              flex: "0 0 460px", height: 480,
              background: "rgba(15,23,42,0.7)",
              border: "1px solid rgba(99,102,241,0.2)",
              borderRadius: 24,
              overflow: "hidden",
              boxShadow: "0 0 60px rgba(99,102,241,0.15), 0 20px 60px rgba(0,0,0,0.4)",
              position: "relative",
            }}
          >
            <GoogleGlobe />
            {/* Live data badge overlay */}
            <div style={{
              position: "absolute", top: 14, left: 14,
              background: "rgba(15,23,42,0.85)", borderRadius: 8,
              padding: "5px 10px", fontSize: 9, fontWeight: 700,
              color: "#34d399", letterSpacing: "0.1em", textTransform: "uppercase",
              border: "1px solid rgba(16,185,129,0.3)",
              display: "flex", alignItems: "center", gap: 5,
            }}>
              <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 6px #10b981" }} />
              Live Global Operations
            </div>
          </motion.div>

          {/* RIGHT: Title + scenarios */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <div style={{ fontSize: 11, color: "#818cf8", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 8 }}>
                Powered by NVIDIA NIM · Agentic RAG
              </div>
              <h1 style={{
                fontSize: 34, fontWeight: 900, lineHeight: 1.15, marginBottom: 10,
                background: "linear-gradient(135deg,#f1f5f9 30%,#818cf8 70%,#c084fc 100%)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              }}>
                Autonomous<br />Multi-Agent<br />Orchestration
              </h1>
              <p style={{ fontSize: 13, color: "#64748b", lineHeight: 1.7, maxWidth: 400, marginBottom: 16 }}>
                Select a smart city scenario to launch a full autonomous agent pipeline — plan, retrieve, decide, execute, and report with human-in-the-loop governance.
              </p>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                {["Agentic RAG", "Multi-Agent", "Human-in-the-Loop", "NVIDIA NIM", "Real-time"].map(t => (
                  <span key={t} style={{
                    fontSize: 9, padding: "3px 9px", borderRadius: 20,
                    background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)",
                    color: "#818cf8", fontWeight: 600, letterSpacing: "0.04em",
                  }}>{t}</span>
                ))}
              </div>
            </motion.div>

            {/* Scenario cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {SCENARIOS.map((sc, i) => (
                <motion.button
                  key={sc.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  whileHover={{ scale: 1.02, x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => triggerWorkflow(sc.query, sc.id, sc.docId)}
                  style={{
                    display: "flex", alignItems: "center", gap: 14,
                    background: sc.bg, border: `1px solid ${sc.border}`,
                    borderRadius: 12, padding: "12px 16px",
                    cursor: "pointer", color: "#e2e8f0", textAlign: "left",
                    boxShadow: `0 2px 16px ${sc.color}15`,
                    transition: "all 0.2s",
                  }}
                >
                  <span style={{ fontSize: 26, flexShrink: 0 }}>{sc.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 2 }}>{sc.title}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sc.description}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                    <span style={{ fontSize: 9, padding: "2px 8px", borderRadius: 20, background: `${sc.color}20`, border: `1px solid ${sc.color}40`, color: sc.color, fontWeight: 700 }}>{sc.badge}</span>
                    <span style={{ fontSize: 10, color: sc.color, fontWeight: 600 }}>Launch →</span>
                  </div>
                </motion.button>
              ))}
            </div>

            <motion.button
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
              whileHover={{ scale: 1.03, boxShadow: "0 0 25px rgba(99,102,241,0.5)", borderColor: "rgba(255,255,255,0.4)" }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setScreen("console")}
              style={{
                background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #2563eb 100%)",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 12, padding: "14px 24px", color: "#ffffff",
                fontSize: 12, fontWeight: 700, cursor: "pointer", textAlign: "center",
                boxShadow: "0 4px 20px rgba(79,70,229,0.3)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                transition: "box-shadow 0.3s, border-color 0.3s",
              }}
            >
              Open Custom Terminal Console ⚡
            </motion.button>
          </div>
        </div>

        {/* Bottom stats bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          style={{
            display: "flex", justifyContent: "center", gap: 40, padding: "24px 32px",
            borderTop: "1px solid rgba(255,255,255,0.04)", marginTop: 32,
          }}
        >
          {[
            { label: "Agents", value: "7+", color: "#818cf8" },
            { label: "Cities Monitored", value: "10", color: "#38bdf8" },
            { label: "LLM Provider", value: "NVIDIA NIM", color: "#c084fc" },
            { label: "Avg Response", value: "~30s", color: "#34d399" },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: s.color, fontFamily: "monospace" }}>{s.value}</div>
              <div style={{ fontSize: 10, color: "#475569", marginTop: 2, textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.label}</div>
            </div>
          ))}
        </motion.div>
      </div>
    );
  }

  // ── CONSOLE ────────────────────────────────────────────────────────────────
  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column",
      background: "#0b0f1a", color: "#e2e8f0", fontFamily: "'Inter','Segoe UI',sans-serif",
      overflow: "hidden",
    }}>
      {/* Top nav */}
      <div style={{
        display: "flex", alignItems: "center", gap: 12, padding: "12px 20px",
        background: "rgba(15,23,42,0.95)", borderBottom: "1px solid rgba(255,255,255,0.06)",
        flexShrink: 0,
      }}>
        <button
          onClick={() => { stopPolling(); stopClock(); setIsSubmitting(false); setWorkflowState(null); setScreen("landing"); }}
          style={{
            background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8, padding: "6px 12px", color: "#94a3b8", fontSize: 11,
            fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 4,
          }}
        >← Back</button>

        <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.08)" }} />

        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 16 }}>🏙️</span>
          <span style={{ fontSize: 14, fontWeight: 700, background: "linear-gradient(90deg,#818cf8,#c084fc)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Aetheris AI Console
          </span>
          <span style={{ fontSize: 10, color: "#475569" }}>/ Smart Community Operations</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: backendOk ? "#34d399" : "#f87171" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: backendOk ? "#10b981" : "#ef4444", boxShadow: backendOk ? "0 0 8px #10b981" : "none" }} />
          {backendOk ? "NVIDIA NIM · Online" : "Backend Offline"}
        </div>
      </div>

      {/* Main split: chat + HUD */}
      <div style={{ flex: 1, display: "flex", gap: 0, overflow: "hidden" }}>
        {/* Chat pane */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "16px 12px 0 20px" }}>
          <div style={{ flex: 1, overflowY: "auto", paddingRight: 8, paddingBottom: 12 }}>
            {chatMessages.map(msg => <ChatBubble key={msg.id} msg={msg} />)}
            <div ref={chatEndRef} />
          </div>

          {/* Input bar */}
          <div style={{
            padding: "12px 0 16px",
            borderTop: "1px solid rgba(255,255,255,0.06)",
            flexShrink: 0,
          }}>
            {/* Scenario quick-pick */}
            <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
              {SCENARIOS.map(sc => (
                <button
                  key={sc.id}
                  onClick={() => { setSelectedWorkflowType(sc.id); setQueryText(sc.query); setSelectedDocId(sc.docId); }}
                  style={{
                    fontSize: 10, padding: "4px 10px", borderRadius: 20, cursor: "pointer",
                    background: selectedWorkflowType === sc.id ? `${sc.color}20` : "rgba(255,255,255,0.04)",
                    border: `1px solid ${selectedWorkflowType === sc.id ? sc.color + "50" : "rgba(255,255,255,0.08)"}`,
                    color: selectedWorkflowType === sc.id ? sc.color : "#64748b",
                    fontWeight: selectedWorkflowType === sc.id ? 700 : 500, transition: "all 0.2s",
                  }}
                >
                  {sc.icon} {sc.title}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              {/* Hidden file input */}
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                style={{ display: "none" }}
                onChange={handleFileChange}
                accept=".pdf,.docx,.txt"
              />
              
              {/* Upload reference files button */}
              <button
                type="button"
                onClick={handleFileUploadTrigger}
                disabled={isUploading || isSubmitting}
                title="Upload reference files (PDF, DOCX, TXT)"
                style={{
                  width: 48,
                  height: 48,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 10,
                  cursor: (isUploading || isSubmitting) ? "not-allowed" : "pointer",
                  fontSize: 16,
                  color: "#94a3b8",
                  transition: "all 0.2s",
                }}
              >
                {isUploading ? "⏳" : "📎"}
              </button>

              <textarea
                value={queryText}
                onChange={e => setQueryText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); triggerWorkflow(); } }}
                disabled={isSubmitting}
                placeholder="Ask the AI orchestrator… (e.g. 'Investigate Zone 4 air quality and draft a health advisory')"
                rows={2}
                style={{
                  flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 10, padding: "10px 14px", color: "#e2e8f0", fontSize: 13,
                  resize: "none", outline: "none", fontFamily: "inherit", lineHeight: 1.5,
                  transition: "border 0.2s",
                }}
              />
              <button
                onClick={() => triggerWorkflow()}
                disabled={isSubmitting || !queryText.trim()}
                style={{
                  background: isSubmitting ? "rgba(99,102,241,0.3)" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
                  border: "none", borderRadius: 10, color: "#fff", fontSize: 18,
                  width: 48, cursor: isSubmitting ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0, transition: "all 0.2s",
                }}
              >
                {isSubmitting ? (
                  <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>⟳</motion.span>
                ) : "➤"}
              </button>
            </div>
          </div>
        </div>

        {/* Right HUD pane */}
        <div style={{
          width: 360, flexShrink: 0, padding: "16px 20px 16px 12px",
          borderLeft: "1px solid rgba(255,255,255,0.06)",
          overflowY: "auto",
        }}>
          <AnimatePresence>
            {(isSubmitting || workflowState) && (
              <ProgressHUD
                workflowState={workflowState}
                elapsedTime={elapsedTime}
                onApprove={handleApprove}
                onReject={handleReject}
                isApprovalPending={isApprovalPending}
              />
            )}
          </AnimatePresence>

          {!isSubmitting && !workflowState && (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#334155" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📡</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#475569" }}>Live Agent Monitor</div>
              <div style={{ fontSize: 11, color: "#334155", marginTop: 6, lineHeight: 1.6 }}>
                Trigger a workflow to see real-time step execution, agent decisions, and progress tracking here.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}