import logging
from agents.llm import safe_generate
from utils.json_utils import extract_json_object

logger = logging.getLogger("agentic_rag.task_decomposer")

def task_decomposer_agent(query: str, plan_sub_queries: list, selected_workflow: str = "auto") -> list:
    """
    Decomposes high-level sub-queries or query template plans into discrete steps with dependencies.
    """
    logger.info(f"Decomposing tasks for query: '{query}' (Workflow target: {selected_workflow})")
    
    # 1. Provide structured templates for standard demo workflows to guarantee clean schema & reproducibility.
    # If the user selects a workflow template or we detect it in the query, we can seed or default to a high-fidelity plan, 
    # but still use the LLM to tailor details if appropriate, or return a robust schema directly.
    
    q_lower = query.lower()
    
    if selected_workflow == "research" or "research report" in q_lower or "weekly ai" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "knowledge",
                "action": "Retrieve internal documentation on agentic RAG structures",
                "parameters": {"query": "Agentic RAG architectural components and design"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "tool",
                "action": "Query search engines for recent 2026 developments in AI agents",
                "parameters": {"tool_name": "web_search", "query": "Autonomous multi agent supervisor pattern 2026"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Aggregate and sequence retrieved notes and search outputs",
                "parameters": {"merge_keys": ["step_1", "step_2"]},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Evaluate combined metrics and flag potential gaps for approval",
                "parameters": {"confidence_threshold": 0.85},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "human_approval",
                "action": "Obtain operator approval for draft compilation and publishing",
                "parameters": {"approval_reason": "Low compliance confidence / external web facts merge check Required"},
                "dependencies": ["step_4"]
            },
            {
                "id": "step_6",
                "agent": "execution",
                "action": "Save draft report to local workspace filesystem sandbox",
                "parameters": {"tool_name": "filesystem", "action": "write", "path": "weekly_ai_research_draft.txt"},
                "dependencies": ["step_5"]
            },
            {
                "id": "step_7",
                "agent": "reporting",
                "action": "Synthesize and render the final AI research executive summary",
                "parameters": {"report_title": "Weekly Autonomous Systems Briefing"},
                "dependencies": ["step_6"]
            }
        ]
        
    elif selected_workflow == "incident" or "incident" in q_lower or "latency" in q_lower or "latency spike" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "tool",
                "action": "Retrieve production API Gateway telemetry log table",
                "parameters": {"tool_name": "database", "query": "SELECT * FROM system_logs WHERE service='api-gateway' AND severity IN ('WARNING', 'ERROR', 'CRITICAL') LIMIT 10"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "knowledge",
                "action": "Search internal knowledge base for incident playbooks and latency mitigation",
                "parameters": {"query": "API Gateway latency spikes troubleshooting resolution playbooks"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Analyze error telemetry logs against retrieved operational playbooks",
                "parameters": {"input_telemetry": "step_1", "input_playbook": "step_2"},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Determine if severity level triggers on-call escalation",
                "parameters": {"escalation_severity": "critical"},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "human_approval",
                "action": "Acquire clearance to trigger alerts and send alert notifications",
                "parameters": {"approval_reason": "Escalation requires operator authorization for email broadcast"},
                "dependencies": ["step_4"]
            },
            {
                "id": "step_6",
                "agent": "execution",
                "action": "Dispatch emergency response dispatch message via email connector",
                "parameters": {"tool_name": "email", "recipient": "oncall.sre@enterprise.io", "subject": "[CRITICAL] Latency Spike Resolution Triggered", "body": "Operator approved playbook mitigation deployment."},
                "dependencies": ["step_5"]
            },
            {
                "id": "step_7",
                "agent": "reporting",
                "action": "Compile complete post-mortem incident report and log timeline",
                "parameters": {"incident_id": "INC-883904"},
                "dependencies": ["step_6"]
            }
        ]
        
    elif selected_workflow == "compliance" or "policy" in q_lower or "policies" in q_lower or "compliance" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "knowledge",
                "action": "Retrieve all uploaded policies and guardrail descriptions",
                "parameters": {"query": "Enterprise compliance policies AI guardrails and safety data standards"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "tool",
                "action": "Fetch listing of database active compliance files",
                "parameters": {"tool_name": "database", "query": "SELECT * FROM active_compliance_policies"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Sequence context validation and run policy sufficiency comparison",
                "parameters": {"context_sources": ["step_1", "step_2"]},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Evaluate context sufficiency check via Sufficient Context evaluator",
                "parameters": {"evaluate_context": True},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "reporting",
                "action": "Assemble full Compliance Gap Analysis report identifying missing evidence",
                "parameters": {"report_type": "Compliance Audit Output"},
                "dependencies": ["step_4"]
            }
        ]

    elif selected_workflow == "health" or "aqi" in q_lower or "air quality" in q_lower or "health warning" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "tool",
                "action": "Query Zone 4 air quality sensor log database table",
                "parameters": {"tool_name": "database", "query": "SELECT * FROM air_quality_sensor_logs WHERE zone='Zone 4' ORDER BY timestamp DESC LIMIT 5"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "knowledge",
                "action": "Retrieve air quality safety thresholds and citizen advisory standard guidelines",
                "parameters": {"query": "Zone 4 AQI safety limit thresholds and public alert advisory protocols"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Analyze current Zone 4 sensor metrics against regulatory safety thresholds",
                "parameters": {"sensor_inputs": "step_1", "policy_thresholds": "step_2"},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Assess risk score and evaluate if critical warning threshold has been breached",
                "parameters": {"confidence_threshold": 0.85},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "human_approval",
                "action": "Obtain operator approval for public health warning broadcast",
                "parameters": {"approval_reason": "AQI level indicates Red Alert - authorization required to send citizen warning broadcast"},
                "dependencies": ["step_4"]
            },
            {
                "id": "step_6",
                "agent": "execution",
                "action": "Dispatch community safety warning broadcast via emergency dispatch tool",
                "parameters": {"tool_name": "email", "recipient": "all.citizens@aetheris-community.gov", "subject": "[WARNING] Zone 4 Critical Air Quality Alert", "body": "Zone 4 air sensors indicate critical AQI level. Masking and avoiding outdoor activities is recommended."},
                "dependencies": ["step_5"]
            },
            {
                "id": "step_7",
                "agent": "reporting",
                "action": "Compile final Public Health Advisory and Sensor Audit Report",
                "parameters": {"report_title": "Zone 4 Air Quality Anomaly Post-Incident Report"},
                "dependencies": ["step_6"]
            }
        ]

    elif selected_workflow == "sustainability" or "solar" in q_lower or "microgrid" in q_lower or "grid" in q_lower or "conservation" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "tool",
                "action": "Fetch Zone B smart grid battery and renewable solar output statistics",
                "parameters": {"tool_name": "database", "query": "SELECT * FROM microgrid_status WHERE zone='Zone B' LIMIT 5"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "knowledge",
                "action": "Search community RAG guidelines for solar battery limits and backup reservoir rules",
                "parameters": {"query": "Zone B solar battery secondary reserve thresholds and water reservoir grid redirect protocols"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Analyze energy deficit and correlate with secondary hydro resources",
                "parameters": {"battery_status": "step_1", "redirect_rules": "step_2"},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Assess grid safety levels and confirm secondary reserves capacity",
                "parameters": {"confidence_threshold": 0.80},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "human_approval",
                "action": "Obtain operator approval to initiate reservoir grid rerouting",
                "parameters": {"approval_reason": "Solar battery reserves are below 60%. Requesting clearance to initiate secondary hydro reserve redirects"},
                "dependencies": ["step_4"]
            },
            {
                "id": "step_6",
                "agent": "execution",
                "action": "Dispatch physical resource grid rerouting command via REST API connector",
                "parameters": {"tool_name": "rest_api", "endpoint": "https://api.aetheris-grid.internal/reroute", "method": "POST", "body": {"source": "Reservoir 1", "target": "Zone B Grid", "load_kwh": 500}},
                "dependencies": ["step_5"]
            },
            {
                "id": "step_7",
                "agent": "reporting",
                "action": "Compile final Eco-Grid Sustainability and Rerouting Audit Report",
                "parameters": {"report_title": "Zone B Solar Microgrid Load Balancing Post-Action Briefing"},
                "dependencies": ["step_6"]
            }
        ]

    elif selected_workflow == "transit" or "transit" in q_lower or "traffic" in q_lower or "congestion" in q_lower or "commuter" in q_lower:
        return [
            {
                "id": "step_1",
                "agent": "tool",
                "action": "Retrieve central corridor camera traffic logs and delay statistics",
                "parameters": {"tool_name": "database", "query": "SELECT * FROM traffic_cameras WHERE corridor='Central' ORDER BY timestamp DESC LIMIT 5"},
                "dependencies": []
            },
            {
                "id": "step_2",
                "agent": "knowledge",
                "action": "Retrieve municipal SOP instructions for corridor congestion limits and shuttle rerouting",
                "parameters": {"query": "Central corridor congestion delay index limit and emergency transit rerouting routes"},
                "dependencies": []
            },
            {
                "id": "step_3",
                "agent": "workflow",
                "action": "Perform transit detour routing analysis and bus delay assessments",
                "parameters": {"delay_metrics": "step_1", "transit_rules": "step_2"},
                "dependencies": ["step_1", "step_2"]
            },
            {
                "id": "step_4",
                "agent": "decision",
                "action": "Evaluate detour safety and feasibility index",
                "parameters": {"confidence_threshold": 0.85},
                "dependencies": ["step_3"]
            },
            {
                "id": "step_5",
                "agent": "human_approval",
                "action": "Obtain operator approval to publish emergency route schedules and detour notices",
                "parameters": {"approval_reason": "Travel delay exceeds 15 minutes. Authorization required to update public bus schedules and send citizen alerts"},
                "dependencies": ["step_4"]
            },
            {
                "id": "step_6",
                "agent": "execution",
                "action": "Save revised bus routing timetables to filesystem database",
                "parameters": {"tool_name": "filesystem", "action": "write", "path": "revised_transit_routing_timetable.txt", "content": "Alert: Central corridor congested. Eastbound routes detoured via Expressway 2. Westbound routes detoured via Avenue 9."},
                "dependencies": ["step_5"]
            },
            {
                "id": "step_7",
                "agent": "reporting",
                "action": "Compile final Transit Congestion Response Audit Report",
                "parameters": {"report_title": "Central Corridor Traffic Mitigation Post-Action Briefing"},
                "dependencies": ["step_6"]
            }
        ]

    # Fallback to LLM dynamic generation for arbitrary prompts
    prompt = f"""
You are a Task Decomposer Agent.
Your job is to break down a plan of sub-queries into a detailed DAG (Directed Acyclic Graph) of task steps.
Each task step must fit the following schema:
{{
  "id": "step_X",
  "agent": "knowledge" | "tool" | "workflow" | "decision" | "human_approval" | "execution" | "reporting",
  "action": "Clear description of action",
  "parameters": {{ ... key-values relevant to the agent ... }},
  "dependencies": ["prior_step_id", ...]
}}

For tool agent, supported tool names are: weather, calendar, rest_api, email, filesystem, database, web_search. Specify the "tool_name" in the parameters.
For human_approval agent, specify the "approval_reason" in parameters.

USER QUERY:
{query}

PLANNER SUB-QUERIES:
{plan_sub_queries}

Generate a JSON array of task steps that complete this query.
Return ONLY valid JSON.
Do not output markdown fences or other text.
"""
    response = safe_generate(prompt)
    try:
        task_list = extract_json_object(response)
        if isinstance(task_list, list) and len(task_list) > 0:
            return task_list
    except Exception as e:
        logger.warning(f"Failed to parse dynamically decomposed task list: {e}")
        
    # Default fallback
    return [
        {
            "id": "step_1",
            "agent": "knowledge",
            "action": f"Retrieve documents answering: {query}",
            "parameters": {"query": query},
            "dependencies": []
        },
        {
            "id": "step_2",
            "agent": "reporting",
            "action": "Compile findings into final report",
            "parameters": {},
            "dependencies": ["step_1"]
        }
    ]
