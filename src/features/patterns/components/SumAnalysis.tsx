import React from 'react';
import { TrendingUp } from 'lucide-react';

interface SumAnalysisProps {
    sumAnalysis: any;
}

export const SumAnalysis: React.FC<SumAnalysisProps> = ({ sumAnalysis }) => {
    if (!sumAnalysis) return null;

    return (
        <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                🔬 Análise de Somatória - Dados Reais <span className="text-xs font-normal text-slate-400">(atualiza automaticamente)</span>
            </h3>

            {/* Métricas Básicas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-black/20 p-3 rounded-xl">
                    <div className="text-purple-300 text-xs uppercase">Menor Soma</div>
                    <div className="text-2xl font-bold">{sumAnalysis.minSum}</div>
                </div>
                <div className="bg-black/20 p-3 rounded-xl">
                    <div className="text-purple-300 text-xs uppercase">Maior Soma</div>
                    <div className="text-2xl font-bold">{sumAnalysis.maxSum}</div>
                </div>
                <div className="bg-black/20 p-3 rounded-xl">
                    <div className="text-purple-300 text-xs uppercase">Média</div>
                    <div className="text-2xl font-bold">{sumAnalysis.avgSum.toFixed(1)}</div>
                </div>
                <div className="bg-black/20 p-3 rounded-xl">
                    <div className="text-purple-300 text-xs uppercase">Mediana</div>
                    <div className="text-2xl font-bold">{sumAnalysis.medianSum}</div>
                </div>
            </div>

            {/* Métricas Avançadas */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
                <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
                    <div className="text-purple-300 text-[10px] uppercase font-bold">Desvio Padrão</div>
                    <div className="text-lg font-bold">{sumAnalysis.stdDev?.toFixed(1) || '-'}</div>
                </div>
                <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
                    <div className="text-purple-300 text-[10px] uppercase font-bold">IQR (Q3-Q1)</div>
                    <div className="text-lg font-bold">{sumAnalysis.iqr || '-'}</div>
                </div>
                <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
                    <div className="text-purple-300 text-[10px] uppercase font-bold">Moda</div>
                    <div className="text-lg font-bold">{sumAnalysis.mode || '-'}</div>
                </div>
                <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
                    <div className="text-purple-300 text-[10px] uppercase font-bold">Assimetria</div>
                    <div className="text-lg font-bold">{sumAnalysis.skewness?.toFixed(2) || '-'}</div>
                </div>
                <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20 col-span-2">
                    <div className="text-purple-300 text-[10px] uppercase font-bold">IC 95%</div>
                    <div className="text-lg font-bold">
                        {sumAnalysis.confidenceInterval ? `${sumAnalysis.confidenceInterval.lower} - ${sumAnalysis.confidenceInterval.upper}` : '-'}
                    </div>
                </div>
            </div>

            {/* Indicador de Tendência Recente */}
            {sumAnalysis.recentTrend && (
                <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 p-4 rounded-xl border border-indigo-500/30 mb-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                        <div>
                            <div className="text-indigo-300 text-xs uppercase font-bold mb-1">📈 Tendência Últimos 50 Sorteios</div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm">Média Recente: <strong className="text-white">{sumAnalysis.recentTrend.avgRecent.toFixed(1)}</strong></span>
                                <span className="text-slate-400">vs</span>
                                <span className="text-sm">Histórica: <strong className="text-white">{sumAnalysis.recentTrend.avgHistorical.toFixed(1)}</strong></span>
                            </div>
                        </div>
                        <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm ${sumAnalysis.recentTrend.direction === 'up' ? 'bg-emerald-500/20 text-emerald-400' :
                                sumAnalysis.recentTrend.direction === 'down' ? 'bg-red-500/20 text-red-400' :
                                    'bg-slate-500/20 text-slate-400'
                            }`}>
                            {sumAnalysis.recentTrend.direction === 'up' && <TrendingUp size={18} />}
                            {sumAnalysis.recentTrend.direction === 'down' && <TrendingUp size={18} className="rotate-180" />}
                            {sumAnalysis.recentTrend.direction === 'stable' && <span>→</span>}
                            <span>
                                {sumAnalysis.recentTrend.direction === 'up' ? 'SUBINDO' :
                                    sumAnalysis.recentTrend.direction === 'down' ? 'DESCENDO' : 'ESTÁVEL'}
                            </span>
                            <span className="text-xs opacity-70">({sumAnalysis.recentTrend.delta > 0 ? '+' : ''}{sumAnalysis.recentTrend.delta.toFixed(1)})</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="mb-6">
                <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Distribuição por Faixas</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                    {sumAnalysis.distribution.map((d: any) => (
                        <div key={d.range} className="bg-black/20 p-2 rounded-lg text-xs">
                            <span className="font-bold">{d.range}</span>: {d.count}x ({d.pct.toFixed(1)}%)
                        </div>
                    ))}
                </div>
            </div>

            <div className="mb-6">
                <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Percentis (P10 a P90 = Recomendados)</h4>
                <div className="flex flex-wrap gap-2">
                    {sumAnalysis.percentiles.map((p: any) => (
                        <div key={p.p} className="bg-black/20 p-2 rounded-lg text-[11px]">
                            <span className="text-purple-300">P{p.p}:</span> {p.value}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
