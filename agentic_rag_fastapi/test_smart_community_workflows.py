import time
import os
import json
from app import app, embedding_model, get_vector_store_for_doc
from agents.supervisor import create_workflow, step_workflow, approve_workflow, workflow_db

def test_smart_community_workflows():
    print("\n==================================================")
    print("RUNNING DIRECT PYTHON SMART COMMUNITY WORKFLOW TESTS")
    print("==================================================\n")
    
    # 1. Load the vector store for RAG
    print("[RAG] Loading 'smartcomm' vector store index...")
    try:
        vs = get_vector_store_for_doc("smartcomm")
        print("[RAG] Vector store loaded successfully. Num chunks:", len(vs.chunks))
    except Exception as e:
        print("[RAG] Error loading vector store:", e)
        raise e
        
    # We will test three scenarios
    scenarios = [
        {
            "name": "Scenario 1: Public Health Warning (Safer & Healthier)",
            "query": "Investigate Zone 4 air quality sensor logs and draft a health warning.",
            "expected_workflow": "health",
            "approval_msg": "Clear air advisory broadcast to Zone 4 clinics."
        },
        {
            "name": "Scenario 2: Solar grid balancing (More Sustainable)",
            "query": "Analyze Zone B microgrid solar generation offsets and suggest water conservation redirects.",
            "expected_workflow": "sustainability",
            "approval_msg": "Approve hydro reservoir resource rerouting."
        },
        {
            "name": "Scenario 3: Transit congestion (More Efficient)",
            "query": "Address the traffic congestion spike near the central corridor and adjust transit routes.",
            "expected_workflow": "transit",
            "approval_msg": "Publish revised route detours to citizen app."
        }
    ]
    
    for idx, scenario in enumerate(scenarios, 1):
        print(f"\n--------------------------------------------------")
        print(f"Executing: {scenario['name']}")
        print(f"Query: '{scenario['query']}'")
        print(f"--------------------------------------------------")
        
        # Start the workflow run using the supervisor directly
        run_id = create_workflow(
            query=scenario["query"],
            selected_workflow=scenario["expected_workflow"],
            doc_id="smartcomm"
        )
        
        # Initial step execution
        run_data = step_workflow(run_id, embedding_model, vs)
        print(f"[Start] Created run {run_id}. Initial status: {run_data['status']}")
        
        max_steps = 15
        step_idx = 0
        
        while step_idx < max_steps:
            status = run_data["status"]
            print(f"[Step {step_idx}] Status: {status} | Current Step Index: {run_data.get('current_step_index')}")
            
            if status == "completed":
                print("[Success] Workflow completed successfully!")
                print("[Report Preview] Executive Summary compiled:")
                report = run_data.get("report", {})
                markdown = report.get("report_markdown", "")
                print(markdown[:450] + "...\n")
                break
                
            elif status == "paused_for_approval":
                approval_payload = run_data.get("approval_payload")
                print(f"[Gate] Human Approval gate encountered! Task: {approval_payload.get('task')}")
                print(f"       Reason: {approval_payload.get('reason')}")
                
                # Approve the gate via supervisor
                print(f"[Clearance] Simulating city operator approval comments: '{scenario['approval_msg']}'")
                run_data = approve_workflow(run_id, scenario['approval_msg'], embedding_model, vs)
                print(f"[Clearance] Gate approved. Status returned: {run_data['status']}")
                
            elif status in ["failed", "rejected"]:
                raise AssertionError(f"Workflow reached unexpected terminal state: {status}")
                
            else:
                # Continue stepping if running
                run_data = step_workflow(run_id, embedding_model, vs)
                
            step_idx += 1
            time.sleep(0.1)
            
        else:
            raise TimeoutError(f"Workflow {run_id} failed to complete within limit.")

if __name__ == "__main__":
    try:
        test_smart_community_workflows()
        print("\n==================================================")
        print("ALL SMART COMMUNITY WORKFLOW TESTS PASSED!")
        print("==================================================")
    except Exception as e:
        import traceback
        print("\n==================================================")
        print("TEST RUN ENCOUNTERED AN ERROR:")
        print("==================================================")
        traceback.print_exc()
