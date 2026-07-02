# API Endpoints Documentation

This document describes the endpoints exposed by the **Enterprise Autonomous Multi-Agent API**.

The server is configured to run at `http://127.0.0.1:8001` by default to integrate with the Vite React application.

---

## 1. Autonomous Workflow Endpoints

### Start Workflow Run
- **Route**: `POST /api/workflows/start`
- **Request Body**:
  ```json
  {
    "query": "string (the user prompt)",
    "workflow_type": "string (auto | research | incident | compliance)",
    "doc_id": "string (optional - active ingestion ID)"
  }
  ```
- **Response**: Returns the serialized workflow run state, initiating execution.

---

### Poll Workflow Status
- **Route**: `GET /api/workflows/{run_id}`
- **Response**: Returns the current status (`running`, `paused_for_approval`, `completed`, `failed`, `rejected`), steps completed, performance parameters, and the final report if finished.
- *Note*: If the workflow is in the `running` state, polling this endpoint will trigger the Supervisor to advance execution.

---

### Approve Pending Step
- **Route**: `POST /api/workflows/{run_id}/approve`
- **Request Body**:
  ```json
  {
    "comments": "string (optional comments / operator instructions)"
  }
  ```
- **Response**: Completes the pending human approval gate, advances the task pointer, and resumes execution.

---

### Reject Workflow
- **Route**: `POST /api/workflows/{run_id}/reject`
- **Request Body**:
  ```json
  {
    "comments": "string (optional rejection notes)"
  }
  ```
- **Response**: Terminates execution immediately and sets status to `rejected`.

---

### List All Workflows
- **Route**: `GET /api/workflows`
- **Response**: Returns an array of all active and historical workflow states stored in-memory.

---

## 2. Ingestion & Document Management Endpoints

### Upload & Index Document
- **Route**: `POST /upload-doc`
- **Multipart Form**:
  - `file`: PDF or DOCX file object.
- **Response**:
  ```json
  {
    "message": "Document indexed successfully",
    "doc_id": "hex_string",
    "file_name": "filename.docx",
    "num_chunks": 12
  }
  ```

---

### List Indexed Documents
- **Route**: `GET /documents`
- **Response**: Returns metadata entries for all registered documents, including upload paths, indices, and chunk sizes.

---

### Delete Document Registry
- **Route**: `DELETE /documents/{doc_id}`
- **Response**: Deletes index files, chunk pickles, uploaded files, and evicts vector stores from memory cache.

---

## 3. Standard RAG Endpoints (Legacy Integration)

### Agentic RAG Ask
- **Route**: `POST /ask`
- **Request Body**: `QueryRequest`
- **Response**: Runs the 5-phase Agentic RAG loop on the target document index.

---

### Vanilla RAG Ask
- **Route**: `POST /vanilla-ask`
- **Request Body**: `QueryRequest`
- **Response**: Runs standard retrieval and synthesis for quick comparisons.
