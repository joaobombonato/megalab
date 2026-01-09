import React from 'react';
import { StatsEngine } from '../core/stats';
import { Filter, ArrowDown, Target } from 'lucide-react';

export const GlobalFunnelStats: React.FC = () => {
  const stats = StatsEngine.calculateFunnelStats();

  // Helper to format large numbers
  const fmt = (n: number) => n.toLocaleString('pt-BR');

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
        <div className="p-3 bg-blue-50 rounded-lg">
          <Filter className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Funil de Probabilidade Global</h2>
          <p className="text-slate-500 text-sm">Redução matemática do universo de combinações via filtros em cascata.</p>
        </div>
      </div>

      {/* Topo: Universo Total */}
      <div className="mb-6 p-6 bg-slate-50 rounded-xl border border-slate-200 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 text-slate-900">
            <Target size={120} />
        </div>
        <div className="relative z-10 text-center">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2">Universo Total (Teórico)</p>
            <p className="text-4xl font-black text-slate-800 tracking-tight">{fmt(stats.total)}</p>
            <p className="text-slate-500 text-sm mt-2 font-medium">Todas as combinações possíveis de 60 números</p>
        </div>
      </div>

      <div className="flex justify-center -my-9 relative z-10">
           <div className="bg-white rounded-full p-2 border-4 border-slate-100 shadow-sm">
               <ArrowDown className="text-slate-400 w-5 h-5" />
           </div>
      </div>

      {/* Meio: Filtros de Redução */}
      <div className="space-y-3 mt-6 mb-6">
        <div className="flex justify-between items-center mb-4 px-2">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Filtros Aplicados</h3>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Ordem Lógica</span>
        </div>
        
        {stats.steps.map((step, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:border-blue-200 hover:shadow-md transition-all group">
                <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs border border-emerald-100 shadow-sm">
                        {idx + 1}
                    </div>
                    <div>
                        <p className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">{step.label}</p>
                        <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div className="h-full bg-emerald-500" style={{ width: `${step.coverage * 100}%` }}></div>
                            </div>
                            <p className="text-[10px] text-slate-400 font-medium">{(step.coverage * 100).toFixed(1)}% cobertura</p>
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-sm font-black text-slate-700 font-mono tracking-tight">~{fmt(step.remaining)}</p>
                    <p className="text-[10px] text-slate-400">restantes</p>
                </div>
            </div>
        ))}
      </div>

      <div className="flex justify-center -my-9 relative z-10">
           <div className="bg-white rounded-full p-2 border-4 border-slate-100 shadow-sm">
               <ArrowDown className="text-slate-400 w-5 h-5" />
           </div>
      </div>

      {/* Fundo: Universo Focado */}
      <div className="mt-6 p-8 bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl shadow-xl relative overflow-hidden text-white">
         <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500"></div>
         
         <div className="flex flex-col md:flex-row justify-between items-end gap-6 relative z-10">
             <div>
                <p className="text-emerald-400 text-xs font-bold uppercase tracking-widest mb-2">Universo Focado (Real)</p>
                <div className="flex items-baseline gap-2">
                    <p className="text-5xl font-black text-white tracking-tighter mb-1">{fmt(stats.finalPool)}</p>
                </div>
                <p className="text-slate-400 text-sm font-medium max-w-xs leading-relaxed">
                    Representa apenas <strong className="text-white">{(stats.finalPool / stats.total * 100).toFixed(4)}%</strong> do total original, onde se encontra a "lógica observável".
                </p>
             </div>
             
             <div className="bg-white/10 p-5 rounded-xl border border-white/5 backdrop-blur-sm min-w-[220px]">
                 <p className="text-slate-300 text-xs font-bold uppercase mb-3">Probabilidade neste cenário</p>
                 <div className="space-y-2">
                     <div className="flex justify-between text-sm items-center">
                         <span className="font-bold text-white">Sena (6)</span>
                         <span className="text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded">1 : {fmt(Math.round(1/stats.probabilities.sena))}</span>
                     </div>
                     <div className="flex justify-between text-sm items-center">
                         <span className="font-bold text-white">Quina (5)</span>
                         <span className="text-blue-400 font-mono font-bold bg-blue-500/10 px-2 py-0.5 rounded">1 : {fmt(Math.round(1/stats.probabilities.quina))}</span>
                     </div>
                     <div className="flex justify-between text-sm items-center">
                         <span className="font-bold text-white">Quadra (4)</span>
                         <span className="text-amber-400 font-mono font-bold bg-amber-500/10 px-2 py-0.5 rounded">1 : {fmt(Math.round(1/stats.probabilities.quadra))}</span>
                     </div>
                 </div>
             </div>
         </div>
      </div>
    </div>
  );
};
