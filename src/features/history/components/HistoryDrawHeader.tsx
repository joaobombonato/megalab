import React from 'react';
import { Calendar, CheckCircle2, Flag } from 'lucide-react';

interface HistoryDrawHeaderProps {
    draw: any;
    messages: string[];
    isTemplateConfirmed: boolean;
    templateName: string;
    isClosingDraw: boolean;
    cycleIdx: number;
    getDelay: (n: number) => number | string;
}

export const HistoryDrawHeader: React.FC<HistoryDrawHeaderProps> = ({ 
    draw, 
    messages, 
    isTemplateConfirmed, 
    templateName, 
    isClosingDraw, 
    cycleIdx,
    getDelay
}) => {
    return (
        <>
            {isClosingDraw && (
                <div className="flex justify-center my-6">
                    <div className="bg-gradient-to-r from-red-600 to-red-800 text-white px-6 py-2.5 rounded-full shadow-lg border-2 border-white flex items-center gap-2 animate-pulse">
                        <Flag size={16} className="fill-current" />
                        <span className="text-xs font-black uppercase tracking-widest">
                            🏁 CICLO #{cycleIdx + 1} FINALIZADO NO CONCURSO #{draw.concurso}
                        </span>
                    </div>
                </div>
            )}
            
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    {/* Left: ID & Date */}
                    <div className="flex items-center gap-4">
                        <span className="bg-slate-900 text-white px-3 py-1.5 rounded text-sm font-black">#{draw.concurso}</span>
                        <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            <Calendar size={14} /> {draw.data}
                        </span>
                    </div>

                    {/* Right: Balls */}
                    <div className="flex gap-1.5">
                        {draw.dezenas.map((n: number) => {
                            const delay = getDelay(n);
                            let ballStyle = 'bg-white text-slate-600 border-slate-200';
                            if (delay === 1) ballStyle = 'bg-purple-600 text-white border-purple-400 shadow-purple-200';
                            else if (typeof delay === 'number') ballStyle = 'bg-emerald-500 text-white border-emerald-400 shadow-emerald-200';
                            else ballStyle = 'bg-red-500 text-white border-red-400 shadow-red-200';

                            return (
                                <div key={n} title={delay === 'F' ? 'FORA (novo)' : `Atraso: ${delay}`} className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-sm font-black shadow-sm cursor-help transition-transform hover:scale-110 ${ballStyle}`}>
                                    {String(n).padStart(2, '0')}
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Banner: Alerts */}
                {messages.length > 0 && (
                    <div className="w-full bg-emerald-50 border border-emerald-100 rounded-lg p-3 mt-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 mb-2 flex items-center gap-1.5">
                            <CheckCircle2 size={12} /> Alertas Confirmados:
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {messages.map((alert, i) => (
                                <span key={i} className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-emerald-200 rounded text-[9px] font-bold text-emerald-700 shadow-sm">
                                    {alert.replace('🎯 ', '')}
                                </span>
                            ))}
                            {isTemplateConfirmed && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-emerald-200 rounded text-[9px] font-bold text-emerald-700 shadow-sm">
                                    Template: {templateName} (Confirmado)
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};
