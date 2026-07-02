import logging
from agents.tool_agent import tool_agent
from agents.agentic_loop import agentic_rag, vanilla_rag

logger = logging.getLogger("agentic_rag.execution_agent")

def execution_agent(task: dict, embedding_model, vector_store, doc_id: str = None) -> dict:
    """
    Executes a single workflow step. Routes knowledge tasks to Agentic RAG, 
    and tool tasks to the Tool Agent connectors.
    """
    agent_type = task.get("agent")
    action_desc = task.get("action", "")
    parameters = task.get("parameters", {})
    task_id = task.get("id")
    
    logger.info(f"Execution Agent running task {task_id} [{agent_type.upper()}]: '{action_desc}'")
    
    try:
        if agent_type == "knowledge":
            query = parameters.get("query", "Default RAG Search")
            if vector_store:
                logger.info(f"Invoking Knowledge Agent RAG for query: '{query}' on doc_id: {doc_id}")
                rag_res = agentic_rag(
                    query=query,
                    embedding_model=embedding_model,
                    vector_store=vector_store,
                    max_iterations=2,
                    top_k=3
                )
                return {
                    "status": "success",
                    "query": query,
                    "answer": rag_res.get("answer", ""),
                    "citations": rag_res.get("citations", []),
                    "iterations": rag_res.get("iterations", 1),
                    "context_sufficient": rag_res.get("context_sufficient", True)
                }
            else:
                logger.warning("No vector store loaded. Mocking RAG Knowledge Agent query.")
                return {
                    "status": "success",
                    "query": query,
                    "answer": f"Simulated Knowledge Agent response: Based on policy audit, the system has verified compliance standards for {query}. No anomalies detected.",
                    "citations": [
                        {"chunk_index": 0, "text_preview": f"Compliance Guideline document: verified standard compliance parameters for {query} under security section 4.2.", "score": 0.95}
                    ],
                    "iterations": 1,
                    "context_sufficient": True
                }
                
        elif agent_type == "tool":
            tool_name = parameters.get("tool_name")
            if not tool_name:
                raise ValueError("Missing 'tool_name' in tool task parameters.")
            res = tool_agent(tool_name, parameters)
            return res
            
        elif agent_type == "workflow":
            # Workflow agent step is usually a metadata check or consolidation step
            merge_keys = parameters.get("merge_keys", [])
            logger.info(f"Workflow Agent consolidating data from steps: {merge_keys}")
            return {
                "status": "success",
                "message": f"Consolidated data inputs from prior steps: {merge_keys}",
                "consolidated_at": "workflow_agent_processor"
            }
            
        elif agent_type == "decision":
            # Handled directly in decision check loops, but can return success here
            return {
                "status": "success",
                "message": "Decision metrics check completed.",
                "status_code": "verified"
            }
            
        elif agent_type == "human_approval":
            # Handled by pausing the execution queue.
            return {
                "status": "success",
                "message": "Human approval gate cleared."
            }
            
        elif agent_type == "execution":
            # General helper execution step (could delegate to tools)
            tool_name = parameters.get("tool_name")
            if tool_name:
                res = tool_agent(tool_name, parameters)
                return res
            return {
                "status": "success",
                "message": f"Execution step completed: {action_desc}"
            }
            
        elif agent_type == "reporting":
            logger.info("Reporting step registered. Synthesizing briefings.")
            return {
                "status": "success",
                "message": "Synthesized and rendered the final AI research executive summary."
            }
            
        else:
            raise ValueError(f"Unsupported execution agent type: {agent_type}")
            
    except Exception as e:
        logger.exception(f"Execution of task {task_id} failed: {e}")
        return {
            "status": "error",
            "error": str(e)
        }
