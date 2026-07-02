# 🏆 NVIDIA Hackathon Submission — Quick Judge Guide

> **Project**: Enterprise Autonomous Multi-Agent Intelligence Platform  
> **LLM**: NVIDIA NIM (`meta/llama-3.1-70b-instruct`) via `integrate.api.nvidia.com`  
> **Stack**: FastAPI · React + Vite · FAISS · Sentence Transformers · NVIDIA NIM

---

## 🎯 Problem We Solve

Enterprise teams waste hours manually coordinating research, incident response, and compliance audits across siloed tools. Standard RAG systems answer one question at a time — they can't plan, delegate, retry, or escalate.

**Our platform** replaces that with an **Autonomous Multi-Agent Orchestration Engine** — powered by NVIDIA NIM — that decomposes any enterprise task into a DAG of specialized agents, executes them in dependency order, enforces human approval gates for risky actions, and delivers an executive-grade report.

---

## ⚡ NVIDIA NIM Integration

| Component | Model / Service |
|---|---|
| All LLM Calls (Planning, Synthesis, Decision, Reporting) | `meta/llama-3.1-70b-instruct` via NVIDIA NIM API |
| Embeddings | `sentence-transformers/all-MiniLM-L6-v2` (local) |
| Fallback Provider | Groq `llama-3.3-70b-versatile` (if NIM key not set) |

**Verify NIM is active** — after starting the backend, hit:
```
GET http://127.0.0.1:8001/health
```
Expected response:
```json
{
  "status": "ok",
  "version": "3.0",
  "llm_provider": "NVIDIA NIM",
  "llm_model": "meta/llama-3.1-70b-instruct",
  "platform": "Enterprise Autonomous Multi-Agent Intelligence Platform"
}
```

---

## 🚀 5-Minute Setup

```bash
# 1. Backend
cd agentic_rag_fastapi
cp .env.example .env        # Add your NVIDIA_API_KEY
pip install -r requirements.txt
uvicorn app:app --port 8001 --reload

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
# → Open http://localhost:5173
```

---

## 🤖 10 Specialized Agents

| # | Agent | Role |
|---|---|---|
| 1 | **Supervisor** | Master coordinator — session logs, state transitions, governance |
| 2 | **Planner** | Breaks user query into 2–5 technical sub-goals |
| 3 | **Task Decomposer** | Translates goals into a dependency-mapped execution DAG |
| 4 | **Workflow Agent** | Topological sort (Kahn's algorithm) — sequences tasks by dependency |
| 5 | **Execution Agent** | Dispatches tasks to Knowledge or Tool agents |
| 6 | **Knowledge Agent** | FAISS-backed semantic retrieval with Sentence Transformers |
| 7 | **Tool Agent** | Enterprise connectors: SQL DB, Web Search, Filesystem, Email, Calendar |
| 8 | **Decision Agent** | Assigns confidence scores (0.0–1.0) — triggers human gate if < threshold |
| 9 | **Human Approval Agent** | Pauses workflow, saves snapshot, waits for operator clearance |
| 10 | **Reporting Agent** | Compiles executive brief with citations, audit trail, and risk assessment |

---

## 🧪 Evaluation Results (100% Pass Rate)

| Test Case | Expected | Result | Status |
|---|---|---|---|
| General Architecture Query | Sufficient context | ✅ Sufficient | **PASS** |
| Missing Fact Query (latency metrics) | Insufficient → fallback loop | ✅ Correctly triggered 2nd iteration | **PASS** |
| Simple Role Query | Sufficient context | ✅ Sufficient (1 iteration) | **PASS** |
| Invalid doc_id | 404 error | ✅ 404 returned | **PASS** |

> Full results: [`evaluation_report.json`](./evaluation_report.json)

---

## 🎬 3 Live Demo Workflows

### 1. Weekly AI Research Report
```
Query: "Generate a weekly AI research report on Agentic RAG core architecture designs."
```
Flow: Planning → Web Search → Knowledge RAG → Merge → **Human Approval Gate** → Report

### 2. API Incident Investigation
```
Query: "Investigate the high latency incident reported on the API Gateway endpoint."
```
Flow: DB Log Parser → Knowledge Playbook → SRE Analysis → **Human Approval Gate** → Email Dispatch → Post-Mortem

### 3. Policy Compliance Audit
```
Query: "Summarize the uploaded compliance policies and report any missing evidence logs."
```
Flow: Policy Retrieval → Compliance DB Sync → Gap Analysis → Report *(no approval gate — confidence high)*

---

## 💎 Key Differentiators vs Standard RAG

| Feature | Standard RAG | This Platform |
|---|---|---|
| Query handling | Single shot | Multi-agent DAG orchestration |
| Planning | ❌ | ✅ Planner + Task Decomposer |
| Retry logic | ❌ | ✅ Automatic with max_retries |
| Human oversight | ❌ | ✅ Confidence-gated approval |
| Audit trail | ❌ | ✅ Full timeline + agent logs |
| Report output | Raw text | ✅ Structured executive brief |
| LLM backend | Cloud only | ✅ NVIDIA NIM (local or cloud) |

---

## 📁 Project Structure

```
Enterprise_Autonomous_MultiAgent_System/
├── agentic_rag_fastapi/        # FastAPI backend
│   ├── agents/                 # All 10 specialized agents
│   ├── rag/                    # FAISS ingestion, embeddings, retrieval
│   ├── app.py                  # API routes
│   └── evaluation_report.json  # Test results
├── frontend/                   # React + Vite dashboard
│   └── src/components/         # ThreeBrain, AgentGraph, TaskChecklist, etc.
├── README.md
├── ARCHITECTURE.md
├── API_DOCUMENTATION.md
└── DEPLOYMENT.md
```

