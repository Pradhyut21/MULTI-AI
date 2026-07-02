import axios from 'axios';

const API_URL = 'http://127.0.0.1:8001';

const client = axios.create({
  baseURL: API_URL,
});

export const api = {
  healthCheck: () => client.get('/health'),
  listDocuments: () => client.get('/documents'),
  uploadDocument: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return client.post('/upload-doc', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  deleteDocument: (docId) => client.delete(`/documents/${docId}`),
  askVanilla: (payload) => client.post('/vanilla-ask', payload),
  askAgentic: (payload) => client.post('/ask', payload),
  askDebug: (payload) => client.post('/ask-debug', payload),
  retrieveOnly: (payload) => client.post('/retrieve-only', payload),
  planQuery: (payload) => client.post('/plan', payload),
  rewriteQuery: (payload) => client.post('/rewrite', payload),
  // New workflow operations
  startWorkflow: (payload) => client.post('/api/workflows/start', payload),
  listWorkflows: () => client.get('/api/workflows'),
  getWorkflow: (runId) => client.get(`/api/workflows/${runId}`),
  approveWorkflow: (runId, payload) => client.post(`/api/workflows/${runId}/approve`, payload),
  rejectWorkflow: (runId, payload) => client.post(`/api/workflows/${runId}/reject`, payload),
};