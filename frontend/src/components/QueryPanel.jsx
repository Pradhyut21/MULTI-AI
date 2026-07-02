import { useState } from 'react';
import { Search, Settings2 } from 'lucide-react';

export default function QueryPanel({ onQuery, isLoading, hasDocs }) {
  const [query, setQuery] = useState('What latency measurements did Google report for the Sufficient Context Agent?');
  const [mode, setMode] = useState('debug');
  const [topK, setTopK] = useState(5);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onQuery({ query, mode, topK });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 max-w-3xl">
      <div className="flex gap-3 items-center">
        <div className="flex-1 relative">
          <input 
            type="text" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a question about the document..."
            className="w-full bg-panel border border-border rounded-lg px-4 py-2.5 pl-10 text-white focus:outline-none focus:border-primary shadow-inner text-sm"
            disabled={!hasDocs}
          />
          <Search className="absolute left-3.5 top-3 text-gray-500" size={16} />
        </div>
        <button 
          type="submit" 
          disabled={isLoading || !hasDocs}
          className="bg-primary hover:bg-blue-500 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
        >
          {isLoading ? 'Thinking...' : 'Ask'}
        </button>
      </div>
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <div className="flex items-center gap-1.5">
          <Settings2 size={14} className="text-gray-500" />
          <select 
            value={mode} 
            onChange={(e) => setMode(e.target.value)}
            className="bg-transparent text-gray-300 focus:outline-none cursor-pointer"
          >
            <option value="vanilla">Vanilla RAG</option>
            <option value="agentic">Agentic RAG</option>
            <option value="debug">Agentic Debug (Show Trace)</option>
          </select>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Top K:</span>
          <input 
            type="number" 
            value={topK} 
            onChange={(e) => setTopK(parseInt(e.target.value))}
            className="bg-panel border border-border rounded px-2 py-0.5 w-14 focus:outline-none focus:border-primary text-center text-gray-300"
            min="1" max="10"
          />
        </div>
      </div>
    </form>
  );
}