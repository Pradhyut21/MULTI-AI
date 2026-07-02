import json
import time
import os
import requests
from docx import Document

def create_eval_document():
    filename = "eval_rag_doc.docx"
    doc = Document()
    doc.add_heading("Google's Agentic RAG Architecture Overview", level=0)
    
    doc.add_heading("1. Introduction", level=1)
    doc.add_paragraph(
        "Agentic Retrieval-Augmented Generation (Agentic RAG) is a design pattern that introduces "
        "multiple agents to orchestrate the retrieval, reasoning, and synthesis phases in RAG systems. "
        "Unlike vanilla RAG which simply retrieves documents and outputs answers in a single step, "
        "Agentic RAG utilizes a planner, query rewriter, sufficient context checker, and feedback loop "
        "to ensure high-fidelity answers."
    )
    
    doc.add_heading("2. Core Agents", level=1)
    doc.add_paragraph(
        "The Planner Agent is the entry point, breaking the user's complex request into a sequence of sub-questions. "
        "The Query Rewriter Agent transforms these sub-questions into technical, search-friendly retrieval queries. "
        "The Sufficient Context Agent evaluates whether the aggregated retrieved context is enough to faithfully "
        "answer the original query. Finally, the Synthesis Agent drafts the grounded answer."
    )
    
    doc.add_heading("3. The Feedback Loop", level=1)
    doc.add_paragraph(
        "When the Sufficient Context Agent flags that information is missing, it suggests feedback instructions. "
        "The system aggregates this feedback, generates rewritten queries targeting the missing pieces, "
        "and triggers a new round of retrieval. This iteratively patches the retrieved context."
    )
    
    doc.save(filename)
    print(f"Evaluation document '{filename}' created successfully (WITHOUT latency details).")
    return filename

def run_evaluation():
    base_url = "http://127.0.0.1:8000"
    doc_path = create_eval_document()
    
    print("\nStarting Agentic RAG Evaluation Suite...")
    
    # 1. Upload the evaluation document
    print("\nStep 1: Uploading evaluation document to API...")
    try:
        with open(doc_path, "rb") as f:
            files = {"file": (doc_path, f, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
            r = requests.post(f"{base_url}/upload-doc", files=files)
        
        if r.status_code != 200:
            print(f"Error: Upload failed with status {r.status_code}. Response: {r.text}")
            return
            
        upload_resp = r.json()
        doc_id = upload_resp["doc_id"]
        print(f"Document indexed successfully. Assigned doc_id: '{doc_id}'")
    except Exception as e:
        print("Upload failed:", e)
        return
        
    # 2. Define evaluation cases
    eval_cases = [
        {
            "name": "General Architecture Query (Should be sufficient)",
            "query": "Explain Google's Agentic RAG architecture and the role of the Sufficient Context Agent.",
            "doc_id": doc_id,
            "expected_sufficient": True,
            "expected_status": 200
        },
        {
            "name": "Missing Fact Query (Should be insufficient due to missing metric)",
            "query": "What latency measurements did Google report for the Sufficient Context Agent?",
            "doc_id": doc_id,
            "expected_sufficient": False,
            "expected_status": 200
        },
        {
            "name": "Simple role query (Should be sufficient)",
            "query": "What is the role of the Sufficient Context Agent?",
            "doc_id": doc_id,
            "expected_sufficient": True,
            "expected_status": 200
        },
        {
            "name": "Invalid doc_id (Should 404)",
            "query": "What is the role of the Sufficient Context Agent?",
            "doc_id": "invalid_12345",
            "expected_sufficient": None,
            "expected_status": 404
        }
    ]
    
    results = []
    
    # 3. Run evaluation cases
    for case in eval_cases:
        print(f"\nRunning case: {case['name']}")
        print(f"Query: '{case['query']}'")
        
        payload = {
            "query": case["query"],
            "doc_id": case["doc_id"],
            "top_k": 3,
            "include_trace": True,
            "response_mode": "detailed"
        }
        
        try:
            r = requests.post(f"{base_url}/ask-debug", json=payload)
            
            # Check 404 case
            if case["expected_status"] == 404:
                matched = (r.status_code == 404)
                status = "PASSED" if matched else "FAILED"
                print(f"Results: Status Code {r.status_code} (Expected: {case['expected_status']})")
                print(f"Case Outcome: {status}")
                results.append({
                    "case_name": case["name"],
                    "query": case["query"],
                    "expected_status": case["expected_status"],
                    "actual_status": r.status_code,
                    "outcome": status
                })
                continue
            
            if r.status_code != 200:
                print(f"Error: Query failed with status {r.status_code}. Response: {r.text}")
                continue
                
            resp = r.json()
            is_sufficient = resp["context_sufficient"]
            iterations = resp["iterations"]
            missing_info = resp["missing_information"]
            evidence_type = resp.get("trace", [{}])[-1].get("sufficient_context_result", {}).get("evidence_type", "N/A")
            reasoning = resp.get("trace", [{}])[-1].get("sufficient_context_result", {}).get("reasoning_summary", "N/A")
            fallback_used = resp.get("fallback_used", False)
            
            print(f"Results:")
            print(f"  - Context Sufficient: {is_sufficient} (Expected: {case['expected_sufficient']})")
            print(f"  - Iterations Run: {iterations}")
            print(f"  - Evidence Type: {evidence_type}")
            print(f"  - Missing Information: {missing_info}")
            print(f"  - Reasoning Summary: {reasoning}")
            print(f"  - Fallback Used: {fallback_used}")
            
            # Check correctness
            correctness_pass = (is_sufficient == case["expected_sufficient"])
            
            # Additional assertion: if it is expected to be insufficient, missing info should not be empty
            if not case["expected_sufficient"] and is_sufficient:
                # If LLM deemed it sufficient, check why or flag it
                print("  WARNING: LLM incorrectly marked context sufficient despite factual gap.")
                correctness_pass = False
                
            # Check formatting
            formatting_pass = not fallback_used
            
            if correctness_pass and formatting_pass:
                overall_status = "PASS"
            elif correctness_pass and not formatting_pass:
                overall_status = "PARTIAL_PASS"
            else:
                overall_status = "FAIL"
                
            print(f"Case Outcome: {overall_status} (Correct: {correctness_pass}, Clean Format: {formatting_pass})")
            
            results.append({
                "case_name": case["name"],
                "query": case["query"],
                "expected_sufficient": case["expected_sufficient"],
                "actual_sufficient": is_sufficient,
                "fallback_used": fallback_used,
                "correctness_pass": correctness_pass,
                "formatting_pass": formatting_pass,
                "overall_status": overall_status,
                "iterations": iterations,
                "evidence_type": evidence_type,
                "missing_information": missing_info,
                "reasoning_summary": reasoning
            })
            
        except Exception as e:
            print("Query request failed:", e)
            
    # 4. Save evaluation report
    report_file = "evaluation_report.json"
    report_data = {
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "doc_id": doc_id,
        "results": results
    }
    
    with open(report_file, "w", encoding="utf-8") as f:
        json.dump(report_data, f, indent=2)
    print(f"\nEvaluation complete. Report saved to: {report_file}")
    
    # 5. Cleanup
    print("\nStep 4: Cleaning up indexed document...")
    try:
        r = requests.delete(f"{base_url}/documents/{doc_id}")
        print("DELETE response:", r.json())
    except Exception as e:
        print("Cleanup request failed:", e)
        
    if os.path.exists(doc_path):
        os.remove(doc_path)
        print("Removed temporary local document.")

if __name__ == "__main__":
    run_evaluation()
