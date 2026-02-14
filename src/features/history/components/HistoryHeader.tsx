import React from 'react';
import { Filter, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { FilterSimulator } from '../../../components/FilterSimulator';
import { Draw } from '../../../types';

interface HistoryHeaderProps {
    draws: Draw[];
    limit: number;
    setLimit: (limit: number) => void;
    filterExpanded: boolean;
    setFilterExpanded: (expanded: boolean) => void;
}

export const HistoryHeader: React.FC<HistoryHeaderProps> = ({ draws, limit, setLimit, filterExpanded, setFilterExpanded }) => {
    return (
        <div className="space-y-6">
            {/* Simulador de Filtros - Expansível */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <button
                    onClick={() => setFilterExpanded(!filterExpanded)}
                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-50 rounded-lg">
                            <Filter className="w-5 h-5 text-blue-600" />
                        </div>
                        <div className="text-left">
                            <h3 className="font-bold text-slate-800">Simulador de Filtros</h3>
                            <p className="text-xs text-slate-500">Teste combinações de filtros para calcular possibilidades</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {filterExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                    </div>
                </button>
                {filterExpanded && (
                    <div className="border-t border-slate-100 p-4">
                        <FilterSimulator draws={draws} />
                    </div>
                )}
            </div>

            {/* Search & Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col gap-4">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase">
                        <Filter size={14} /> Historico & Verificacao Retroativa
                    </div>
                    <div className="flex items-center gap-4">
                        {limit > 100 || limit === 0 ? (
                            <span className="text-[10px] text-amber-500 font-bold bg-amber-50 px-2 py-1 rounded">Verificacao Retroativa Pausada (+100 itens)</span>
                        ) : null}
                        <select
                            value={limit}
                            onChange={(e) => setLimit(Number(e.target.value))}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                            <option value={10}>Ultimos 10</option>
                            <option value={25}>Ultimos 25</option>
                            <option value={50}>Ultimos 50</option>
                            <option value={100}>Ultimos 100</option>
                            <option value={0}>Todos os Concursos (Sem Alertas)</option>
                        </select>
                    </div>
                </div>
                {/* Legenda Completa */}
                <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-100 pt-3">
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Dentro (D10)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Fora (D10)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-600"></span> Repetida</span>
                    <span className="flex items-center gap-1.5 ml-4 text-amber-600"><span className="w-2 h-2 border border-amber-500 rounded-sm"></span> Alerta Raro</span>
                    <span className="flex items-center gap-1.5 text-pink-600"><span className="w-2 h-2 border border-pink-400 rounded-sm"></span> Alerta Raríssimo</span>
                    <span className="flex items-center gap-1.5 text-emerald-700"><AlertTriangle size={12} className="text-emerald-500 animate-pulse" /> Alerta Confirmado</span>
                </div>
            </div>
        </div>
    );
};
