/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { User, FileText, CreditCard, CheckCircle, FileSliders } from 'lucide-react';

interface KioskStepperProps {
  currentStep: number;
  steps: { title: string; desc: string; icon: any }[];
}

export default function KioskStepper({ currentStep, steps }: KioskStepperProps) {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-3" id="kiosk-stepper-container">
      <div className="relative flex items-center justify-between">
        {/* Connection Line */}
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-zinc-200 dark:bg-zinc-800 rounded-full z-0">
          <div 
            className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
          />
        </div>

        {/* Steps */}
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const isActive = idx === currentStep;
          const isCompleted = idx < currentStep;

          return (
            <div 
              key={idx} 
              className="flex flex-col items-center relative z-10"
              id={`stepper-node-${idx}`}
            >
              <div 
                className={`w-14 h-14 rounded-full flex items-center justify-center border-2 shadow-md transition-all duration-300 ${
                  isActive 
                    ? 'bg-emerald-500 border-emerald-500 text-white scale-110 ring-4 ring-emerald-500/20' 
                    : isCompleted 
                      ? 'bg-emerald-600 border-emerald-600 text-white' 
                      : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-500'
                }`}
              >
                {isCompleted ? <CheckCircle className="w-6 h-6" /> : <Icon className="w-6 h-6" />}
              </div>
              
              <span className={`text-xs font-semibold mt-2 text-center max-w-[80px] md:max-w-none transition-colors duration-300 ${
                isActive 
                  ? 'text-emerald-500 font-bold dark:text-emerald-400' 
                  : isCompleted 
                    ? 'text-zinc-700 dark:text-zinc-300' 
                    : 'text-zinc-400'
              }`}>
                {step.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
