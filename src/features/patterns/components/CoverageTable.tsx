import React from 'react';
import { PATTERN_CONFIGS } from '../../../core/alerts/index';

interface CoverageTableProps {
    enhancedPatternsAnalysis: any[];
}

export const CoverageTable: React.FC<CoverageTableProps> = ({ enhancedPatternsAnalysis }) => {
    if (enhancedPatternsAnalysis.length === 0) return null;

    return (
        <div className="bg-slate-900 p-8 rounded-3xl shadow-2xl relative overflow-hidden border border-white/5">
            <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/10 blur-[120px] -ml-48 -mt-48 rounded-full"></div>

            <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-white">
                📊 Validação de Cobertura de Padrões <span className="text-xs font-normal text-slate-400">(Dados Reais)</span>
            </h3>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-800 text-slate-300 uppercase text-xs">
                        <tr>
                            <th className="px-4 py-3 rounded-l-lg">Padrão</th>
                            <th className="px-4 py-3">Exploração Histórica</th>
                            <th className="px-4 py-3">Cobertura Recomendada</th>
                            <th className="px-4 py-3">Cobertura Raros</th>
                            <th className="px-4 py-3">COBERTURA TOTAL</th>
                            <th className="px-4 py-3 rounded-r-lg">Excedente / Complemento</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                        {enhancedPatternsAnalysis.map((p: any) => (
                            <tr key={p.pattern} className="hover:bg-slate-800/50 transition">
                                <td className="px-4 py-3 font-bold text-slate-100 flex items-center gap-2">
                                    <span className="text-lg opacity-80">{p.emoji || PATTERN_CONFIGS[p.pattern]?.emoji}</span>
                                    {p.name}
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full transition-all ${p.saturation >= 50 ? 'bg-indigo-500' : 'bg-slate-500'}`}
                                                    style={{ width: `${Math.min(p.saturation || 0, 100)}%` }}
                                                ></div>
                                            </div>
                                            <span className={`${p.saturation >= 50 ? 'text-indigo-400' : 'text-slate-400'} font-bold text-xs`}>
                                                {Math.min(p.saturation || 0, 100).toFixed(0)}%
                                            </span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                                            {p.observed || 0}/{p.theoretical || '?'} Já Sorteados
                                        </div>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                                            <div className="h-full bg-emerald-500" style={{ width: `${typeof p.coverage.recPct === 'number' ? p.coverage.recPct.toFixed(2) : parseFloat(p.coverage.recPct).toFixed(2)}%` }}></div>
                                        </div>
                                        <span className="text-emerald-400 font-bold">{typeof p.coverage.recPct === 'number' ? p.coverage.recPct.toFixed(2) : p.coverage.recPct}%</span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                                        {p.recommended.join(', ')}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                                            <div className="h-full bg-violet-500" style={{ width: `${typeof p.coverage.extraPct === 'number' ? p.coverage.extraPct.toFixed(2) : parseFloat(p.coverage.extraPct).toFixed(2)}%` }}></div>
                                        </div>
                                        <span className="text-violet-400 font-bold">{typeof p.coverage.extraPct === 'number' ? p.coverage.extraPct.toFixed(2) : p.coverage.extraPct}%</span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                                        {p.extra.join(', ')}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`font-bold px-2 py-1 rounded ${
                                        (typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct : parseFloat(p.coverage.totalPct)) >= 99.9 ? 'bg-blue-900/50 text-blue-300 border border-blue-700' :
                                        (typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct : parseFloat(p.coverage.totalPct)) >= 99 ? 'bg-teal-900/50 text-teal-300 border border-teal-700' :
                                        'bg-red-900/50 text-red-300 border border-red-700'
                                    }`}>
                                        {typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct.toFixed(2) : p.coverage.totalPct}%
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-xs text-amber-300 font-medium whitespace-pre-wrap">
                                    {p.suggestion !== "Nenhum (100% coberto)" ? (
                                        <span>{p.suggestion}</span>
                                    ) : (
                                        <span className="text-emerald-500 flex items-center gap-1">✅ 100% Coberto</span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
