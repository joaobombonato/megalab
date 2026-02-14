import React from 'react';

interface SimulationResultsProps {
    results: {
        total: number;
        passed: number;
        pct: number;
        passedWithAlerts: number;
        pctWithAlerts: number;
        steps: { filter: string; passed: number; pct: number }[];
        enabledCount: number;
        alertsRecovered: number;
    };
    useDelayAlerts: boolean;
}

export const SimulationResults: React.FC<SimulationResultsProps> = ({ results, useDelayAlerts }) => {
    const fmt = (n: number) => n.toLocaleString('pt-BR');

    return (
        <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 rounded-xl text-white mt-4">
            <div className="flex items-center justify-between mb-3">
                <span className="text-slate-400 text-xs uppercase tracking-wide">Resultado</span>
                <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full">
                    {results.enabledCount} filtro{results.enabledCount !== 1 ? 's' : ''} ativo{results.enabledCount !== 1 ? 's' : ''}
                </span>
            </div>

            <div className="flex items-end justify-between">
                <div>
                    <p className="text-3xl font-black text-white">
                        {fmt(useDelayAlerts ? results.passedWithAlerts : results.passed)}
                    </p>
                    <p className="text-slate-400 text-xs">de {fmt(results.total)} sorteios*</p>
                </div>
                <div className="text-right">
                    <p className={`text-2xl font-bold ${
                        (useDelayAlerts ? results.pctWithAlerts : results.pct) >= 80 ? 'text-emerald-400'
                            : (useDelayAlerts ? results.pctWithAlerts : results.pct) >= 50 ? 'text-amber-400' : 'text-red-400'
                        }`}>
                        {(useDelayAlerts ? results.pctWithAlerts : results.pct).toFixed(1)}%
                    </p>
                    <p className="text-slate-400 text-xs">cobertura</p>
                </div>
            </div>

            {/* Ganho com alertas */}
            {useDelayAlerts && results.alertsRecovered > 0 && (
                <div className="mt-2 p-2 bg-amber-500/20 rounded text-xs">
                    <span className="text-amber-300">
                        Alertas de atraso: +{fmt(results.alertsRecovered)} sorteios recuperados
                        ({results.pct.toFixed(1)}% → {results.pctWithAlerts.toFixed(1)}%)
                    </span>
                </div>
            )}

            {/* Legenda explicativa */}
            {results.enabledCount > 0 && (
                <p className="mt-3 text-[9px] text-slate-500 italic">
                    * A partir do sorteio 10 (filtros como Fora D10 dependem de sorteios anteriores)
                </p>
            )}

            {results.steps.length > 0 && !useDelayAlerts && (
                <div className="mt-3 pt-3 border-t border-slate-700">
                    <p className="text-xs text-slate-400 mb-2">Refinamento por filtro:</p>
                    <div className="space-y-1">
                        {results.steps.map((step, idx) => (
                            <div key={idx} className="flex justify-between text-xs">
                                <span className="text-slate-300">+ {step.filter}</span>
                                <span className="text-slate-400">{fmt(step.passed)} ({step.pct.toFixed(1)}%)</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
