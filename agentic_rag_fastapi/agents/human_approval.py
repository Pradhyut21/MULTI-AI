import logging
from datetime import datetime

logger = logging.getLogger("agentic_rag.human_approval")

class HumanApprovalAgent:
    """
    Manages the pausing, persistence, and resumption of workflows requiring manual human operator clearance.
    """
    def __init__(self):
        self.pending_approvals = {}

    def request_approval(self, run_id: str, task_id: str, reason: str, workflow_snapshot: dict) -> dict:
        """
        Registers a new approval gate request and returns the serialized approval request object.
        """
        logger.info(f"Human Approval requested for run {run_id}, task {task_id}. Reason: {reason}")
        approval_id = f"app_{run_id}_{task_id}"
        
        payload = {
            "approval_id": approval_id,
            "run_id": run_id,
            "task_id": task_id,
            "reason": reason,
            "requested_at": datetime.utcnow().isoformat() + "Z",
            "status": "pending",
            "operator_comments": None,
            "decided_at": None
        }
        
        self.pending_approvals[approval_id] = {
            "payload": payload,
            "snapshot": workflow_snapshot
        }
        
        return payload

    def approve(self, approval_id: str, comments: str = "") -> dict:
        """
        Resolves a pending approval with 'approved' status.
        """
        if approval_id not in self.pending_approvals:
            raise ValueError(f"Approval ID {approval_id} not found.")
            
        record = self.pending_approvals[approval_id]
        record["payload"]["status"] = "approved"
        record["payload"]["operator_comments"] = comments
        record["payload"]["decided_at"] = datetime.utcnow().isoformat() + "Z"
        
        logger.info(f"Approval ID {approval_id} approved. Operator comments: '{comments}'")
        return record

    def reject(self, approval_id: str, comments: str = "") -> dict:
        """
        Resolves a pending approval with 'rejected' status.
        """
        if approval_id not in self.pending_approvals:
            raise ValueError(f"Approval ID {approval_id} not found.")
            
        record = self.pending_approvals[approval_id]
        record["payload"]["status"] = "rejected"
        record["payload"]["operator_comments"] = comments
        record["payload"]["decided_at"] = datetime.utcnow().isoformat() + "Z"
        
        logger.warning(f"Approval ID {approval_id} rejected by human operator. Comments: '{comments}'")
        return record

    def get_approval_details(self, approval_id: str) -> dict:
        if approval_id in self.pending_approvals:
            return self.pending_approvals[approval_id]["payload"]
        return None
        
# Global singleton instance
human_approval_manager = HumanApprovalAgent()
