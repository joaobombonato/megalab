import React from 'react';
import { Hash } from 'lucide-react';

interface PredictionTemplateAlertsProps {
  templateRankingAlerts: any[];
  templateTypeFilter: string;
  setTemplateTypeFilter: (type: string) => void;
  filteredTemplateAlerts: any[];
}

export const PredictionTemplateAlerts: React.FC<PredictionTemplateAlertsProps> = ({
  templateRankingAlerts,
  templateTypeFilter,
  setTemplateTypeFilter,
  filteredTemplateAlerts
}) => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-50 px-6 py-5 border-b border-slate-100 flex flex-col gap-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Hash size={14} className="text-purple-500" /> Alertas Modelos de Composição (Templates)
              </h3>
              <p className="text-[9px] text-slate-400 mt-1 font-bold">Distribuição de dezenas por atrasos relativos</p>
            </div>
            <div className="text-amber-600 font-black text-[10px] bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 uppercase tracking-widest">
              {templateRankingAlerts.length} ATIVOS
            </div>
          </div>
          
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
            {["all", "Ouro", "Prata", "Bronze", "Raro"].map((type) => {
              const count = type === "all" ? templateRankingAlerts.length : templateRankingAlerts.filter((t: any) => t.classification === type).length;
              if (count === 0 && type !== "all") return null;
              return (
                <button key={type} onClick={() => setTemplateTypeFilter(type)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${templateTypeFilter === type ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>
                  {type === "all" ? "Todos" : type} ({count})
                </button>
              );
            })}
          </div>
      </div>
      
      <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
        <div className="col-span-1">#</div>
        <div className="col-span-2">Classificação</div>
        <div className="col-span-4">Template (D1-D2-D3-D4-D5-D6)</div>
        <div className="col-span-2 text-center">Pressão</div>
        <div className="col-span-3 text-center">Atraso vs Média</div>
      </div>

      <div className="max-h-[350px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
        {filteredTemplateAlerts.slice(0, 15).map((t: any, i: number) => {
          const pressure = t.currentDelay / t.everyX;
          return (
            <div key={i} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors">
              <div className="col-span-1 text-[10px] text-slate-300 font-black">{i + 1}</div>
              <div className="col-span-2">
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border border-slate-100 ${t.classification === 'Ouro' ? 'bg-yellow-100 text-yellow-700' : t.classification === 'Prata' ? 'bg-slate-200 text-slate-700' : 'bg-orange-100 text-orange-700'}`}>
                  {t.classification}
                </span>
              </div>
              <div className="col-span-4">
                <div className="text-[11px] font-black text-slate-800 tracking-tighter">{t.name}</div>
                <div className="text-[8px] text-slate-400 font-black uppercase">{t.count} ocorrências</div>
              </div>
              <div className="col-span-2 text-center">
                <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${pressure >= 2.5 ? "bg-red-500 text-white" : pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                  {pressure.toFixed(1)}x
                </span>
              </div>
              <div className="col-span-3 text-center">
                <div className="text-sm font-black text-orange-600">{t.currentDelay} <span className="text-[8px] text-slate-300 font-sans uppercase">atual</span></div>
                <div className="text-[9px] text-slate-400 font-black">Média: {t.everyX}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
