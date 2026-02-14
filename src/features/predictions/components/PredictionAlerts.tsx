import React from 'react';
import { AlertCircle, TrendingUp, Zap, ShieldCheck } from 'lucide-react';

interface PredictionAlertsProps {
  highAlerts: any[];
  mediumAlerts: any[];
  lowAlerts: any[];
}

export const PredictionAlerts: React.FC<PredictionAlertsProps> = ({ highAlerts, mediumAlerts, lowAlerts }) => {
  return (
    <div className="lg:col-span-1 space-y-6">
      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-2">
        <AlertCircle size={14} className="text-orange-500" /> Alertas de Padrões
      </h3>

      <div className="space-y-3">
        {highAlerts.length > 0 ? (
          highAlerts.map((a: any, i: number) => (
            <div key={i} className="bg-red-50/80 border border-red-100 p-4 rounded-2xl flex items-center gap-4 group transition-all hover:scale-[1.02]">
              <div className="bg-red-500 text-white p-2 rounded-xl shadow-lg shadow-red-500/20"><Zap size={18} fill="currentColor" /></div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <div className="text-[9px] font-black text-red-600 uppercase tracking-tighter">{a.category}</div>
                  <span className="bg-red-200 text-red-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">{a.badge}</span>
                </div>
                <div className="text-xs font-black text-slate-800 leading-tight">{a.message}</div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-4 bg-slate-100/50 rounded-2xl border border-dashed border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase">
            Nenhum alerta de alta prioridade
          </div>
        )}

        {mediumAlerts.map((a: any, i: number) => (
          <div key={i} className="bg-amber-50/80 border border-amber-100 p-4 rounded-2xl flex items-center gap-4 transition-all hover:scale-[1.02]">
            <div className="bg-amber-500 text-white p-2 rounded-xl shadow-lg shadow-amber-500/20"><AlertCircle size={18} /></div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <div className="text-[9px] font-black text-amber-600 uppercase tracking-tighter">{a.category}</div>
                <span className="bg-amber-200 text-amber-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">{a.badge}</span>
              </div>
              <div className="text-xs font-black text-slate-800 leading-tight">{a.message}</div>
            </div>
          </div>
        ))}

        {lowAlerts.map((a: any, i: number) => (
          <div key={i} className="bg-blue-50/80 border border-blue-100 p-4 rounded-2xl flex items-center gap-4 transition-all hover:scale-[1.02] opacity-80 hover:opacity-100">
            <div className="bg-blue-400 text-white p-2 rounded-xl shadow-lg shadow-blue-400/20"><TrendingUp size={18} /></div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <div className="text-[9px] font-black text-blue-600 uppercase tracking-tighter">{a.category}</div>
                <span className="bg-blue-200 text-blue-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">OBSERVAR</span>
              </div>
              <div className="text-xs font-black text-slate-700 leading-tight">{a.message}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Guia de Interpretação */}
      <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl relative overflow-hidden text-slate-600">
        <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldCheck size={60} className="text-slate-400" /></div>
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-200 pb-3 mb-5">Guia de Interpretação</h4>
        <div className="grid grid-cols-1 gap-6 relative z-10">
          <div className="space-y-4">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 font-mono border-l-2 border-slate-300 pl-2">Natureza</p>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="bg-slate-200 text-slate-700 text-[8px] font-black px-2 py-1 rounded mt-0.5">STATUS</span>
                <div className="text-[10px] leading-snug"><span className="text-slate-800 font-bold">Equilíbrio:</span> Resultado do último sorteio fora do padrão estatístico.</div>
              </div>
              <div className="flex items-start gap-3">
                <span className="bg-slate-200 text-slate-700 text-[8px] font-black px-2 py-1 rounded mt-0.5">ATRASO</span>
                <div className="text-[10px] leading-snug"><span className="text-slate-800 font-bold">Pressão:</span> Tempo de espera histórico do padrão (Atraso {">"} Média).</div>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 font-mono border-l-2 border-slate-300 pl-2">Intensidade</p>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="bg-red-500 text-white p-1.5 rounded-md shadow-sm"><Zap size={12} fill="currentColor" /></div>
                <div className="text-[10px] leading-snug"><span className="text-red-600 font-bold uppercase">ALTA:</span> Pressão Crítica (≥ 2.5x a média esperada).</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-amber-500 text-white p-1.5 rounded-md shadow-sm"><AlertCircle size={12} /></div>
                <div className="text-[10px] leading-snug"><span className="text-amber-600 font-bold uppercase">MÉDIA:</span> Atenção Elevada (≥ 1.8x a média esperada).</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
