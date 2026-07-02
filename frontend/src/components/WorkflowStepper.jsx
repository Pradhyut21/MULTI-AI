import React from "react";
import { Check } from "lucide-react";

export default function WorkflowStepper({ currentStep, onNavigate, maxSelectableStep = 1 }) {
  const steps = [
    { number: 1, label: "Sources", desc: "Agent knowledge" },
    { number: 2, label: "Ask & run", desc: "Decompose tasks" },
    { number: 3, label: "Watch & approve", desc: "Orchestration & feedback" }
  ];

  const handleStepClick = (stepNum) => {
    if (stepNum <= maxSelectableStep) {
      onNavigate(stepNum);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto py-6">
      <div className="relative flex items-center justify-between">
        
        {/* Progress connecting line background */}
        <div className="absolute left-0 right-0 top-1/2 h-[2px] bg-slate-200 -translate-y-1/2 z-0" />
        
        {/* Completed steps colored progress line */}
        <div 
          className="absolute left-0 top-1/2 h-[2px] bg-[#3F6212] -translate-y-1/2 z-0 transition-all duration-500 ease-in-out"
          style={{ 
            width: `${currentStep === 1 ? 0 : currentStep === 2 ? 50 : 100}%` 
          }}
        />

        {steps.map((s, idx) => {
          const isCompleted = s.number < currentStep;
          const isActive = s.number === currentStep;
          const isUpcoming = s.number > currentStep;
          const isClickable = s.number <= maxSelectableStep;

          return (
            <div 
              key={s.number} 
              className="relative flex flex-col items-center z-10"
            >
              {/* Stepper Node Circle */}
              <button
                onClick={() => handleStepClick(s.number)}
                disabled={!isClickable}
                className={`h-9 w-9 rounded-full flex items-center justify-center font-mono text-sm font-bold border-2 transition-all duration-300 ${
                  isCompleted
                    ? "bg-[#3F6212] border-[#3F6212] text-white shadow-sm"
                    : isActive
                    ? "bg-[#5A3A24] border-[#5A3A24] text-white shadow-[0_0_12px_rgba(90,58,36,0.35)] ring-4 ring-[#5A3A24]/10"
                    : "bg-white border-slate-300 text-[#9C8A78]"
                } ${isClickable ? "cursor-pointer" : "cursor-not-allowed"}`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4 stroke-[3]" />
                ) : (
                  <span>{s.number}</span>
                )}
              </button>

              {/* Stepper Titles */}
              <div className="absolute top-11 flex flex-col items-center w-36 text-center">
                <span className={`text-xs font-bold font-display ${
                  isActive ? "text-[#5A3A24]" : isCompleted ? "text-[#3F6212]" : "text-[#9C8A78]"
                }`}>
                  {s.label}
                </span>
                <span className="text-[10px] text-[#9C8A78] mt-0.5 font-medium leading-none">
                  {s.desc}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Spacer to compensate for absolute positioned stepper labels */}
      <div className="h-8" />
    </div>
  );
}
