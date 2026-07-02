import React, { useState } from "react";

// ── Markdown renderer (inline styles, no Tailwind) ────────────────────────
function RenderMarkdown({ text }) {
  if (!text) return null;

  const lines = text.split("\n");
  const elements = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length) {
      elements.push(
        <ul key={`ul-${elements.length}`} style={{ margin: "8px 0 12px 0", paddingLeft: 20 }}>
          {listBuffer.map((item, i) => (
            <li key={i} style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.7, marginBottom: 4 }}>
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      listBuffer = [];
    }
  };

  const renderInline = (line) => {
    // Bold: **text**
    const parts = line.split(/\*\*(.+?)\*\*/g);
    if (parts.length === 1) return line;
    return parts.map((p, i) =>
      i % 2 === 1
        ? <strong key={i} style={{ color: "#f1f5f9", fontWeight: 700 }}>{p}</strong>
        : p
    );
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith("# ")) {
      flushList();
      elements.push(
        <div key={idx} style={{
          marginTop: 24, marginBottom: 10,
          paddingBottom: 8, borderBottom: "1px solid rgba(99,102,241,0.2)",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <span style={{ width: 3, height: 18, background: "linear-gradient(#818cf8,#c084fc)", borderRadius: 2, flexShrink: 0 }} />
          <h2 style={{
            margin: 0, fontSize: 13, fontWeight: 800, textTransform: "uppercase",
            letterSpacing: "0.08em", color: "#818cf8",
          }}>{trimmed.substring(2)}</h2>
        </div>
      );
    } else if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h3 key={idx} style={{
          margin: "16px 0 6px", fontSize: 11, fontWeight: 700, textTransform: "uppercase",
          letterSpacing: "0.08em", color: "#94a3b8",
        }}>{trimmed.substring(3)}</h3>
      );
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      listBuffer.push(trimmed.substring(2));
    } else if (trimmed === "---") {
      flushList();
      elements.push(
        <hr key={idx} style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.06)", margin: "16px 0" }} />
      );
    } else if (trimmed) {
      flushList();
      elements.push(
        <p key={idx} style={{ margin: "0 0 10px", fontSize: 13, color: "#cbd5e1", lineHeight: 1.75 }}>
          {renderInline(trimmed)}
        </p>
      );
    } else {
      flushList();
    }
  });
  flushList();

  return <>{elements}</>;
}

// ── Stat card ─────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, accent }) {
  return (
    <div style={{
      flex: 1, background: `${accent}10`, border: `1px solid ${accent}30`,
      borderRadius: 12, padding: "12px 14px",
      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
    }}>
      <div>
        <div style={{ fontSize: 9, fontWeight: 700, color: accent, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
          {label}
        </div>
        <div style={{ fontSize: 15, fontWeight: 800, color: "#f1f5f9" }}>
          {value}
        </div>
      </div>
      <span style={{ fontSize: 22, opacity: 0.8 }}>{icon}</span>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────
export default function ExecutiveReport({ report, query }) {
  const [copied, setCopied] = useState(false);

  if (!report) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(report.report_markdown || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const a = document.createElement("a");
    const file = new Blob([report.report_markdown || ""], { type: "text/markdown" });
    a.href = URL.createObjectURL(file);
    a.download = `Aetheris_Report_${(report.compiled_at || "").split("T")[0] || "export"}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const compiledAt = report.compiled_at
    ? new Date(report.compiled_at).toLocaleString()
    : "—";

  return (
    <div style={{
      background: "rgba(15,23,42,0.98)",
      border: "1px solid rgba(99,102,241,0.25)",
      borderRadius: 16,
      overflow: "hidden",
      boxShadow: "0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)",
      fontFamily: "'Inter','Segoe UI',sans-serif",
      maxWidth: "100%",
    }}>

      {/* ── Header bar ──────────────────────────────────────────────────── */}
      <div style={{
        background: "linear-gradient(90deg,rgba(99,102,241,0.15),rgba(139,92,246,0.08))",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        padding: "14px 20px",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, flexShrink: 0,
          }}>📋</span>
          <div>
            <div style={{ fontSize: 10, color: "#818cf8", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>
              ✦ Autonomous Intelligence Brief
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#f1f5f9", marginTop: 1 }}>
              Executive Briefing Document
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button
            onClick={handleCopy}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: copied ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${copied ? "rgba(16,185,129,0.4)" : "rgba(255,255,255,0.12)"}`,
              borderRadius: 8, padding: "7px 14px",
              color: copied ? "#34d399" : "#94a3b8",
              fontSize: 12, fontWeight: 600, cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            {copied ? "✓" : "⎘"} {copied ? "Copied!" : "Copy Source"}
          </button>
          <button
            onClick={handleDownload}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
              border: "none", borderRadius: 8, padding: "7px 14px",
              color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer",
            }}
          >
            ↓ Export Brief
          </button>
        </div>
      </div>

      {/* ── KPI stats row ────────────────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 10, padding: "14px 20px", flexWrap: "wrap" }}>
        <StatCard
          label="Source Query"
          value={query ? (query.length > 50 ? query.substring(0, 47) + "…" : query) : "—"}
          icon="🔍"
          accent="#38bdf8"
        />
        <StatCard
          label="Confidence Score"
          value={report.confidence_score != null ? `${(report.confidence_score * 100).toFixed(0)}%` : "—"}
          icon="🛡️"
          accent="#10b981"
        />
        <StatCard
          label="Risk Level"
          value={report.risk_level || "—"}
          icon={report.risk_level === "Low" ? "✅" : "⚠️"}
          accent={report.risk_level === "Low" ? "#10b981" : "#f59e0b"}
        />
      </div>

      {/* ── Divider ──────────────────────────────────────────────────────── */}
      <div style={{ height: 1, background: "rgba(255,255,255,0.05)", margin: "0 20px" }} />

      {/* ── Report body ──────────────────────────────────────────────────── */}
      <div style={{
        padding: "20px 24px",
        maxHeight: 520,
        overflowY: "auto",
        lineHeight: 1.75,
      }}>
        {report.report_markdown ? (
          <RenderMarkdown text={report.report_markdown} />
        ) : (
          <p style={{ color: "#64748b", fontStyle: "italic", fontSize: 13 }}>
            No report content available.
          </p>
        )}
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <div style={{
        borderTop: "1px solid rgba(255,255,255,0.05)",
        padding: "10px 20px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
        background: "rgba(0,0,0,0.2)",
      }}>
        <span style={{ fontSize: 10, color: "#334155", fontFamily: "monospace" }}>
          Aetheris AI Orchestrator · v3.0
        </span>
        <span style={{ fontSize: 10, color: "#334155", fontFamily: "monospace" }}>
          Compiled: {compiledAt}
        </span>
      </div>
    </div>
  );
}
