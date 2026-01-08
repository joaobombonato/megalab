import React, { useMemo } from 'react';
import { Draw, StatSummary } from '../../types';
import { StatsEngine } from '../../core/stats';
import { Trophy, TrendingUp, AlertTriangle, Calendar } from 'lucide-react';
import { GlobalFunnelStats } from '../GlobalFunnelStats';

interface OverviewTabProps {
  draws: Draw[];
  stats: StatSummary | null;
  analysis: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ draws, stats, analysis }) => {
  const lastDraw = draws[draws.length - 1];
  
  const overviewStats = useMemo(() => {
    if (draws.length === 0) return null;

    const freq = StatsEngine.calculateFrequencies(draws);
    const sortedFreq = Object.entries(freq).sort((a,b) => b[1] - a[1]);
    
    const delays: Record<number, number> = {};
    const lastAppearance: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) lastAppearance[i] = 0;
    draws.forEach((r, idx) => r.dezenas.forEach(n => lastAppearance[n] = idx + 1));
    for (let i = 1; i <= 60; i++) delays[i] = draws.length - lastAppearance[i];
    const sortedDelays = Object.entries(delays).sort((a,b) => b[1] - a[1]);

    return {
        mostDrawn: sortedFreq[0],
        leastDrawn: sortedFreq[59],
        mostDelayed: sortedDelays[0]
    };
  }, [draws]);

  if (!overviewStats || !lastDraw) return null;

  const lastSoma = lastDraw.dezenas.reduce((a,b) => a+b, 0);
  const lastPares = lastDraw.dezenas.filter(n => n % 2 === 0).length;

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Top Banner - Último Com Sucesso */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-widest">
                <Calendar size={14} /> {lastDraw.data}
             </div>
             <h2 className="text-3xl font-black text-slate-800">Concurso <span className="text-emerald-600">#{lastDraw.concurso}</span></h2>
             <div className="flex flex-wrap gap-2 text-sm text-slate-500 font-medium pt-1">
                <span className="bg-slate-100 px-2 py-0.5 rounded">Soma: <strong>{lastSoma}</strong></span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">Pares: <strong>{lastPares}</strong></span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">Ímpares: <strong>{6 - lastPares}</strong></span>
             </div>
          </div>
          
          <div className="flex gap-3">
             {lastDraw.dezenas.map(n => (
               <div key={n} className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center text-xl font-black shadow-lg shadow-emerald-200 ring-4 ring-emerald-50">
                 {String(n).padStart(2, '0')}
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-emerald-200 transition">
              <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><Trophy size={10} /> Mais Sorteado</div>
              <div className="text-2xl font-black text-slate-800">{overviewStats.mostDrawn[0]}</div>
              <div className="text-xs text-emerald-600 font-bold">{overviewStats.mostDrawn[1]} vezes</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-red-200 transition">
              <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1">❄️ Menos Sorteado</div>
              <div className="text-2xl font-black text-slate-800">{overviewStats.leastDrawn[0]}</div>
              <div className="text-xs text-red-500 font-bold">{overviewStats.leastDrawn[1]} vezes</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-orange-200 transition">
              <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><AlertTriangle size={10} /> Mais Atrasado</div>
              <div className="text-2xl font-black text-slate-800">{overviewStats.mostDelayed[0]}</div>
              <div className="text-xs text-orange-500 font-bold">{overviewStats.mostDelayed[1]} sorteios</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 hover:border-blue-200 transition">
              <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2 flex items-center gap-1"><TrendingUp size={10} /> Total de Jogos</div>
              <div className="text-2xl font-black text-slate-800">{draws.length.toLocaleString()}</div>
              <div className="text-xs text-blue-500 font-bold">Base de dados</div>
          </div>
      </div>

      {/* Probability Funnel - Replaces Old Charts */}
      <div>
         <GlobalFunnelStats />
      </div>

    </div>
  );
};
