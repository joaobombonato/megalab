
import React from 'react';
import { FunnelStep } from '../types';
import { Filter, CheckCircle } from 'lucide-react';

interface FunnelVisualizerProps {
    steps: FunnelStep[];
}

export const FunnelVisualizer: React.FC<FunnelVisualizerProps> = ({ steps }) => {
    if (!steps || steps.length === 0) return null;

    return (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h3 className="text-sm font-black text-slate-700 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Filter size={16} className="text-emerald-500" />
                Processo de Decisão (Funil)
            </h3>

            <div className="space-y-0 relative">
                {/* Vertical Line */}
                <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-100 z-0" />

                {steps.map((step, idx) => (
                    <div key={idx} className="relative z-10 flex gap-4 pb-6 last:pb-0 group">
                        {/* Icon/Circle */}
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border-4 border-white shadow-sm transition-all duration-300
                            ${idx === steps.length - 1 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-emerald-100 group-hover:text-emerald-600'}
                        `}>
                            {idx === steps.length - 1 ? <CheckCircle size={20} /> : <span className="font-bold text-sm">{idx + 1}</span>}
                        </div>

                        {/* Content */}
                        <div className="flex-1 pt-1">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                                        {step.stage === 'zones' && 'Eliminação de Zonas'}
                                        {step.stage === 'inside_out' && 'Separação Dentro/Fora'}
                                        {step.stage === 'selection' && 'Seleção Inteligente'}
                                        {step.stage === 'validation' && 'Validação Final'}
                                    </h4>
                                    <p className="text-xs text-slate-500 font-medium mt-1">
                                        {step.description}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Redução</div>
                                    <div className="text-sm font-black text-slate-700">
                                        {step.inputSize} <span className="text-slate-300 mx-1">→</span> {step.outputSize}
                                    </div>
                                </div>
                            </div>

                            {/* Details (Details or Eliminated/Selected) */}
                            <div className="mt-3 bg-slate-50 rounded-lg p-3 border border-slate-100">
                                {step.details && step.details.map((detail, dIdx) => (
                                    <div key={dIdx} className="text-[10px] text-slate-500 font-medium flex items-center gap-1.5 mb-1 last:mb-0">
                                        <div className="w-1 h-1 rounded-full bg-slate-300" />
                                        {detail}
                                    </div>
                                ))}

                                {step.eliminated && step.eliminated.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-slate-100">
                                        <span className="text-[9px] font-bold text-red-400 uppercase">Eliminados ({step.eliminated.length}):</span>
                                        <div className="flex flex-wrap gap-1 mt-1">
                                            {step.eliminated.map(n => (
                                                <span key={n} className="text-[9px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded-full font-bold">
                                                    {n}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
