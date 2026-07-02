# System Architecture & Technical Decisions

This document details the architectural decisions and design patterns chosen for the **Enterprise Autonomous Multi-Agent Intelligence Platform**.

---

## 1. Supervisor Orchestrator Design Pattern

In standard RAG setups, LLM execution is either single-shot or structured in a static pipeline. While simple, this fails in enterprise tasks requiring reasoning, external API checks, and conditional logic.

We selected a **Supervisor Orchestrator Pattern**:
- **Centralized Control**: The `Supervisor Agent` holds session logs, timeline audits, and performance records. It coordinates specialized workers instead of passing state sequentially, avoiding context drift.
- **Explainability**: Since the Supervisor registers each agent transition, the platform provides a complete trace of "Who did what, when, and with what confidence".
- **Security Control**: Because all agent calls go through the Supervisor, it acts as a central governance boundary.

---

## 2. Directed Acyclic Graph (DAG) Task Decomposition

Instead of generating unstructured responses, the system decomposes planning into structured execution steps:
- **Task Decomposer**: Translates Planner sub-queries into task nodes containing specific targets (`agent`, `action`, `parameters`, `dependencies`).
- **Topological Sorting**: We implement Kahn's algorithm in `WorkflowAgent` to sequence steps based on dependency lists. This ensures that parallelizable steps (like concurrent Web Search and Database logs retrieval) run first, while consolidation steps wait for inputs.

---

## 3. Human-in-the-Loop State Machine

To solve the "black box" issue of autonomous agents, the platform features a Human Approval Agent that pauses the execution loop:

```
[Running] ➔ [Decision Agent Check] ➔ (Risk / Low Confidence?)
                   │
                   ├──➔ Yes ➔ [Transition: paused_for_approval]
                   │           (Saves Snapshot, pauses poll loop)
                   │
                   └──➔ No ➔ [Execute Task] ➔ [Advance Step]
```

- **State Persistence**: When a task halts (e.g., sending an alert email or applying a code fix), the supervisor saves a snapshot of the workflow run to memory.
- **REST Resumption**: The frontend displays the pending gate. Upon operator approval, `/approve` is called, which updates the step to "completed", clears the block, and resumes execution.

---

## 4. Robust Mocking & Extensible Connectors

The **Tool Agent** isolates third-party integrations:
- If credentials for calendar, database, or web search APIs are missing, the system uses mock telemetry data matching standard enterprise environments.
- This decoupling allows developer teams to implement production-grade DB/REST adapters in `tool_agent.py` without modifying the core orchestrator or dashboard loops.

---

## 5. UI Resiliency (3D Canvas Fallback)

To display a complex animated neural network without risking crashes:
- We built a mathematical 3D projection engine directly on top of the HTML5 2D Canvas context.
- By transforming 3D particle positions `(x, y, z)` onto a 2D viewport plane based on focal length and Z-sorting, the client renders depth, rotation, orbital controls, and parallax at a stable 60 FPS with 100% device compatibility.
