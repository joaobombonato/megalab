import React from 'react';
import { Zap } from 'lucide-react';
import { MultiNumberStats } from '../../core/clusters';

interface ClusterViabilityAnalysisProps {
    pairs: MultiNumberStats[];
    trios: MultiNumberStats[];
}

export const ClusterViabilityAnalysis: React.FC<ClusterViabilityAnalysisProps> = ({ pairs, trios }) => {
    // Filtrar apenas oportunidades viáveis (Alta saturação + Alta confiança)
    const viablePairs = pairs
        .filter(p => p.saturation >= 80 && p.confidence >= 60)
        .sort((a, b) => b.saturation - a.saturation)
        .slice(0, 6);

    const viableTrios = trios
        .filter(t => t.saturation >= 80 && t.confidence >= 50)
        .sort((a, b) => b.saturation - a.saturation)
        .slice(0, 6);

    if (viablePairs.length === 0 && viableTrios.length === 0) return null;

    const renderCard = (item: MultiNumberStats, type: 'Dupla' | 'Trio') => {
        const isCritical = item.saturation >= 150;
        return (
            <div key={item.key} className={`relative overflow-hidden border rounded-xl p-3 transition hover:shadow-md ${isCritical ? 'bg-red-50 border-red-100' : 'bg-white border-slate-100'}`}>
                <div className="flex justify-between items-start mb-2">
                    <div>
                        <span className="text-[9px] font-black uppercase text-slate-400 block">{type}</span>
                        <span className="text-sm font-black text-slate-800">{item.key.replace(/-/g, ' - ')}</span>
                    </div>
                    <div className={`text-[10px] font-black px-1.5 py-0.5 rounded ${isCritical ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {Math.round(item.saturation)}%
                    </div>
                </div>
                
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mb-2">
                    <div 
                        className={`h-full ${isCritical ? 'bg-red-500' : 'bg-emerald-500'}`} 
                        style={{ width: `${Math.min(item.saturation, 100)}%` }}
                    ></div>
                </div>

                <div className="flex justify-between text-[9px] text-slate-500 font-bold uppercase">
                    <span>Atraso: <span className="text-slate-700">{item.currentDelay}</span></span>
                    <span>Conf: <span className="text-blue-600">{item.confidence}%</span></span>
                </div>
            </div>
        );
    };

    return (
        <div className="bg-slate-900 rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden mb-8">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 blur-[120px] rounded-full -mr-20 -mt-20"></div>
            
            <div className="relative z-10">
                <h3 className="text-lg font-black text-white uppercase italic flex items-center gap-2 mb-4">
                    <Zap className="text-yellow-400 fill-current" size={20} /> Análise de Viabilidade (Radar)
                </h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span> Duplas Saturadas
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {viablePairs.length > 0 ? viablePairs.map(p => renderCard(p, 'Dupla')) : (
                                <div className="col-span-full text-slate-500 text-xs italic py-4">Nenhuma dupla em zona de oportunidade.</div>
                            )}
                        </div>
                    </div>
                    
                    <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span> Trincas Saturadas
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {viableTrios.length > 0 ? viableTrios.map(t => renderCard(t, 'Trio')) : (
                                <div className="col-span-full text-slate-500 text-xs italic py-4">Nenhuma trinca em zona de oportunidade.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
