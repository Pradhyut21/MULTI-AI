import logging
from collections import deque

logger = logging.getLogger("agentic_rag.workflow_agent")

def sequence_tasks(tasks: list) -> list:
    """
    Sequences tasks based on topological sorting of dependencies.
    """
    logger.info("Sequencing tasks using topological sorting.")
    
    # Map of ID to task
    task_map = {t["id"]: t for t in tasks}
    
    # Adjacency list and in-degrees
    adj = {t["id"]: [] for t in tasks}
    in_degree = {t["id"]: 0 for t in tasks}
    
    for t in tasks:
        deps = t.get("dependencies", [])
        for dep in deps:
            if dep in adj:
                adj[dep].append(t["id"])
                in_degree[t["id"]] += 1
            else:
                # If dependency is external/missing, we ignore or log warning
                logger.warning(f"Task {t['id']} has unresolved dependency: {dep}")
                
    # Topological sort (Kahn's algorithm)
    queue = deque([t_id for t_id in in_degree if in_degree[t_id] == 0])
    ordered_ids = []
    
    # To keep initial order as a tie-breaker, sort the queue initially if needed,
    # but deque is fine.
    while queue:
        u = queue.popleft()
        ordered_ids.append(u)
        for v in adj[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                queue.append(v)
                
    # Check if there was a cycle
    if len(ordered_ids) != len(tasks):
        logger.error("Cyclic dependencies detected in task list! Using default sequential order.")
        return tasks  # Fallback to original order
        
    ordered_tasks = [task_map[t_id] for t_id in ordered_ids]
    logger.info(f"Topological sorting completed. Sequence: {[t['id'] for t in ordered_tasks]}")
    return ordered_tasks

class WorkflowAgent:
    def __init__(self, run_id: str, tasks: list):
        self.run_id = run_id
        self.raw_tasks = tasks
        self.ordered_tasks = sequence_tasks(tasks)
        self.task_states = {t["id"]: {"status": "pending", "output": None, "retries": 0} for t in tasks}
        self.current_step_index = 0
        
    def get_current_task(self):
        if self.current_step_index < len(self.ordered_tasks):
            return self.ordered_tasks[self.current_step_index]
        return None
        
    def mark_task_in_progress(self, task_id: str):
        if task_id in self.task_states:
            self.task_states[task_id]["status"] = "in_progress"
            
    def mark_task_completed(self, task_id: str, output: dict):
        if task_id in self.task_states:
            self.task_states[task_id]["status"] = "completed"
            self.task_states[task_id]["output"] = output
            
    def mark_task_failed(self, task_id: str, error: str, max_retries: int = 1):
        if task_id in self.task_states:
            state = self.task_states[task_id]
            if state["retries"] < max_retries:
                state["retries"] += 1
                state["status"] = "pending"  # Reset to retry
                logger.info(f"Task {task_id} failed with error: {error}. Retrying ({state['retries']}/{max_retries})...")
            else:
                state["status"] = "failed"
                state["output"] = {"error": error}
                logger.error(f"Task {task_id} failed permanently: {error}")
                
    def mark_task_paused(self, task_id: str, reason: str):
        if task_id in self.task_states:
            self.task_states[task_id]["status"] = "paused"
            self.task_states[task_id]["output"] = {"paused_reason": reason}
            
    def is_completed(self) -> bool:
        return self.current_step_index >= len(self.ordered_tasks)
        
    def advance(self):
        self.current_step_index += 1
        
    def get_serializable_state(self) -> dict:
        steps_info = []
        for task in self.ordered_tasks:
            t_id = task["id"]
            state = self.task_states[t_id]
            steps_info.append({
                "id": t_id,
                "agent": task["agent"],
                "action": task["action"],
                "parameters": task["parameters"],
                "dependencies": task.get("dependencies", []),
                "status": state["status"],
                "output": state["output"]
            })
        return {
            "run_id": self.run_id,
            "current_step_index": self.current_step_index,
            "is_completed": self.is_completed(),
            "steps": steps_info
        }
