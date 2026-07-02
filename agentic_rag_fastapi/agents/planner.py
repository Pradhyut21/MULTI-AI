from agents.llm import safe_generate
from utils.json_utils import extract_json_object

# Pre-defined sub-query plans for known demo workflow types — instant, no LLM call needed
_FAST_PLANS = {
    "health": [
        "What are the current air quality readings in Zone 4?",
        "What are the health risk thresholds for air quality sensors?",
        "What emergency advisory protocols apply to high pollution readings?",
        "What action should be taken when air quality exceeds safe limits?",
    ],
    "solar": [
        "What is the current solar energy reserve status?",
        "Which grid zones are experiencing power shortfall?",
        "What is the protocol for rerouting power from solar reserves?",
        "What safety checks are required before grid power transfer?",
    ],
    "transit": [
        "What is the current transit congestion status?",
        "What alternate routing options are available?",
        "What is the protocol for activating emergency detour routes?",
        "What notifications are required for transit congestion events?",
    ],
    "incident": [
        "What error logs are present for the affected service?",
        "What is the standard incident response playbook?",
        "What escalation actions are required for critical incidents?",
        "Who needs to be notified in case of service degradation?",
    ],
    "research": [
        "What are the latest developments in agentic AI systems?",
        "What are the key architectural components of RAG systems?",
        "What best practices exist for multi-agent coordination?",
    ],
}


def planner_agent(query: str, workflow_type: str = "auto"):
    """
    Break a user query into focused sub-questions.
    Uses fast pre-defined plans for known workflow types to avoid LLM latency.
    Falls back to LLM for custom/unknown queries.
    """
    # Fast path: use pre-defined plan for known workflow types
    if workflow_type and workflow_type in _FAST_PLANS:
        return _FAST_PLANS[workflow_type]

    # Keyword-based fast detection for common demo queries
    q_lower = query.lower()
    if "air quality" in q_lower or "health warning" in q_lower or "zone 4" in q_lower:
        return _FAST_PLANS["health"]
    if "solar" in q_lower or "grid" in q_lower or "energy" in q_lower:
        return _FAST_PLANS["solar"]
    if "transit" in q_lower or "congestion" in q_lower or "traffic" in q_lower:
        return _FAST_PLANS["transit"]
    if "incident" in q_lower or "latency" in q_lower or "spike" in q_lower:
        return _FAST_PLANS["incident"]
    if "research" in q_lower or "weekly" in q_lower or "report" in q_lower:
        return _FAST_PLANS["research"]

    # LLM fallback for unknown queries
    prompt = f"""
You are a Planner Agent in an Agentic RAG system.

Break the user's query into 2 to 5 focused sub-questions that would help retrieve the required information.
Return ONLY a valid JSON array of strings.
Do not add any explanation.

User Query:
{query}
"""
    response = safe_generate(prompt)

    try:
        sub_queries = extract_json_object(response)
        if isinstance(sub_queries, list):
            return [str(x) for x in sub_queries]
    except Exception:
        pass

    return [query]
