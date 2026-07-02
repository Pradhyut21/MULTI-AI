import os
import json
from datetime import datetime
from rag.ingestion import load_document, chunk_text
from rag.embeddings import EmbeddingModel
from rag.vector_store import VectorStore

def main():
    print("[Ingest] Starting ingestion of Smart Community SOPs...")
    
    doc_id = "smartcomm"
    filename = "smart_community_safety_sops.txt"
    file_path = os.path.join("data", "uploads", filename)
    
    if not os.path.exists(file_path):
        print(f"[Ingest] Error: {file_path} not found.")
        return
        
    # Read document text
    print(f"[Ingest] Loading document: {file_path}")
    text = load_document(file_path)
    
    # Chunk text
    chunk_size = 6
    overlap = 2
    chunks = chunk_text(text, chunk_size=chunk_size, overlap=overlap)
    print(f"[Ingest] Created {len(chunks)} chunks from document.")
    
    # Generate embeddings
    print("[Ingest] Initializing embedding model and embedding chunks...")
    embedding_model = EmbeddingModel()
    embeddings = embedding_model.embed_texts(chunks)
    
    # Build vector store index
    print("[Ingest] Building FAISS vector store index...")
    vs = VectorStore()
    vs.build_index(embeddings, chunks)
    
    # Ensure indexes directory exists
    os.makedirs(os.path.join("data", "indexes"), exist_ok=True)
    index_path = os.path.join("data", "indexes", f"{doc_id}.index")
    chunks_path = os.path.join("data", "indexes", f"{doc_id}_chunks.pkl")
    
    # Save index assets to disk
    vs.save(index_path, chunks_path)
    print(f"[Ingest] Saved vector index to: {index_path}")
    
    # Load/Update Registry
    registry_path = os.path.join("data", "indexes", "registry.json")
    registry = {}
    if os.path.exists(registry_path):
        try:
            with open(registry_path, "r", encoding="utf-8") as f:
                registry = json.load(f)
        except Exception as e:
            print(f"[Ingest] Warning: could not load existing registry, overwriting: {e}")
            
    registry[doc_id] = {
        "doc_id": doc_id,
        "file_name": filename,
        "uploaded_at": datetime.utcnow().isoformat() + "Z",
        "num_chunks": len(chunks),
        "upload_path": file_path,
        "index_path": index_path,
        "chunks_path": chunks_path,
        "chunk_size": chunk_size,
        "overlap": overlap,
        "embedding_model": "all-MiniLM-L6-v2"
    }
    
    with open(registry_path, "w", encoding="utf-8") as f:
        json.dump(registry, f, indent=2)
        
    print(f"[Ingest] Registered '{filename}' successfully under ID '{doc_id}' in {registry_path}.")

if __name__ == "__main__":
    main()
