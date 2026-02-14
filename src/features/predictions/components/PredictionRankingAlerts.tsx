import React from 'react';
import { Map, Layers, Target } from 'lucide-react';

interface PredictionRankingAlertsProps {
  rankingAlerts: any[];
  rankingFilter: string;
  setRankingFilter: (filter: string) => void;
}

export const PredictionRankingAlerts: React.FC<PredictionRankingAlertsProps> = ({
  rankingAlerts,
  rankingFilter,
  setRankingFilter
}) => {
  if (rankingAlerts.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Map size={14} className="text-indigo-500" /> Alertas de Rankings (Zonas + Quadrantes)
            </h3>
            <p className="text-[9px] text-slate-400 mt-1 font-bold">Padrões de distribuição atrasados (Zonas: Ouro | Quadrantes: Ouro+Prata)</p>
          </div>
          <div className="text-indigo-600 font-black text-[10px] bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100 uppercase tracking-widest">
            {rankingAlerts.length} ATIVOS
          </div>
        </div>
        
        {/* Filtros */}
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
          <button 
            onClick={() => setRankingFilter("all")} 
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "all" ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20" : "text-slate-500 hover:bg-slate-100"}`}
          >
            Todos ({rankingAlerts.length})
          </button>
          <button 
            onClick={() => setRankingFilter("Zonas")} 
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "Zonas" ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20" : "text-slate-500 hover:bg-slate-100"}`}
          >
            Zonas ({rankingAlerts.filter(a => a.type === 'Zonas').length})
          </button>
          <button 
            onClick={() => setRankingFilter("Quadrantes")} 
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "Quadrantes" ? "bg-amber-500 text-white shadow-md shadow-amber-500/20" : "text-slate-500 hover:bg-slate-100"}`}
          >
            Quadrantes ({rankingAlerts.filter(a => a.type === 'Quadrantes').length})
          </button>
        </div>
      </div>
      
      <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
        <div className="col-span-1">#</div>
        <div className="col-span-2">Tipo</div>
        <div className="col-span-3">Padrão</div>
        <div className="col-span-1">Tier</div>
        <div className="col-span-2 text-center">Pressão</div>
        <div className="col-span-3 text-center">Atraso / Média</div>
      </div>

      <div className="max-h-[250px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
        {rankingAlerts
          .filter(item => rankingFilter === "all" || item.type === rankingFilter)
          .map((item, i) => (
          <div key={`${item.type}-${item.pattern}`} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors">
            <div className="col-span-1 text-[10px] text-slate-300 font-black italic">{i + 1}</div>
            <div className="col-span-2">
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${item.type === 'Zonas' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-amber-100 text-amber-700 border-amber-200'} shadow-sm`}>
                {item.type === 'Zonas' ? <Layers size={10} /> : <Target size={10} />} {item.type}
              </span>
            </div>
            <div className="col-span-3">
              <div className="text-[11px] font-black text-slate-800 tracking-tight">{item.pattern}</div>
              <div className="text-[8px] text-slate-400 font-black uppercase">{item.count} ocorrências</div>
            </div>
            <div className="col-span-1">
              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${item.tier === 'Ouro' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-slate-200 text-slate-700 border-slate-300'}`}>
                {item.tier}
              </span>
            </div>
            <div className="col-span-2 text-center">
              <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${item.pressure >= 2.5 ? "bg-red-500 text-white" : item.pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                {item.pressure.toFixed(1)}x
              </span>
            </div>
            <div className="col-span-3 text-center">
              <span className="text-sm font-black text-orange-600">{item.currentDelay}</span>
              <span className="text-[9px] text-slate-400 font-black ml-1">/ {item.everyX}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
