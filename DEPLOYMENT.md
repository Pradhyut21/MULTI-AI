# Deployment Instructions

This guide provides instructions for deploying the **Enterprise Autonomous Multi-Agent Platform** on localized developer machines, RTX workstations, and enterprise cloud servers.

---

## 1. Local/RTX Workstation Deployment

Ensure Node.js 18+ and Python 3.10+ are installed.

### Step A: Configure Environment Variables
Inside `agentic_rag_fastapi/.env`, define the API parameters:
```env
GROQ_API_KEY=gsk_...
# If deploying on an NVIDIA RTX workstation with NIMs:
# NVIDIA_NIM_URL=http://localhost:8000/v1
# NVIDIA_API_KEY=nvapi-...
```

### Step B: Build and Start Backend
```bash
cd agentic_rag_fastapi
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --host 127.0.0.1 --port 8001 --reload
```

### Step C: Build and Start Frontend
```bash
cd ../frontend
npm install
npm run dev
```

---

## 2. NVIDIA NIM Integration (Production LLM / Embedding)

To swap the default cloud APIs (Groq llama-3.3) for local NVIDIA NIMs running on RTX GPUs:

### A. Swap LLM Generation in `llm.py`
Modify `agentic_rag_fastapi/agents/llm.py` to target the NIM endpoint:
```python
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

# Point to the local NIM instance
NIM_BASE_URL = os.getenv("NIM_BASE_URL", "http://localhost:8000/v1")
NIM_API_KEY = os.getenv("NIM_API_KEY", "not-needed-if-local")

client = OpenAI(base_url=NIM_BASE_URL, api_key=NIM_API_KEY)

def safe_generate(prompt: str, temperature: float = 0):
    response = client.chat.completions.create(
        model="meta/llama3-70b-instruct", # NIM model identifier
        messages=[{"role": "user", "content": prompt}],
        temperature=temperature
    )
    return response.choices[0].message.content.strip()
```

### B. Swap Sentence Transformers for NVIDIA NIM Embeddings
Modify `agentic_rag_fastapi/rag/embeddings.py` to query NeMo Retriever embedding NIMs instead of loading the Hugging Face `all-MiniLM-L6-v2` model locally on CPU.

---

## 3. Production Hardening Checklist

1. **Enable Authentication**: Add JWT checks or API Key guards to the `/api/workflows/*` routes.
2. **Database Persistence**: Swap the default in-memory dictionary `workflow_db` in `supervisor.py` for a persistent PostgreSQL or MongoDB store to ensure workflows survive backend restarts.
3. **CORS Configuration**: Restrict the `allow_origins` array in `app.py` to the production domain instead of `["*"]`.
4. **Daemon Control**: Run the FastAPI backend using `gunicorn` with `uvicorn` workers and manage it with `systemd` or `pm2`:
   ```bash
   gunicorn -w 4 -k uvicorn.workers.UvicornWorker app:app --bind 127.0.0.1:8001
   ```
