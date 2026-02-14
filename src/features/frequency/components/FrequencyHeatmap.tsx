import React from 'react';
import { History } from 'lucide-react';
import { FrequencyFilters } from './FrequencyFilters';

interface FrequencyHeatmapProps {
    freqStats: any;
    avgFreq: number;
    filters: any;
    monthNames: string[];
    getHeatColor: (count: number, avg: number) => string;
}

export const FrequencyHeatmap: React.FC<FrequencyHeatmapProps> = ({ freqStats, avgFreq, filters, monthNames, getHeatColor }) => {
    return (
        <div className="bg-slate-900 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] -mr-32 -mt-32 rounded-full"></div>
            <div className="relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                    <div>
                        <h3 className="text-2xl font-black italic tracking-tight flex items-center gap-3">
                            <History className="text-emerald-400" /> ANÁLISE TEMPORAL (HEATMAP)
                        </h3>
                        <p className="text-slate-400 text-sm mt-1">Nível de atividade estatística por período.</p>
                    </div>
                    <FrequencyFilters filters={filters} years={freqStats.years} monthNames={monthNames} />
                </div>

                <div className="grid grid-cols-6 sm:grid-cols-10 gap-3">
                    {Array.from({ length: 60 }, (_, i) => i + 1).map(n => {
                        const count = freqStats.freq[n];
                        return (
                            <div key={n} title={`${count}x`} className={`${getHeatColor(count, avgFreq)} h-14 rounded-xl flex flex-col items-center justify-center transition-all duration-300 hover:scale-115 hover:z-20 cursor-help`}>
                                <span className="text-xs font-black">{n.toString().padStart(2, '0')}</span>
                                <span className="text-[9px] font-bold opacity-75">{count}x</span>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    );
};
