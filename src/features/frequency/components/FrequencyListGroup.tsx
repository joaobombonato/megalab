import React from 'react';
import { TrendingUp, Zap, Clock } from 'lucide-react';

interface FrequencyListGroupProps {
    freqStats: any;
    recentFreq: any;
    analysis: any;
    drawsCount: number;
}

export const FrequencyListGroup: React.FC<FrequencyListGroupProps> = ({ freqStats, recentFreq, analysis, drawsCount }) => {
    return (
        <div className="grid lg:grid-cols-3 gap-6">
            {/* General Frequency */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
                <div className="bg-emerald-50 px-5 py-4 border-b border-emerald-100">
                    <h3 className="text-xs font-black text-emerald-800 uppercase italic tracking-widest flex items-center gap-2">
                        <TrendingUp size={14} /> Frequência Geral (Histórico)
                    </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                    {Object.entries(freqStats.freq)
                        .sort((a: any, b: any) => b[1] - a[1])
                        .map(([num, count]: [string, any]) => (
                            <div key={num} className="bg-slate-50 p-2 rounded-lg flex items-center justify-between group hover:bg-emerald-50 transition border border-transparent hover:border-emerald-100">
                                <div className="flex items-center gap-3">
                                    <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black">{num.padStart(2, '0')}</span>
                                    <div className="text-[10px] font-bold text-slate-500">{((count / drawsCount) * 100).toFixed(1)}%</div>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs font-black text-slate-700">{count} sorteios</span>
                                </div>
                            </div>
                        ))}
                </div>
            </div>

            {/* Recent Frequency */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
                <div className="bg-blue-50 px-5 py-4 border-b border-blue-100">
                    <h3 className="text-xs font-black text-blue-800 uppercase italic tracking-widest flex items-center gap-2">
                        <Zap size={14} /> Frequência Recente (Últimos 10)
                    </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                    {Object.entries(recentFreq)
                        .sort((a: any, b: any) => b[1] - a[1])
                        .map(([num, count]: [string, any]) => (
                            <div key={num} className="bg-slate-50 p-2 rounded-lg flex items-center justify-between group hover:bg-blue-50 transition border border-transparent hover:border-blue-100">
                                <div className="flex items-center gap-3">
                                    <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${count > 0 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'}`}>{num.padStart(2, '0')}</span>
                                    <div className="text-[10px] font-bold text-slate-500">{count > 0 ? (count * 10) + '%' : '0%'} </div>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs font-black text-slate-700">{count}x</span>
                                </div>
                            </div>
                        ))}
                </div>
            </div>

            {/* Individual Delays */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
                <div className="bg-orange-50 px-5 py-4 border-b border-orange-100">
                    <h3 className="text-xs font-black text-orange-800 uppercase italic tracking-widest flex items-center gap-2">
                        <Clock size={14} /> Atrasos Individuais (Estudo Gap)
                    </h3>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                    {analysis.individuals
                        .filter((i: any) => i.currentDelay >= 10)
                        .sort((a: any, b: any) => b.currentDelay - a.currentDelay)
                        .map((item: any) => (
                            <div key={item.key} className="bg-slate-50 p-2 rounded-lg flex flex-col gap-2 group hover:bg-orange-50 transition border border-transparent hover:border-orange-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <span className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs font-black">{item.key.padStart(2, '0')}</span>
                                        <span className="text-lg font-black text-slate-800">{item.currentDelay} <span className="text-[10px] text-orange-600 uppercase">sorteios</span></span>
                                    </div>
                                    {item.currentDelay > item.avgExpected && item.currentDelay > item.avgRealSpacing && item.confidence >= 50 && <Zap size={14} className="text-amber-500 fill-current animate-pulse" />}
                                </div>
                                <div className="grid grid-cols-4 gap-1 text-center">
                                    <div className="bg-white/50 py-1 rounded">
                                        <div className="text-[8px] text-slate-400 font-bold uppercase">Min</div>
                                        <div className="text-[10px] font-black">{item.minInterval}</div>
                                    </div>
                                    <div className="bg-white/50 py-1 rounded">
                                        <div className="text-[8px] text-slate-400 font-bold uppercase">Espaç.</div>
                                        <div className="text-[10px] font-black text-blue-600">{item.avgRealSpacing.toFixed(1)}</div>
                                    </div>
                                    <div className="bg-white/50 py-1 rounded">
                                        <div className="text-[8px] text-slate-400 font-bold uppercase">M.Esp.</div>
                                        <div className="text-[10px] font-black">{item.avgExpected.toFixed(1)}</div>
                                    </div>
                                    <div className="bg-white/50 py-1 rounded">
                                        <div className="text-[8px] text-slate-400 font-bold uppercase">Max</div>
                                        <div className="text-[10px] font-black">{item.maxInterval}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                </div>
            </div>
        </div>
    );
};
