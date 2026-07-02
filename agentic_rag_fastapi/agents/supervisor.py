import os
import uuid
import json
import logging
from datetime import datetime
from agents.planner import planner_agent
from agents.task_decomposer import task_decomposer_agent
from agents.workflow_agent import WorkflowAgent
from agents.decision_agent import decision_agent
from agents.execution_agent import execution_agent
from agents.reporting_agent import reporting_agent
from agents.human_approval import human_approval_manager

logger = logging.getLogger("agentic_rag.supervisor")

# In-memory storage for active workflow runs
workflow_db = {}

# Persistence path — survives backend restarts
WORKFLOW_STORE_PATH = os.path.join("data", "workflow_store.json")
os.makedirs("data", exist_ok=True)

def _persist_workflow(run_id: str, run):
    """Serialize and persist a single workflow run to disk."""
    try:
        store = {}
        if os.path.exists(WORKFLOW_STORE_PATH):
            with open(WORKFLOW_STORE_PATH, "r", encoding="utf-8") as f:
                store = json.load(f)
        store[run_id] = serialize_run(run)
        with open(WORKFLOW_STORE_PATH, "w", encoding="utf-8") as f:
            json.dump(store, f, indent=2, default=str)
    except Exception as e:
        logger.warning(f"Could not persist workflow {run_id} to disk: {e}")

class WorkflowRun:
    def __init__(self, run_id: str, query: str, selected_workflow: str, doc_id: str = None):
        self.run_id = run_id
        self.query = query
        self.selected_workflow = selected_workflow
        self.doc_id = doc_id
        self.status = "initialized"  # initialized, running, paused_for_approval, completed, rejected, failed
        self.created_at = datetime.utcnow().isoformat() + "Z"
        self.updated_at = self.created_at
        self.sub_queries = []
        
        # State agents
        self.workflow_manager = None
        self.approval_payload = None
        
        # Performance/Log data
        self.confidence = 1.0
        self.iterations = 0
        self.timeline = []
        self.report = None
        
    def add_timeline_event(self, agent: str, message: str, level: str = "INFO"):
        self.timeline.append({
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "agent": agent,
            "message": message,
            "level": level
        })
        self.updated_at = datetime.utcnow().isoformat() + "Z"

def create_workflow(query: str, selected_workflow: str, doc_id: str = None) -> str:
    """
    Supervisor Agent initializes a workflow run, triggers planning, decomposition, and sequencing.
    """
    run_id = f"run_{uuid.uuid4().hex[:8]}"
    logger.info(f"Supervisor Agent initializing workflow: {run_id} for query: '{query}'")
    
    run = WorkflowRun(run_id, query, selected_workflow, doc_id)
    run.add_timeline_event("supervisor", f"Workflow request received: '{query}'")
    
    # 1. Planner Agent: breaking query into sub-questions
    run.add_timeline_event("planner", "Analyzing user request and generating sub-questions.")
    sub_queries = planner_agent(query, selected_workflow)
    run.sub_queries = sub_queries
    run.add_timeline_event("planner", f"Planning complete. Sub-queries: {sub_queries}")
    
    # 2. Task Decomposer Agent: splitting sub-queries into task DAG
    run.add_timeline_event("task_decomposer", "Decomposing queries into discrete execution graph.")
    tasks = task_decomposer_agent(query, sub_queries, selected_workflow)
    run.add_timeline_event("task_decomposer", f"Decomposition complete. Generated {len(tasks)} steps.")
    
    # 3. Initialize Workflow Agent
    run.workflow_manager = WorkflowAgent(run_id, tasks)
    run.status = "running"
    run.add_timeline_event("workflow_agent", "Tasks sequenced and dependency sort completed.")
    
    workflow_db[run_id] = run
    _persist_workflow(run_id, run)
    return run_id

def step_workflow(run_id: str, embedding_model, vector_store) -> dict:
    """
    Runs the execution loop of the workflow until completion, failure, or approval pause.
    """
    run = workflow_db.get(run_id)
    if not run:
        raise ValueError(f"Workflow run {run_id} not found.")
        
    if run.status not in ["running", "initialized", "reporting"]:
        return run.get_serializable_state() if hasattr(run, "get_serializable_state") else serialize_run(run)
        
    run.status = "running"
    manager = run.workflow_manager
    
    logger.info(f"Supervisor executing run loop for workflow: {run_id}")
    run.add_timeline_event("supervisor", "Autonomous execution loop active.")
    
    while run.status == "running":
        task = manager.get_current_task()
        
        # If no tasks remaining, run reporting agent (only once)
        if not task:
            if run.status == "reporting":
                # Already running reporting — just return current state, don't re-call
                return serialize_run(run)
            run.status = "reporting"
            run.add_timeline_event("reporting_agent", "All tasks completed. Compiling final briefing.")
            _persist_workflow(run_id, run)
            workflow_state = serialize_run(run)
            report = reporting_agent(workflow_state)
            run.report = report
            run.status = "completed"
            run.confidence = report.get("confidence_score", 1.0)
            run.add_timeline_event("supervisor", "Workflow executed successfully.", "SUCCESS")
            _persist_workflow(run_id, run)
            break
            
        task_id = task["id"]
        agent_type = task["agent"]
        action_desc = task["action"]
        
        # 1. Decision Agent check before starting step
        run.add_timeline_event("decision_agent", f"Evaluating confidence parameters for task: {task_id}")
        workflow_state = serialize_run(run)
        decision_res = decision_agent(workflow_state, task)
        run.confidence = decision_res.get("confidence", run.confidence)
        
        if decision_res["decision"] == "request_approval":
            run.status = "paused_for_approval"
            reason = decision_res.get("approval_request", {}).get("reason", "Verification Check Required")
            
            # Pause workflow state
            manager.mark_task_paused(task_id, reason)
            approval_payload = human_approval_manager.request_approval(run_id, task_id, reason, workflow_state)
            run.approval_payload = approval_payload
            
            run.add_timeline_event("human_approval", f"Execution PAUSED. Awaiting operator authorization: {reason}", "WARNING")
            logger.info(f"Workflow {run_id} paused for approval on task {task_id}.")
            break
            
        # 2. Execution Agent: run task
        run.add_timeline_event(agent_type, f"Executing: '{action_desc}'")
        manager.mark_task_in_progress(task_id)
        run.iterations += 1
        
        # Execute task using RAG vector store or Tool connectors
        result = execution_agent(task, embedding_model, vector_store, run.doc_id)
        
        if result.get("status") == "success":
            manager.mark_task_completed(task_id, result)
            run.add_timeline_event(agent_type, f"Task completed: {task_id}", "SUCCESS")
            manager.advance()
            _persist_workflow(run_id, run)
            break
        else:
            # Handle failure
            error_msg = result.get("error", "Unknown error")
            run.add_timeline_event(agent_type, f"Task failure: {error_msg}", "ERROR")
            
            # Retry mechanism
            manager.mark_task_failed(task_id, error_msg, max_retries=1)
            # Check if task is reset to pending or set to failed
            task_state = manager.task_states[task_id]
            if task_state["status"] == "failed":
                run.status = "failed"
                run.add_timeline_event("supervisor", f"Workflow aborted due to fatal error in task {task_id}.", "ERROR")
            _persist_workflow(run_id, run)
            break
                
    return serialize_run(run)

def approve_workflow(run_id: str, comments: str = "", embedding_model = None, vector_store = None) -> dict:
    """
    Approves the active approval gate, advances the task and resumes execution.
    """
    run = workflow_db.get(run_id)
    if not run:
        raise ValueError(f"Workflow run {run_id} not found.")
        
    # Handle duplicate/double-tap calls gracefully
    if run.status in ("running", "completed") and not run.approval_payload:
        logger.warning(f"Workflow run {run_id} is already approved or running. Returning current state.")
        return serialize_run(run)
        
    if run.status != "paused_for_approval" or not run.approval_payload:
        raise ValueError(f"Workflow run {run_id} is not in paused_for_approval state.")
        
    approval_id = run.approval_payload["approval_id"]
    approval_record = human_approval_manager.approve(approval_id, comments)
    
    # Update task state in workflow manager to completed
    task_id = run.approval_payload["task_id"]
    run.workflow_manager.mark_task_completed(task_id, {
        "status": "success",
        "comments": comments,
        "operator_approval": "approved"
    })
    
    run.workflow_manager.advance()
    run.approval_payload = None
    run.status = "running"
    run.add_timeline_event("human_approval", f"Clearance APPROVED by operator. Comments: '{comments}'", "SUCCESS")
    
    # Resume loop execution
    return step_workflow(run_id, embedding_model, vector_store)

def reject_workflow(run_id: str, comments: str = "") -> dict:
    """
    Rejects the active approval gate and aborts workflow execution.
    """
    run = workflow_db.get(run_id)
    if not run or run.status != "paused_for_approval" or not run.approval_payload:
        raise ValueError(f"Workflow run {run_id} is not in paused_for_approval state.")
        
    approval_id = run.approval_payload["approval_id"]
    approval_record = human_approval_manager.reject(approval_id, comments)
    
    task_id = run.approval_payload["task_id"]
    run.workflow_manager.mark_task_paused(task_id, f"Rejected: {comments}")
    run.approval_payload = None
    run.status = "rejected"
    run.add_timeline_event("human_approval", f"Clearance REJECTED. Workflow terminated. Comments: '{comments}'", "ERROR")
    
    return serialize_run(run)

def serialize_run(run: WorkflowRun) -> dict:
    """
    Helper to serialize a WorkflowRun object into a clean dictionary.
    """
    state = run.workflow_manager.get_serializable_state() if run.workflow_manager else {"steps": []}
    return {
        "run_id": run.run_id,
        "query": run.query,
        "selected_workflow": run.selected_workflow,
        "doc_id": run.doc_id,
        "status": run.status,
        "created_at": run.created_at,
        "updated_at": run.updated_at,
        "sub_queries": run.sub_queries,
        "confidence": run.confidence,
        "iterations": run.iterations,
        "timeline": run.timeline,
        "steps": state["steps"],
        "current_step_index": state.get("current_step_index", 0),
        "approval_payload": run.approval_payload,
        "report": run.report
    }

def get_workflows_list() -> list:
    return [serialize_run(r) for r in workflow_db.values()]
