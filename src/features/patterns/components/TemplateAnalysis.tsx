import React from 'react';
import { TrendingUp, AlertTriangle } from 'lucide-react';

interface TemplateAnalysisProps {
    templateRanking: any[];
    filteredTemplates: any[];
    filterStats: any;
    templateFilter: string;
    setTemplateFilter: (filter: string) => void;
    showFullList: boolean;
    setShowFullList: (show: boolean) => void;
    saturation: number;
}

export const TemplateAnalysis: React.FC<TemplateAnalysisProps> = ({
    templateRanking,
    filteredTemplates,
    filterStats,
    templateFilter,
    setTemplateFilter,
    showFullList,
    setShowFullList,
    saturation
}) => {
    return (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative">
            <div className="flex flex-col gap-6 mb-6 border-b border-slate-100 pb-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                            <TrendingUp size={24} className="text-blue-600" /> TOP 10 TEMPLATES
                        </h3>
                        <p className="text-slate-400 text-xs mt-1">Os modelos de composição mais frequentes da história</p>
                    </div>
                    <div className="text-right">
                        <div className="text-3xl font-black text-slate-800 tracking-tighter">
                            {saturation.toFixed(1)}%
                        </div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Saturação Total</div>
                    </div>
                </div>

                <div className="flex gap-2 text-[10px] font-bold uppercase text-slate-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Ouro (Top 1-10)</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-300"></span> Prata (Top 11-30)</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400"></span> Bronze</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {templateRanking.slice(0, 10).map((template: any, idx: number) => {
                    const isLate = template.currentDelay > template.everyX;
                    const isMuchLate = template.currentDelay > template.everyX * 2;

                    return (
                        <div key={idx} className={`relative overflow-hidden border p-4 rounded-xl transition group ${isMuchLate ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-100 hover:border-blue-300 hover:shadow-md'
                            }`}>
                            <div className="absolute top-0 right-0 p-3 opacity-10 font-black text-6xl text-slate-900 leading-none -mt-2 -mr-2 select-none">
                                #{idx + 1}
                            </div>

                            <div className="relative z-10">
                                <div className="flex justify-between items-start mb-2">
                                    <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase flex items-center gap-1 ${idx < 3 ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' : 'bg-slate-100 text-slate-600'
                                        }`}>
                                        {idx === 0 && '👑'} {template.classification}
                                    </span>
                                    <span className="text-[10px] text-slate-500 font-bold bg-white/50 px-1 rounded backdrop-blur-sm">
                                        {template.count}x ({template.freq})
                                    </span>
                                </div>

                                <div className="text-xs font-black text-slate-700 mb-3 pr-8">
                                    {template.name}
                                </div>

                                <div className="flex items-center gap-3 text-[10px]">
                                    <div className="flex flex-col">
                                        <span className="text-slate-400 uppercase font-bold text-[8px]">Média</span>
                                        <span className="font-mono font-bold text-slate-600">{Math.round(template.everyX)}</span>
                                    </div>
                                    <div className="w-px h-6 bg-slate-200"></div>
                                    <div className="flex flex-col">
                                        <span className={`${isLate ? 'text-amber-500' : 'text-slate-400'} uppercase font-bold text-[8px]`}>Atual</span>
                                        <span className={`font-mono font-bold ${isLate ? 'text-amber-600' : 'text-slate-600'}`}>
                                            {template.currentDelay}
                                        </span>
                                    </div>

                                    {isLate && (
                                        <div className="ml-auto bg-amber-100 text-amber-700 px-2 py-1 rounded text-[9px] font-bold flex items-center gap-1 animate-pulse">
                                            <AlertTriangle size={10} /> {isMuchLate ? 'CRÍTICO' : 'ATRASADO'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-6 text-center">
                {!showFullList ? (
                    <button
                        onClick={() => setShowFullList(true)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center justify-center gap-1 mx-auto transition-colors bg-blue-50 px-4 py-2 rounded-full border border-blue-100 hover:bg-blue-100"
                    >
                        Ver todos os {templateRanking.length} templates <TrendingUp size={14} />
                    </button>
                ) : (
                    <div className="mt-8 pt-8 border-t border-slate-100 animate-fadeIn">
                        <div className="flex flex-col gap-6 mb-6">
                            <div className="flex justify-between items-center">
                                <h3 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                                    📋 Lista Completa e Filtros
                                </h3>
                                <button
                                    onClick={() => setShowFullList(false)}
                                    className="text-xs text-slate-400 hover:text-slate-600"
                                >
                                    Ocultar lista
                                </button>
                            </div>

                            <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100 gap-1.5 flex-wrap items-center">
                                <div className="flex gap-1 flex-wrap">
                                    {[
                                        { id: 'ouro', label: `Ouro ${filterStats.ouro.pct}% (${filterStats.ouro.count})` },
                                        { id: 'prata', label: `Prata ${filterStats.prata.pct}% (${filterStats.prata.count})` },
                                        { id: 'bronze', label: `Bronze ${filterStats.bronze.pct}% (${filterStats.bronze.count})` },
                                        { id: 'raro', label: `Raro ${filterStats.raro.pct}% (${filterStats.raro.count})` },
                                        { id: 'rarissimo', label: `Raríssimo ${filterStats.rarissimo.pct}% (${filterStats.rarissimo.count})` }
                                    ].map(f => (
                                        <button
                                            key={f.id}
                                            onClick={() => setTemplateFilter(f.id)}
                                            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap ${templateFilter === f.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
                                                }`}
                                        >
                                            {f.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="w-px h-6 bg-slate-200 mx-1 hidden md:block"></div>

                                <button
                                    onClick={() => setTemplateFilter('atrasados')}
                                    className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap border flex items-center gap-2 ${templateFilter === 'atrasados'
                                            ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30 border-amber-600'
                                            : 'bg-white text-slate-400 border-slate-200 hover:border-amber-300 hover:text-amber-500 hover:bg-amber-50'
                                        }`}
                                >
                                    <AlertTriangle size={12} className={templateFilter === 'atrasados' ? "text-white" : "text-amber-500"} />
                                    ⚠️ Atrasados ({filterStats.atrasados.count})
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                            {filteredTemplates.map((template: any) => {
                                const isLate = template.currentDelay > template.everyX;
                                return (
                                    <div key={template.name} className={`border p-4 rounded-xl transition group flex flex-col justify-between ${isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                                        }`}>
                                        <div>
                                            <div className="flex justify-between items-start mb-2">
                                                <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${template.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' :
                                                        template.classification === 'Prata' ? 'bg-slate-300 text-slate-800' :
                                                            template.classification === 'Bronze' ? 'bg-orange-400 text-white' :
                                                                template.classification === 'Raro' ? 'bg-indigo-400 text-white' : 'bg-slate-600 text-slate-300'
                                                    }`}>
                                                    {template.classification}
                                                </span>
                                                <span className="text-[10px] text-slate-500 font-bold">{template.count}x</span>
                                            </div>
                                            <div className="text-xs font-black text-slate-700 group-hover:text-blue-600 transition mb-3">
                                                {template.name}
                                            </div>
                                        </div>
                                        <div className={`flex justify-between items-end border-t pt-2 ${isLate ? 'border-amber-200' : 'border-slate-200'}`}>
                                            <div className="flex flex-col">
                                                <div className="flex gap-2 text-[8px] font-black uppercase">
                                                    <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className="font-mono">{Math.round(template.everyX)}</span></span>
                                                    <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                                        {isLate && <AlertTriangle size={8} />}
                                                        Atraso: <span className="font-mono">{template.currentDelay}</span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
