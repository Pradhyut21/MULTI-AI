# Enterprise Autonomous Multi-Agent Intelligence Platform

> 🏆 **NVIDIA NIM Hackathon Submission** | Powered by `meta/llama-3.1-70b-instruct` on NVIDIA NIM

![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python) ![NVIDIA NIM](https://img.shields.io/badge/NVIDIA%20NIM-Ready-76b900?logo=nvidia) ![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi) ![React](https://img.shields.io/badge/React-18-61dafb?logo=react) ![Eval](https://img.shields.io/badge/Eval%20Pass%20Rate-100%25-brightgreen)

---

## 🎯 Problem Statement

Enterprise teams waste hours manually coordinating research, incident response, and compliance audits across siloed tools. Standard RAG systems answer one question at a time — they can't **plan, delegate, retry, or escalate**.

This platform replaces that with an **Autonomous Multi-Agent Orchestration Engine** — powered by **NVIDIA NIM** — that decomposes any enterprise task into a dependency-mapped DAG of specialized agents, executes them in topological order, enforces human approval gates for risky actions, and delivers an executive-grade briefing.

### Key Differentiators vs Standard RAG

| Feature | Standard RAG | This Platform |
|---|---|---|
| Planning | ❌ | ✅ Planner + Task Decomposer |
| Retry logic | ❌ | ✅ Automatic with max retries |
| Human oversight | ❌ | ✅ Confidence-gated approval |
| Audit trail | ❌ | ✅ Full timeline + agent logs |
| LLM backend | Cloud only | ✅ NVIDIA NIM (local or cloud) |

### ✅ Evaluation Results (100% Pass Rate)
| Test Case | Status | Iterations |
|---|---|---|
| General Architecture Query | **PASS** | 1 |
| Missing Fact → Feedback Loop | **PASS** | 2 |
| Simple Role Query | **PASS** | 1 |
| Invalid doc_id → 404 | **PASS** | — |

> 📋 See [`HACKATHON.md`](./HACKATHON.md) for the full judge quick-start guide.

---

## 🌌 Platform Overview & Architecture

Unlike linear search engines, this platform operates as a Cognitive Directed Acyclic Graph (DAG) manager.

```
                  ┌──────────────────────┐
                  │     User Prompt      │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │   Supervisor Agent   │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │    Planner Agent     │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │   Task Decomposer    │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │    Workflow Agent    │
                  └──────────┬───────────┘
                             ▼
                  ┌──────────────────────┐
                  │   Execution Agent    │◄────────────────────────┐
                  └──────────┬───────────┘                         │
                             ▼                                     │
            ┌────────────────┴────────────────┐                    │
            ▼                                 ▼                    │
┌──────────────────────┐           ┌──────────────────────┐        │
│   Knowledge Agent    │           │      Tool Agent      │        │
│ (FAISS Vector RAG)   │           │ (Mocked Connectors)  │        │
└──────────┬───────────┘           └──────────┬───────────┘        │
           │                                  │                    │
           └────────────────┬─────────────────┘                    │
                            ▼                                      │
                  ┌──────────────────────┐                         │
                  │    Decision Agent    │                         │
                  └──────────┬───────────┘                         │
                            ├─── [Confidence Low] ────────────────┤
                            │    (Halts & Asks Approval)           │
                            │                                      │
                            └─── [Confidence High] ────────┐       │
                                 (Proceeds to Report)      │       │
                                                           ▼       │
                                                 ┌─────────────────┴────┐
                                                 │ Human Approval Gate  │
                                                 └──────────────────────┘
                                                           │
                                                      [Approved]
                                                           │
                                                           ▼
                                                 ┌──────────────────────┐
                                                 │   Reporting Agent    │
                                                 └──────────┬───────────┘
                                                           ▼
                                                 ┌──────────────────────┐
                                                 │  Executive Briefing  │
                                                 └──────────────────────┘
```

---

## 🛠️ Specialized Agent Ecosystem

1. **Supervisor Agent**: The master coordinator. Manages session records, tracks execution steps, triggers loop advancements, and logs state transitions.
2. **Planner Agent**: Reuses the core planner to analyze user prompts and split them into 2-5 technical sub-queries.
3. **Task Decomposer**: Splits high-level goals into concrete, dependency-mapped task items (edges/nodes) targeting specific agents.
4. **Workflow Agent**: Performs topological sorting to order tasks by dependencies, handles execution tracking, and triggers step retries.
5. **Execution Agent**: Dispatches active tasks to the Knowledge Base (RAG) or Tool connectors.
6. **Knowledge Agent**: Executes FAISS-backed query matching using NLTK and Sentence Transformers.
7. **Tool Agent**: Exposes connectors (SQL Databases, Filesystem writing, Web Search pings, email notifications, calendar edits).
8. **Decision Agent**: Evaluates progress and results. Assigns confidence ratings (0.0 to 1.0) and forces human approval if thresholds are missed or risky actions are pending.
9. **Human Approval Agent**: Registers manual confirmation checkpoints, pausing execution until the operator releases the gate.
10. **Reporting Agent**: Aggregates the audit logs and writes an authoritative executive summary with citations and risk listings.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API Key (added in backend `.env`)

### 2. Backend Setup
```bash
cd agentic_rag_fastapi
python -m venv venv
venv\Scripts\activate   # Windows
source venv/bin/activate # Linux/Mac

pip install -r requirements.txt
```
Create/verify the `.env` file inside `agentic_rag_fastapi/`:
```env
GROQ_API_KEY=your_groq_api_key
```
Start the FastAPI server on port 8001:
```bash
uvicorn app:app --port 8001 --reload
```
API docs are available at: [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)

### 3. Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Open your browser to the local Vite portal at: [http://localhost:5173](http://localhost:5173)

---

## 📋 Demo Workflows

The platform comes pre-configured with 3 high-fidelity interactive demo workflows:

1. **Weekly AI Research Report (Enterprise Operations)**:
   - *Query*: `"Generate a weekly AI research report on Agentic RAG core architecture designs."`
   - *Workflow*: Planning ➔ Web Search ➔ Knowledge RAG ➔ Merge ➔ Human Approval Gate (due to external Web context validation) ➔ Write draft report ➔ Executive brief compilation.
2. **API Incident Investigation (Incident Response)**:
   - *Query*: `"Investigate the high latency incident reported on the API Gateway endpoint."`
   - *Workflow*: Database Log parser ➔ Knowledge Playbook search ➔ SRE Escalation analysis ➔ Human Approval Gate (Clearance for email alert dispatch) ➔ SRE Email dispatch ➔ Post-mortem report.
3. **Policy Compliance Audit (Knowledge Intelligence)**:
   - *Query*: `"Summarize the uploaded compliance policies and report any missing evidence logs."`
   - *Workflow*: Policy retrieval ➔ Compliance DB sync ➔ Sufficient context check (via Sufficient Context Agent) ➔ Gap Analysis report.

---

## 💎 Premium Design System

The portal has been completely overhauled with a futuristic dark Sci-Fi aesthetic:
- **ThreeBrain**: Interactive rotating 3D particle brain communicating agent pulses.
- **AgentGraph**: SVG/Canvas mapping of the 9 active agents showing glowing connection lines.
- **Timeline Performance HUD**: Real-time ticker logging agent clock times, confidence scores, and system iterations.
- **Human Approval Portal**: In-line gold glowing clearance checkpoints with override comments and resume handles.
- **Executive Report Panel**: Professional markdown rendering with metrics indicators and citation drawers.
