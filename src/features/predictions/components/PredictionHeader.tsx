import React from 'react';
import { Zap, ShieldCheck } from 'lucide-react';

interface PredictionHeaderProps {
  lastDrawNumber: number;
  totalAlertsCount: number;
}

export const PredictionHeader: React.FC<PredictionHeaderProps> = ({ lastDrawNumber, totalAlertsCount }) => {
  return (
    <div className="relative bg-slate-900 p-8 rounded-3xl shadow-2xl overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/20 blur-[120px] -mr-48 -mt-48 rounded-full"></div>
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-3xl font-black italic tracking-tighter text-white flex items-center gap-3">
            <Zap className="text-emerald-400" size={32} /> PAINEL DE PREVISÕES PRO
          </h2>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">
            Inteligência Analítica em Tempo Real • Concurso #{lastDrawNumber + 1}
          </p>
        </div>
        <div className="flex gap-4">
          <div className="bg-emerald-500/10 border border-emerald-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Motor Ativo</span>
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
            <ShieldCheck size={16} className="text-amber-400" />
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">{totalAlertsCount} Alertas</span>
          </div>
        </div>
      </div>
    </div>
  );
};
