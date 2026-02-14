import React from 'react';
import { Hash, Layers, Zap, Target, Star, Repeat, Clock, ShieldCheck } from 'lucide-react';

interface PredictionClusterAlertsProps {
  allClusterAlerts: any[];
  typeFilter: string;
  setTypeFilter: (type: string) => void;
  availableTypes: string[];
  filteredAlerts: any[];
  colors: Record<string, string>;
}

export const PredictionClusterAlerts: React.FC<PredictionClusterAlertsProps> = ({
  allClusterAlerts,
  typeFilter,
  setTypeFilter,
  availableTypes,
  filteredAlerts,
  colors
}) => {

  const getIcon = (type: string) => {
    switch (type) {
      case "Repetições": return <Repeat size={12} />;
      case "Duplas": return <Layers size={12} />;
      case "Trincas": return <Zap size={12} />;
      case "Quadras": return <Target size={12} />;
      case "Quinas": return <Star size={12} />;
      default: return <Clock size={12} />;
    }
  };

  const getColor = (color: string) => {
     // Fallback defaults if color not found in props (though it should be)
    const colorMap: Record<string, string> = {
      emerald: "bg-emerald-100 text-emerald-700 border-emerald-200",
      blue: "bg-blue-100 text-blue-700 border-blue-200",
      purple: "bg-purple-100 text-purple-700 border-purple-200",
      indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
      rose: "bg-rose-100 text-rose-700 border-rose-200",
      orange: "bg-orange-100 text-orange-700 border-orange-200",
      amber: "bg-amber-100 text-amber-700 border-amber-200",
      ...colors // Allow prop override
    };
    return colorMap[color] || "bg-slate-100 text-slate-700";
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Hash size={14} className="text-purple-500" /> Alertas de Agrupamentos
            </h3>
            <p className="text-[9px] text-slate-400 mt-1 font-bold">Padrões estatísticos com atraso superior à expectativa matemática</p>
          </div>
          <div className="text-amber-600 font-black text-[10px] bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 uppercase tracking-widest">{allClusterAlerts.length} ATIVOS</div>
        </div>
        
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
          <button onClick={() => setTypeFilter("all")} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${typeFilter === "all" ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>Todos</button>
          {availableTypes.map((type) => (
            <button key={type} onClick={() => setTypeFilter(type)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${typeFilter === type ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>
              {type} ({allClusterAlerts.filter(a => a.type === type).length})
            </button>
          ))}
        </div>
      </div>
      
      <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
        <div className="col-span-1">#</div>
        <div className="col-span-3">Tipo</div>
        <div className="col-span-3">Padrão</div>
        <div className="col-span-2 text-center">Pressão</div>
        <div className="col-span-1 text-center">Atraso</div>
        <div className="col-span-2 text-center">Médias</div>
      </div>

      <div className="max-h-[350px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
        {filteredAlerts.map((item, i) => (
          <div key={`${item.type}-${item.key}`} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors group">
            <div className="col-span-1 text-[10px] text-slate-300 font-black italic">{i + 1}</div>
            <div className="col-span-3">
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${getColor(item.color)} shadow-sm`}>
                {getIcon(item.type)} {item.type}
              </span>
            </div>
            <div className="col-span-3">
              <div className="text-sm font-black text-slate-800 tracking-tight">{item.key}</div>
              <div className="text-[8px] text-slate-400 font-black uppercase">{item.count} ocorrências</div>
            </div>
            <div className="col-span-2 text-center">
              <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${item.pressure >= 2.5 ? "bg-red-500 text-white" : item.pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                {item.pressure.toFixed(1)}x
              </span>
            </div>
            <div className="col-span-1 text-center font-black text-orange-600 text-sm">{item.currentDelay}</div>
            <div className="col-span-2 text-center">
              <div className="text-[9px] text-slate-500 font-black">M.Exp: {item.avgExpected.toFixed(0)}</div>
              <div className="text-[9px] text-blue-500 font-black">M.Real: {item.avgRealSpacing.toFixed(0)}</div>
            </div>
          </div>
        ))}
        {allClusterAlerts.length === 0 && (
          <div className="p-12 text-center text-slate-400">
            <ShieldCheck size={32} className="mx-auto mb-3 opacity-10" />
            <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">Nenhum evento crítico de agrupamento<br/>detectado para este concurso</p>
          </div>
        )}
      </div>
    </div>
  );
};
