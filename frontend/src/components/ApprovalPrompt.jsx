import React, { useState } from "react";
import { ShieldAlert, Check, X, MessageSquare, AlertCircle } from "lucide-react";

export default function ApprovalPrompt({ approvalPayload, onApprove, onReject, isSubmitting }) {
  const [comments, setComments] = useState("");

  if (!approvalPayload) return null;

  return (
    <div className="border border-[#B08D57]/30 bg-[#F6EEDF] rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-[#B08D57]/15 border border-[#B08D57]/20 rounded-xl shrink-0">
          <ShieldAlert className="h-5 w-5 text-[#B08D57]" />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B08D57] font-mono">Approval Gateway Active</span>
            <span className="h-2 w-2 rounded-full bg-[#B08D57] animate-ping" />
          </div>
          <h4 className="text-sm font-bold text-[#20140C] mt-1 font-display">Orchestration Clearance Required</h4>
          
          <p className="text-xs text-[#5E4A3B] mt-1.5 leading-normal">
            An execution node requires confirmation because the decision agent flagged low confidence or sensitive tool parameters.
          </p>

          <div className="mt-3 text-xs text-[#5E4A3B] bg-white/70 border border-[#B08D57]/10 p-3 rounded-lg font-mono space-y-1 shadow-sm">
            <div className="flex justify-between">
              <span className="text-[#9C8A78]">Run ID:</span>
              <span className="text-[#20140C] font-semibold">{approvalPayload.run_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9C8A78]">Task Node:</span>
              <span className="text-[#20140C] font-semibold">{approvalPayload.task_id}</span>
            </div>
            <div className="border-t border-[#B08D57]/5 pt-1.5 mt-1.5">
              <span className="text-[#9C8A78] block mb-0.5">Conflict Trigger:</span>
              <span className="text-[#B08D57] font-bold block bg-amber-50/50 p-1.5 rounded border border-[#B08D57]/10">
                {approvalPayload.reason}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-[10px] font-bold text-[#5E4A3B] uppercase tracking-wider mb-1.5 flex items-center gap-1.5 font-display">
              <MessageSquare className="h-3.5 w-3.5 text-[#9C8A78]" />
              Operator Directive Comments (Optional)
            </label>
            <textarea
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-[#20140C] placeholder-[#9C8A78] focus:outline-none focus:border-[#B08D57]/50 focus:ring-1 focus:ring-[#B08D57]/30 transition-all duration-300 resize-none h-16 shadow-sm"
              placeholder="Inject context parameters or leave comments here..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            {/* Ghost style Cancel button */}
            <button
              onClick={() => onReject(comments)}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-[#5E4A3B] px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5 text-[#9C8A78]" />
              Abort Workflow
            </button>
            {/* Filled Brass button */}
            <button
              onClick={() => onApprove(comments)}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 bg-[#B08D57] hover:bg-[#9c7d4b] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm shadow-[#B08D57]/15 transition-all duration-300 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Approve & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
