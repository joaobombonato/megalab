import React, { useState } from 'react';
import { MultiNumberStats } from '../../../core/clusters';
import { Zap } from 'lucide-react';

interface StatTableProps {
    title: string;
    data: MultiNumberStats[];
    limit?: number;
    description?: string;
    showTiers?: boolean;
}

export const StatTable: React.FC<StatTableProps> = ({ title, data, limit = 0, description, showTiers = false }) => {
    const [filterMode, setFilterMode] = useState<'all' | 'alerts'>('alerts');

    if (!data || data.length === 0) return null;

    // Calculate tiers based on position (divide into 3 equal parts)
    const calculateTiers = (items: MultiNumberStats[]) => {
        const sorted = [...items].sort((a, b) => b.count - a.count);
        const total = sorted.length;
        const thirdSize = Math.ceil(total / 3);
        const tierMap = new Map<string, string>();

        sorted.forEach((item, idx) => {
            if (idx < thirdSize) tierMap.set(item.key, 'OURO');
            else if (idx < thirdSize * 2) tierMap.set(item.key, 'PRATA');
            else tierMap.set(item.key, 'BRONZE');
        });
        return tierMap;
    };

    const tierMap = showTiers ? calculateTiers(data) : new Map();

    const getTierBadge = (key: string) => {
        if (!showTiers) return null;
        const tier = tierMap.get(key);
        if (!tier) return null;

        const styles: Record<string, string> = {
            'OURO': 'bg-yellow-400 text-yellow-900',
            'PRATA': 'bg-slate-300 text-slate-800',
            'BRONZE': 'bg-orange-400 text-white'
        };

        return (
            <span className={`text-[7px] font-black uppercase px-1 py-0.5 rounded ml-1 ${styles[tier]}`}>
                {tier}
            </span>
        );
    };

    // Filter logic
    const filteredData = filterMode === 'alerts'
        ? data.filter(item => {
            const isDelayedExpected = item.currentDelay > item.avgExpected;
            const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
            return isDelayedExpected && isDelayedReal && item.confidence >= 50;
        })
        : data;

    const displayedData = limit > 0 ? filteredData.slice(0, limit) : filteredData;

    // Count alerts for badge
    const alertCount = data.filter(item => {
        const isDelayedExpected = item.currentDelay > item.avgExpected;
        const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
        return isDelayedExpected && isDelayedReal && item.confidence >= 50;
    }).length;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[420px]">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-100">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-black text-slate-800 uppercase italic tracking-wider flex items-center gap-2">
                        {title}
                        {showTiers && <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">O+P+B</span>}
                    </h3>
                    <div className="flex gap-1">
                        <button
                            onClick={() => setFilterMode('all')}
                            className={`px-2 py-1 rounded text-[9px] font-black uppercase transition ${filterMode === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
                        >
                            Todos ({data.length})
                        </button>
                        <button
                            onClick={() => setFilterMode('alerts')}
                            className={`px-2 py-1 rounded text-[9px] font-black uppercase transition flex items-center gap-1 ${filterMode === 'alerts' ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'} ${alertCount > 0 ? 'animate-pulse' : ''}`}
                        >
                            <Zap size={10} /> Alertas ({alertCount})
                        </button>
                    </div>
                </div>
                {description && <p className="text-[10px] text-slate-400 font-bold uppercase">{description}</p>}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left table-fixed">
                    <thead className="bg-slate-50/80 text-[9px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 z-10 backdrop-blur-sm">
                        <tr>
                            <th className="px-3 py-3 w-[22%]">Padrão</th>
                            <th className="px-2 py-3 w-[10%] text-center">N</th>
                            <th className="px-2 py-3 w-[12%] text-center">Atraso</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Média Esperada = Total Concursos / Ocorrências">M.Esp.</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Espaçamento Real Médio">Espaç.</th>
                            <th className="px-2 py-3 w-[10%] text-center" title="Saturação (Atraso / Espaçamento)">Sat.</th>
                            <th className="px-2 py-3 w-[14%] text-center">Min/Max</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Índice de Confiança">Conf.</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {displayedData.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-[10px] font-bold uppercase">
                                    Nenhum alerta nesta categoria
                                </td>
                            </tr>
                        ) : displayedData.map((item) => {
                            const isDelayedExpected = item.currentDelay > item.avgExpected;
                            const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
                            const isAlert = isDelayedExpected && isDelayedReal && item.confidence >= 50;

                            return (
                                <tr key={item.key} className={`text-[10px] hover:bg-slate-50 transition ${isAlert ? 'bg-amber-50/50' : ''}`}>
                                    <td className="px-3 py-2 font-black text-slate-700 break-words">
                                        {item.key}
                                        {getTierBadge(item.key)}
                                    </td>
                                    <td className="px-2 py-2 font-medium text-center">{item.count}x</td>
                                    <td className={`px-2 py-2 font-black text-center ${isAlert ? 'text-amber-600' : 'text-slate-700'}`}>
                                        {item.currentDelay}
                                    </td>
                                    <td className="px-2 py-2 text-slate-500 text-center">{item.avgExpected.toFixed(1)}</td>
                                    <td className="px-2 py-2 text-blue-600 text-center font-bold">{item.avgRealSpacing > 0 ? item.avgRealSpacing.toFixed(1) : '-'}</td>
                                    <td className="px-2 py-2 text-center font-black text-[9px]">
                                        <span className={`px-1.5 py-0.5 rounded ${
                                            (item.saturation || 0) > 120 ? 'bg-red-100 text-red-700' :
                                                (item.saturation || 0) > 80 ? 'bg-amber-100 text-amber-700' :
                                                    'bg-emerald-50 text-emerald-600'
                                            }`}>
                                            {(item.saturation || 0).toFixed(0)}%
                                        </span>
                                    </td>
                                    <td className="px-2 py-2 text-[9px] text-slate-400 font-medium tracking-tighter text-center">
                                        <span className="text-emerald-600">{item.minInterval}</span>/<span className="text-red-600">{item.maxInterval}</span>
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                        {item.confidence > 0 ? (
                                            <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black ${item.confidence >= 70 ? 'bg-emerald-100 text-emerald-700' : item.confidence >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                                {item.confidence}%
                                            </div>
                                        ) : '-'}
                                        {isAlert && <Zap size={10} className="inline ml-1 text-amber-500 fill-current" />}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 text-[8px] text-slate-400 font-bold uppercase flex justify-between">
                <span>Exibindo: {displayedData.length} de {filteredData.length}</span>
                <span className="flex items-center gap-1"><Zap size={8} className="text-amber-500" /> = Atraso {'>'} Ambas Médias + Conf≥50%</span>
            </div>
        </div>
    );
};
