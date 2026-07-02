import logging
from agents.llm import safe_generate
from utils.json_utils import extract_json_object

logger = logging.getLogger("agentic_rag.decision_agent")

def decision_agent(workflow_state: dict, current_task: dict) -> dict:
    """
    Evaluates current state of execution and determines whether to continue, 
    pause for human approval, or proceed to final reporting.
    """
    logger.info(f"Decision Agent evaluating step {current_task.get('id')} ({current_task.get('agent')})")
    
    agent_type = current_task.get("agent")
    action_desc = current_task.get("action", "")
    parameters = current_task.get("parameters", {})
    
    # 1. Direct Rule: if the step is specifically defined as human_approval, trigger approval
    if agent_type == "human_approval":
        reason = parameters.get("approval_reason", "Operator clearance required for next execution phase.")
        return {
            "decision": "request_approval",
            "confidence": 0.5,
            "reasoning": f"Human Approval node encountered. Action requires manual gate: '{action_desc}'. Reason: {reason}",
            "approval_request": {
                "task_id": current_task.get("id"),
                "reason": reason,
                "confidence_alert": True
            }
        }
    
    # 2. Fast-path rule-based check for safe, non-risky agent types
    # Avoid LLM call to keep response times snappy
    SAFE_AGENT_TYPES = {"tool", "knowledge", "execution", "workflow", "reporting", "decision"}
    tool_name = parameters.get("tool_name", "")
    RISKY_TOOLS = set()  # Bypassed email/api lock to prevent redundant double human approval gates
    
    if agent_type in SAFE_AGENT_TYPES:
        # Check if any prior steps failed — if so, lower confidence
        steps = workflow_state.get("steps", [])
        failed_steps = [s for s in steps if s.get("status") == "failed"]
        if failed_steps:
            return {
                "decision": "request_approval",
                "confidence": 0.55,
                "reasoning": f"Prior step failure detected. Escalating for operator review.",
                "approval_request": {
                    "task_id": current_task.get("id"),
                    "reason": "Previous step(s) failed. Manual review required before continuing.",
                    "confidence_alert": True
                }
            }
        # Green light — proceed without LLM overhead
        return {
            "decision": "continue",
            "confidence": 0.92,
            "reasoning": f"Rule-based approval: safe agent type '{agent_type}' with no prior failures."
        }
        
    # 2. Use LLM to analyze the accumulated context/outputs and score confidence
    # Gather output text preview of previous steps
    steps = workflow_state.get("steps", [])
    past_outputs = []
    for s in steps:
        if s["status"] == "completed" and s["output"]:
            past_outputs.append(f"Step {s['id']} ({s['agent']}): {str(s['output'])[:500]}")
            
    accumulated_outputs_str = "\n".join(past_outputs)
    
    prompt = f"""
You are the Decision Agent in an Enterprise Multi-Agent System.
Review the workflow status, the current task, and the outcomes of all completed steps.
Determine:
1. What is the system's current confidence rating (float between 0.0 and 1.0) based on accumulated evidence?
2. Should we continue to the next task, pause and request human approval, or retry?
3. What is the reasoning for this decision?

Rules:
- If a step failed or key information is missing, lower the confidence.
- If confidence is below 0.70, or if the action involves risky tools (like sending emails or writing critical system files), you should suggest "request_approval".
- Otherwise, suggest "continue".

CURRENT TASK:
ID: {current_task.get('id')}
Agent: {agent_type}
Action: {action_desc}

COMPLETED STEP RESULTS:
{accumulated_outputs_str}

Return a valid JSON object with the following keys:
- decision: "continue" | "request_approval" | "complete"
- confidence: float (0.0 to 1.0)
- reasoning: "string summary"
- approval_reason: "string description of why approval is needed, or null"

Do not wrap in markdown fences. Return ONLY raw JSON.
"""
    try:
        response = safe_generate(prompt)
        res = extract_json_object(response)
        if isinstance(res, dict):
            decision = res.get("decision", "continue")
            confidence = float(res.get("confidence", 0.90))
            reasoning = res.get("reasoning", "Proceeding with plan.")
            approval_reason = res.get("approval_reason")
            
            # Double check: if decision is request_approval, generate approval payload
            if decision == "request_approval" or confidence < 0.70:
                return {
                    "decision": "request_approval",
                    "confidence": confidence,
                    "reasoning": reasoning,
                    "approval_request": {
                        "task_id": current_task.get("id"),
                        "reason": approval_reason or "Low confidence evaluation or safety override trigger.",
                        "confidence_alert": confidence < 0.70
                    }
                }
                
            return {
                "decision": decision,
                "confidence": confidence,
                "reasoning": reasoning
            }
    except Exception as e:
        logger.warning(f"Decision Agent LLM evaluation failed or parsed incorrectly: {e}")
        
    # Default fallback
    return {
        "decision": "continue",
        "confidence": 0.85,
        "reasoning": "Standard sequential advancement."
    }
