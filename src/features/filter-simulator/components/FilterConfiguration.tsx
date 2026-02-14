import React from 'react';
import { Filter, RotateCcw, Check, Bell } from 'lucide-react';
import { FilterConfig, FilterState } from '../hooks/useFilterSimulator';

interface FilterConfigurationProps {
    configs: FilterConfig[];
    filters: Record<string, FilterState>;
    toggleFilter: (id: string) => void;
    updateRange: (id: string, field: 'min' | 'max', value: number) => void;
    resetFilters: () => void;
    useDelayAlerts: boolean;
    setUseDelayAlerts: (v: boolean) => void;
    enabledCount: number;
}

export const FilterConfiguration: React.FC<FilterConfigurationProps> = ({
    configs,
    filters,
    toggleFilter,
    updateRange,
    resetFilters,
    useDelayAlerts,
    setUseDelayAlerts,
    enabledCount
}) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <Filter className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-800">Simulador de Filtros</h3>
                </div>
                <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
                    <RotateCcw className="w-3 h-3" /> Resetar
                </button>
            </div>

            <p className="text-xs text-slate-500 mb-4">
                Ative os filtros e ajuste os ranges para ver quantos sorteios históricos são cobertos.
            </p>

            {/* Lista de Filtros */}
            <div className="space-y-2 mb-4">
                {configs.map(config => {
                    const state = filters[config.id];
                    return (
                        <div key={config.id} className={`p-2 rounded-lg border ${state.enabled ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
                            <div className="flex items-center justify-between">
                                <button onClick={() => toggleFilter(config.id)} className="flex items-center gap-2">
                                    <div className={`w-5 h-5 rounded flex items-center justify-center ${state.enabled ? 'bg-blue-600 text-white' : 'bg-slate-300'}`}>
                                        {state.enabled && <Check className="w-3 h-3" />}
                                    </div>
                                    <span className={`text-sm font-medium ${state.enabled ? 'text-blue-700' : 'text-slate-600'}`}>
                                        {config.name}
                                        {config.needsContext && <span className="text-amber-500 ml-1 text-xs">*</span>}
                                    </span>
                                </button>
                                {state.enabled && (
                                    <div className="flex items-center gap-2">
                                        <input type="number" value={state.min} onChange={(e) => updateRange(config.id, 'min', Number(e.target.value))}
                                            className="w-16 text-xs text-center border border-blue-200 rounded px-1 py-0.5" min={config.min} max={state.max} />
                                        <span className="text-xs text-slate-400">a</span>
                                        <input type="number" value={state.max} onChange={(e) => updateRange(config.id, 'max', Number(e.target.value))}
                                            className="w-16 text-xs text-center border border-blue-200 rounded px-1 py-0.5" min={state.min} max={config.maxPossible} />
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <p className="text-[10px] text-amber-600 mb-3">* Filtros que dependem de sorteios anteriores</p>

            {/* Toggle Alertas de Atraso */}
            {enabledCount > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Bell className="w-4 h-4 text-amber-600" />
                            <span className="text-sm font-bold text-amber-800">Alertas de Atraso</span>
                        </div>
                        <button
                            onClick={() => setUseDelayAlerts(!useDelayAlerts)}
                            className={`px-3 py-1 rounded text-sm font-bold ${useDelayAlerts ? 'bg-amber-600 text-white' : 'bg-white border border-amber-300 text-amber-700'
                                }`}
                        >
                            {useDelayAlerts ? 'ATIVO' : 'INATIVO'}
                        </button>
                    </div>
                    <p className="text-xs text-amber-700 mt-2">
                        Quando ativo, considera que raros atrasados ({'>'} média) ganham prioridade e são incluídos nos jogos.
                    </p>
                </div>
            )}
        </div>
    );
};
