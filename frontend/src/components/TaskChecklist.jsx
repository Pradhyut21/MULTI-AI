import React from "react";
import { Check, Loader2, PlayCircle, ShieldAlert, Circle } from "lucide-react";

export default function TaskChecklist({ steps, currentStepIndex }) {
  if (!steps || steps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border border-dashed border-black/10 rounded-2xl bg-white/30 h-full min-h-[300px]">
        <HelpPlaceholder />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full border border-black/10 rounded-2xl bg-white/60 backdrop-blur-md p-6 shadow-sm">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6 border-b border-black/5 pb-3">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#5E4A3B] font-display">Orchestration Spine</h3>
          <p className="text-[10px] text-[#9C8A78] mt-0.5">Topological sorted step-by-step DAG audit trail</p>
        </div>
        <span className="text-[10px] bg-[#F1E6D8] border border-[#5A3A24]/10 text-[#5A3A24] px-2 py-0.5 rounded-full font-mono font-bold">
          {steps.filter(s => s.status === "completed").length}/{steps.length} Steps
        </span>
      </div>

      {/* Task Spine Content */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-6 relative max-h-[400px]">
        
        {/* The Orchestration Spine Line with Dynamic completed height overlay */}
        {(() => {
          const completedCount = steps.filter(s => s.status === "completed").length;
          const progressPercent = steps.length > 1 
            ? (completedCount / (steps.length - 1)) * 100 
            : completedCount === 1 ? 100 : 0;
          return (
            <>
              {/* Background gray line */}
              <div className="absolute left-[17px] top-2 bottom-2 w-[2px] bg-slate-200 z-0" />
              
              {/* Glowing active progress segment */}
              <div 
                className="absolute left-[17px] top-2 w-[2px] bg-gradient-to-b from-[#5A3A24] to-[#1F5C4E] z-0 transition-all duration-500 ease-out overflow-hidden"
                style={{ 
                  height: `calc(${progressPercent}% - 8px)`,
                  minHeight: completedCount > 0 ? "16px" : "0px"
                }}
              >
                {/* Travelling white light pulse */}
                <div className="absolute top-0 left-0 w-full h-[60px] bg-gradient-to-b from-transparent via-white to-transparent opacity-80 animate-spine-pulse pointer-events-none" />
              </div>
            </>
          );
        })()}

        {steps.map((step, idx) => {
          const isCompleted = step.status === "completed";
          const isActive = step.status === "in_progress" || step.status === "paused";
          const isPending = step.status === "pending";
          
          let circleBg = "bg-white border-[#9C8A78] text-[#9C8A78]";
          let itemBg = "bg-white/20 border-black/5";
          
          if (isCompleted) {
            circleBg = "bg-[#EEF2E1] border-[#3F6212] text-[#3F6212]";
            itemBg = "bg-[#EEF2E1]/20 border-[#3F6212]/10 opacity-90";
          } else if (isActive) {
            circleBg = "bg-[#F1E6D8] border-[#5A3A24] text-[#5A3A24] ring-4 ring-[#5A3A24]/5 animate-pulse-slow";
            itemBg = "bg-[#F1E6D8]/30 border-[#5A3A24]/20 shadow-[0_4px_20px_rgba(90,58,36,0.04)]";
          }

          return (
            <div key={step.id} className="relative flex items-start gap-5 z-10">
              
              {/* Spine Node Circle */}
              <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 border-2 font-mono text-xs font-bold transition-all duration-300 ${circleBg}`}>
                {isCompleted ? (
                  <Check className="h-4.5 w-4.5 stroke-[3.5]" />
                ) : isActive && step.status === "in_progress" ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              {/* Spine Card content */}
              <div className={`flex-1 p-3.5 rounded-xl border transition-all duration-300 ${itemBg}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className={`text-xs font-bold font-display ${isActive ? "text-[#5A3A24]" : "text-[#20140C]"}`}>
                    {step.action}
                  </span>
                  
                  {/* Badge */}
                  <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                    isCompleted 
                      ? "bg-[#EEF2E1] border-[#3F6212]/20 text-[#3F6212]"
                      : isActive 
                        ? "bg-[#F1E6D8] border-[#5A3A24]/20 text-[#5A3A24]"
                        : "bg-slate-50 border-slate-200 text-[#9C8A78]"
                  }`}>
                    {step.agent}
                  </span>
                </div>

                {/* Technical details drawer */}
                <div className="mt-2 text-[10px] text-[#5E4A3B] font-mono bg-white/70 border border-black/5 p-2.5 rounded-lg space-y-1">
                  <div className="flex justify-between text-[#9C8A78]">
                    <span>Node ID:</span>
                    <span>{step.id}</span>
                  </div>
                  {step.parameters && Object.keys(step.parameters).length > 0 && (
                    <div className="pt-0.5">
                      <span className="text-[#9C8A78] block mb-0.5">Parameters:</span>
                      <span className="text-[9px] text-[#5E4A3B] block max-h-12 overflow-y-auto break-all bg-slate-50/50 p-1 rounded font-mono whitespace-pre-wrap">
                        {JSON.stringify(step.parameters)}
                      </span>
                    </div>
                  )}
                  {step.output && (
                    <div className="border-t border-black/5 pt-1.5 mt-1.5">
                      <span className="text-[#1F5C4E] font-bold block mb-0.5">Outcome Log:</span>
                      <span className="text-[9px] text-[#20140C] block max-h-24 overflow-y-auto break-all bg-white p-1 rounded border border-black/5 whitespace-pre-wrap">
                        {step.output.status === "success"
                          ? (step.output.message || step.output.answer || JSON.stringify(step.output.result || step.output, null, 1))
                          : (step.output.error || JSON.stringify(step.output))}
                      </span>
                    </div>
                  )}
                </div>

              </div>

            </div>
          );
        })}

      </div>
    </div>
  );
}

function HelpPlaceholder() {
  return (
    <>
      <Circle className="h-8 w-8 text-[#9C8A78] mb-2 stroke-[1.5] animate-pulse" />
      <p className="text-xs text-[#5E4A3B] font-bold font-display">Spine Standby</p>
      <p className="text-[10px] text-[#9C8A78] mt-1 max-w-xs leading-normal">
        A decomposed task timeline will generate here once you dispatch a prompt.
      </p>
    </>
  );
}
