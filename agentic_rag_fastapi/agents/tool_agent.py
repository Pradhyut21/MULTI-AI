import os
import json
import logging
from datetime import datetime

logger = logging.getLogger("agentic_rag.tool_agent")

def tool_agent(tool_name: str, parameters: dict) -> dict:
    """
    Tool Agent executes connectors. Supporting weather, calendar, REST APIs, email, filesystem, database, and web search.
    """
    logger.info(f"Tool Agent invoking connector: {tool_name} with parameters: {parameters}")
    
    try:
        if tool_name == "weather":
            location = parameters.get("location", "Global")
            return {
                "status": "success",
                "tool": "weather",
                "result": {
                    "location": location,
                    "temperature": "22°C",
                    "condition": "Partly Cloudy",
                    "humidity": "64%",
                    "wind_speed": "12 km/h",
                    "forecast": "Stable for next 48 hours. Microclimate indexes optimal."
                }
            }
            
        elif tool_name == "calendar":
            action = parameters.get("action", "list")
            if action == "create":
                title = parameters.get("title", "New Sync Meeting")
                time_str = parameters.get("time", "2026-07-02T10:00:00Z")
                duration = parameters.get("duration", 30)
                return {
                    "status": "success",
                    "tool": "calendar",
                    "result": {
                        "message": f"Successfully scheduled meeting '{title}'",
                        "meeting_details": {
                            "title": title,
                            "time": time_str,
                            "duration_minutes": duration,
                            "attendees": ["ai.supervisor@enterprise.io", "team.lead@enterprise.io"],
                            "status": "confirmed",
                            "room": "Virtual Room Alpha"
                        }
                    }
                }
            else:
                return {
                    "status": "success",
                    "tool": "calendar",
                    "result": {
                        "meetings": [
                            {"id": "cal_1", "title": "NVIDIA AI Strategy Alignment", "time": "2026-07-01T14:00:00Z", "duration": 60},
                            {"id": "cal_2", "title": "System Audit & Compliance Sync", "time": "2026-07-02T11:00:00Z", "duration": 45},
                            {"id": "cal_3", "title": "Production Retrospective", "time": "2026-07-03T16:00:00Z", "duration": 30}
                        ]
                    }
                }
                
        elif tool_name == "rest_api":
            endpoint = parameters.get("endpoint", "https://api.enterprise.internal/health")
            method = parameters.get("method", "GET")
            logger.info(f"Simulating REST API request: {method} {endpoint}")
            
            # Simple mock response based on endpoint matching
            if "reroute" in endpoint.lower() or "grid" in endpoint.lower():
                return {
                    "status": "success",
                    "tool": "rest_api",
                    "result": {
                        "http_code": 200,
                        "endpoint": endpoint,
                        "status": "completed",
                        "rerouted_source": "Reservoir 1 Hydroelectric Power System",
                        "rerouted_target": "Zone B Smart Grid Segment",
                        "capacity_transferred_kwh": 500,
                        "load_factor": "100%",
                        "message": "Physical grid diversion active. Zone B energy stabilization complete."
                    }
                }
            elif "gateway" in endpoint.lower() or "latency" in endpoint.lower():
                return {
                    "status": "success",
                    "tool": "rest_api",
                    "result": {
                        "http_code": 200,
                        "endpoint": endpoint,
                        "latency_ms": 420,
                        "metrics": {
                            "cpu_utilization": "89.4%",
                            "memory_utilization": "74.1%",
                            "active_connections": 14200,
                            "error_rate": "1.24%"
                        },
                        "status": "warning_high_latency"
                    }
                }
            return {
                "status": "success",
                "tool": "rest_api",
                "result": {
                    "http_code": 200,
                    "endpoint": endpoint,
                    "response": {"status": "UP", "version": "v4.2.1", "checks": {"db": "OK", "redis": "OK"}}
                }
            }
            
        elif tool_name == "email":
            recipient = parameters.get("recipient", "admin@enterprise.io")
            subject = parameters.get("subject", "Notification Alert")
            body = parameters.get("body", "")
            return {
                "status": "success",
                "tool": "email",
                "result": {
                    "recipient": recipient,
                    "subject": subject,
                    "timestamp": datetime.utcnow().isoformat() + "Z",
                    "message_id": f"msg_{os.urandom(6).hex()}",
                    "queue_status": "dispatched"
                }
            }
            
        elif tool_name == "filesystem":
            action = parameters.get("action", "list")
            path = parameters.get("path", ".")
            content = parameters.get("content", "")
            
            # Ensure we operate safely inside the workspace
            sandbox_dir = "data/filesystem_sandbox"
            os.makedirs(sandbox_dir, exist_ok=True)
            
            if action == "write":
                safe_path = os.path.join(sandbox_dir, os.path.basename(path))
                with open(safe_path, "w", encoding="utf-8") as f:
                    f.write(content)
                return {
                    "status": "success",
                    "tool": "filesystem",
                    "result": {
                        "action": "write",
                        "file_path": safe_path,
                        "bytes_written": len(content),
                        "timestamp": datetime.utcnow().isoformat() + "Z"
                    }
                }
            elif action == "read":
                safe_path = os.path.join(sandbox_dir, os.path.basename(path))
                if not os.path.exists(safe_path):
                    # check if we can read raw files in agentic_rag_fastapi directory (safely)
                    if os.path.exists(path) and os.path.isfile(path) and ".." not in path:
                        safe_path = path
                    else:
                        return {"status": "error", "tool": "filesystem", "error": f"File '{path}' not found in sandbox or safe directory."}
                with open(safe_path, "r", encoding="utf-8") as f:
                    data = f.read()
                return {
                    "status": "success",
                    "tool": "filesystem",
                    "result": {
                        "action": "read",
                        "file_path": safe_path,
                        "content": data
                    }
                }
            else:
                files = os.listdir(sandbox_dir)
                return {
                    "status": "success",
                    "tool": "filesystem",
                    "result": {
                        "action": "list",
                        "directory": sandbox_dir,
                        "files": files
                    }
                }
                
        elif tool_name == "database":
            query = parameters.get("query", "")
            logger.info(f"Simulating database SQL query: {query}")
            q_lower = query.lower()
            
            # Mock outputs based on queries
            if "air_quality" in q_lower or "aqi" in q_lower or "sensor" in q_lower:
                return {
                    "status": "success",
                    "tool": "database",
                    "result": {
                        "columns": ["sensor_id", "zone", "timestamp", "pm25", "pm10", "aqi_value", "status"],
                        "rows": [
                            ["aqi_z4_001", "Zone 4", "2026-07-02T00:00:00Z", 74.2, 92.5, 168, "CRITICAL_ANOMALY"],
                            ["aqi_z4_002", "Zone 4", "2026-07-01T23:00:00Z", 72.8, 90.1, 162, "CRITICAL_ANOMALY"],
                            ["aqi_z4_003", "Zone 4", "2026-07-01T22:00:00Z", 55.4, 72.3, 125, "WARNING_ORANGE"],
                            ["aqi_z4_004", "Zone 4", "2026-07-01T21:00:00Z", 42.1, 58.6, 94, "MODERATE_YELLOW"],
                            ["aqi_z4_005", "Zone 4", "2026-07-01T20:00:00Z", 21.3, 33.4, 45, "NORMAL_GREEN"]
                        ]
                    }
                }
            elif "microgrid" in q_lower or "solar" in q_lower or "grid" in q_lower:
                return {
                    "status": "success",
                    "tool": "database",
                    "result": {
                        "columns": ["grid_id", "zone", "solar_output_kw", "battery_charge_pct", "renewable_integration_pct", "status"],
                        "rows": [
                            ["grid_zB_001", "Zone B", 320, 52.0, 58.5, "LOW_RESERVE_WARNING"],
                            ["grid_zB_002", "Zone B", 410, 56.5, 62.0, "LOW_RESERVE_WARNING"],
                            ["grid_zB_003", "Zone B", 580, 68.0, 75.0, "NORMAL"],
                            ["grid_zB_004", "Zone B", 640, 78.5, 81.2, "NORMAL"]
                        ]
                    }
                }
            elif "traffic" in q_lower or "congestion" in q_lower or "transit" in q_lower:
                return {
                    "status": "success",
                    "tool": "database",
                    "result": {
                        "columns": ["camera_id", "corridor", "timestamp", "vehicle_count", "average_delay_min", "congestion_index", "status"],
                        "rows": [
                            ["cam_cc_101", "Central Corridor", "2026-07-02T00:02:00Z", 245, 18.5, 8.8, "CONGESTED_SPIKE"],
                            ["cam_cc_102", "Central Corridor", "2026-07-01T23:45:00Z", 230, 16.2, 8.2, "CONGESTED_SPIKE"],
                            ["cam_cc_103", "Central Corridor", "2026-07-01T23:30:00Z", 195, 12.4, 6.5, "MODERATE"],
                            ["cam_cc_104", "Central Corridor", "2026-07-01T23:15:00Z", 140, 4.5, 3.2, "NORMAL"]
                        ]
                    }
                }
            elif "logs" in q_lower or "incident" in q_lower:
                return {
                    "status": "success",
                    "tool": "database",
                    "result": {
                        "columns": ["id", "timestamp", "service", "severity", "message", "latency_ms"],
                        "rows": [
                            ["err_101", "2026-07-01T10:15:30Z", "auth-service", "ERROR", "Token verification timed out", 1200],
                            ["warn_102", "2026-07-01T10:15:35Z", "api-gateway", "WARNING", "Threadpool utilization above 90%", 450],
                            ["err_103", "2026-07-01T10:16:02Z", "payment-service", "CRITICAL", "Database connection pool exhausted", 5400],
                            ["warn_104", "2026-07-01T10:16:15Z", "api-gateway", "WARNING", "Latency spike detected in ingress routes", 850]
                        ]
                    }
                }
            elif "policy" in q_lower or "compliance" in q_lower:
                return {
                    "status": "success",
                    "tool": "database",
                    "result": {
                        "columns": ["policy_id", "name", "category", "last_audited", "status"],
                        "rows": [
                            ["pol_01", "Data Privacy Code of Conduct", "Security", "2026-01-15", "Active"],
                            ["pol_02", "SLA Escalation Policy", "Operations", "2026-04-20", "Active"],
                            ["pol_03", "NVIDIA AI Model Safety Guardrails", "AI Safety", "2026-05-12", "Active"],
                            ["pol_04", "GDPR Data Ingestion Rulebook", "Compliance", "Pending Audit", "Pending Evidence"]
                        ]
                    }
                }
            return {
                "status": "success",
                "tool": "database",
                "result": {
                    "columns": ["status", "connection_count", "db_version"],
                    "rows": [["connected", 24, "PostgreSQL 16.2 on x86_64-pc-linux-gnu"]]
                }
            }
            
        elif tool_name == "web_search":
            query_str = parameters.get("query", "Agentic AI")
            logger.info(f"Simulating web search for: {query_str}")
            return {
                "status": "success",
                "tool": "web_search",
                "result": {
                    "query": query_str,
                    "results": [
                        {
                            "title": "State of Agentic RAG Systems in Enterprise Operations (2026)",
                            "url": "https://tech-insights.net/agentic-rag-enterprise",
                            "snippet": "Analysis of multi-agent patterns in hybrid RAG architectures. Demonstrates that Supervisor Agent pattern improves execution accuracy by 34% compared to linear RAG chains."
                        },
                        {
                            "title": "NVIDIA NIM Orchestration & RAG Pipelines",
                            "url": "https://nvidia.com/nim-rag-pipelines",
                            "snippet": "Deploying scalable agent microservices on NVIDIA RTX and enterprise clusters. Real-time inference pipelines utilizing NeMo Guardrails and custom embeddings."
                        },
                        {
                            "title": "Common Latency Spikes in REST API Gateways and How to Debug Them",
                            "url": "https://devops-journal.io/debugging-api-latency",
                            "snippet": "A guide to resolving connection exhaustion, garbage collection pauses, and downstream timeout loops causing cascading issues in microservices."
                        }
                    ]
                }
            }
            
        else:
            return {
                "status": "error",
                "tool": tool_name,
                "error": f"Unknown connector: {tool_name}"
            }
    except Exception as e:
        logger.error(f"Error executing tool {tool_name}: {e}")
        return {
            "status": "error",
            "tool": tool_name,
            "error": str(e)
        }
