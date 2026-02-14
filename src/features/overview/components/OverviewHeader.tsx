import React from 'react';
import { Calendar, CheckCircle2 } from 'lucide-react';
import { Draw } from '../../../types';

interface OverviewHeaderProps {
    lastDraw: Draw;
    lastGameStats: any;
    confirmedMessages: string[];
}

export const OverviewHeader: React.FC<OverviewHeaderProps> = ({ lastDraw, lastGameStats, confirmedMessages }) => {
    const getBallStyle = (num: number, prevDezenas: number[], insideSet: Set<number>) => {
        if (prevDezenas.includes(num)) return 'bg-purple-600 text-white shadow-purple-500/30 ring-2 ring-purple-200';
        if (insideSet.has(num)) return 'bg-emerald-500 text-white shadow-emerald-500/30 ring-2 ring-emerald-200';
        return 'bg-red-500 text-white shadow-red-500/30 ring-2 ring-red-200';
    };

    return (
        <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
            {/* Header */}
            <div className="bg-slate-900 text-white p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
                    <div>
                        <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest mb-1">
                            <Calendar size={14} /> {lastDraw.data}
                        </div>
                        <h2 className="text-3xl font-black text-white">Concurso <span className="text-emerald-400">#{lastDraw.concurso}</span></h2>
                    </div>

                    {/* Balls */}
                    <div className="flex gap-3 scale-90 md:scale-100 origin-left">
                        {lastGameStats.nums.map((n: number) => (
                            <div key={n} className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black shadow-lg ${getBallStyle(n, lastGameStats.previousDezenas, lastGameStats.numbersInLast10)}`}>
                                {String(n).padStart(2, '0')}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Confirmed Alerts Banner (Complex Only) */}
            {confirmedMessages.length > 0 && (
                <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-2 flex items-center gap-2">
                        <CheckCircle2 size={12} /> Alertas Anteriores Confirmados:
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {confirmedMessages.map((alert, i) => (
                            <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-emerald-200 rounded-lg text-[10px] font-bold text-emerald-700 shadow-sm">
                                {alert}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
