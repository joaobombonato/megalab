import React, { useState, useMemo } from 'react';
import { Draw } from '../../types';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Filter, AlertCircle, Target, Layers, LayoutGrid } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface DistributionTabProps {
  draws: Draw[];
  analysis: any;
}

export const DistributionTab: React.FC<DistributionTabProps> = ({ draws, analysis }) => {
  const [limit, setLimit] = useState<number>(0); 
  const [year, setYear] = useState<number>(0);
  const [month, setMonth] = useState<number>(0);
  const [day, setDay] = useState<number>(0);

  const filteredDraws = useMemo(() => {
    let filtered = [...draws];
    if (year !== 0) filtered = filtered.filter(d => new Date(d.data).getFullYear() === year);
    if (month !== 0) filtered = filtered.filter(d => new Date(d.data).getMonth() + 1 === month);
    if (day !== 0) filtered = filtered.filter(d => new Date(d.data).getDate() === day);
    if (limit !== 0) filtered = filtered.slice(-limit);
    return filtered;
  }, [draws, limit, year, month, day]);

  const heatmap = useMemo(() => {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;
    filteredDraws.forEach(d => d.dezenas.forEach(n => freq[n]++));
    const max = Math.max(...Object.values(freq)) || 1;
    const min = Math.min(...Object.values(freq));
    return { freq, max, min };
  }, [filteredDraws]);

  const zoneFailures = analysis?.zoneFailures;

  const rowColStats = useMemo(() => {
    const rows = [0, 0, 0, 0, 0, 0];
    const cols = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    filteredDraws.forEach(d => {
      d.dezenas.forEach(n => {
        rows[Math.floor((n - 1) / 10)]++;
        cols[(n - 1) % 10]++;
      });
    });
    return { rows, cols };
  }, [filteredDraws]);

  const quadrantStats = useMemo(() => {
    const q = { Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    filteredDraws.forEach(d => {
      d.dezenas.forEach(n => {
        if ([1,2,3,4,5,11,12,13,14,15,21,22,23,24,25].includes(n)) q.Q1++;
        else if ([6,7,8,9,10,16,17,18,19,20,26,27,28,29,30].includes(n)) q.Q2++;
        else if ([31,32,33,34,35,41,42,43,44,45,51,52,53,54,55].includes(n)) q.Q3++;
        else q.Q4++;
      });
    });
    return q;
  }, [filteredDraws]);

  const ioStats = analysis?.patternData?.insideOutside;

  const years = useMemo(() => [...new Set(draws.map(d => new Date(d.data).getFullYear()))].sort((a,b) => b-a), [draws]);

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
           <Filter size={14} /> Filtros
        </div>
        <select value={limit} onChange={e => setLimit(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500">
           <option value={0}>Todos Sorteios</option>
           <option value={10}>Últimos 10</option>
           <option value={25}>Últimos 25</option>
           <option value={50}>Últimos 50</option>
           <option value={100}>Últimos 100</option>
        </select>
        <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500">
           <option value={0}>Ano: Todos</option>
           {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={month} onChange={e => setMonth(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500">
           <option value={0}>Mês: Todos</option>
           {Array.from({length: 12}, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={day} onChange={e => setDay(Number(e.target.value))} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500">
           <option value={0}>Dia: Todos</option>
           {Array.from({length: 31}, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <div className="text-[10px] font-bold text-slate-400 ml-auto">
            {filteredDraws.length} sorteios filtrados
        </div>
      </div>

      {/* Volante Heatmap with Legend */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-black italic mb-6 text-slate-800 flex items-center gap-2 underline decoration-emerald-500 decoration-4 underline-offset-4">
            MAPA TÉRMICO DE LOCALIDADES
        </h3>
        <div className="grid grid-cols-10 gap-1.5">
          {Array.from({ length: 60 }, (_, i) => i + 1).map(n => {
            const count = heatmap.freq[n];
            const intensity = (count - heatmap.min) / (heatmap.max - heatmap.min || 1);
            let bgColor = 'bg-slate-100';
            let textColor = 'text-slate-400';

            if (intensity > 0.8) { bgColor = 'bg-red-600'; textColor = 'text-white shadow-lg shadow-red-200'; }
            else if (intensity > 0.6) { bgColor = 'bg-orange-500'; textColor = 'text-white'; }
            else if (intensity > 0.4) { bgColor = 'bg-yellow-400'; textColor = 'text-slate-800 font-black'; }
            else if (intensity > 0.2) { bgColor = 'bg-emerald-400'; textColor = 'text-white'; }
            else if (count > 0) { bgColor = 'bg-blue-300'; textColor = 'text-white'; }

            return (
              <div key={n} className={`${bgColor} ${textColor} h-10 rounded shadow-sm flex flex-col items-center justify-center transition hover:scale-110 cursor-help`}>
                <span className="text-xs font-black">{String(n).padStart(2, '0')}</span>
                <span className="text-[7px] font-bold opacity-80">{count}</span>
              </div>
            );
          })}
        </div>
        <div className="mt-6 flex justify-center gap-4 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-t pt-4">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-600"></span> Muito Quente (+80%)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-500"></span> Quente (60-80%)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-400"></span> Médio (40-60%)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400"></span> Frio (20-40%)</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-300"></span> Raro</span>
        </div>
      </div>

      {/* Inside/Outside Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
         <h3 className="text-lg font-black italic mb-6 text-slate-800 flex items-center gap-2 underline decoration-indigo-500 decoration-4 underline-offset-4">
            ANÁLISE DENTRO/FORA (ÚLTIMOS 10 SORTEIOS)
         </h3>
         <div className="grid md:grid-cols-4 gap-4 mb-6">
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col items-center">
                <span className="text-emerald-600 font-bold text-xs mb-1">Média DENTRO</span>
                <span className="text-2xl font-black text-slate-800">{analysis?.insideOutside?.avgInside || '0'}</span>
            </div>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex flex-col items-center">
                <span className="text-red-600 font-bold text-xs mb-1">Média FORA</span>
                <span className="text-2xl font-black text-slate-800">{analysis?.insideOutside?.avgOutside || '0'}</span>
            </div>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center">
                <span className="text-blue-600 font-bold text-xs mb-1">Pool DENTRO</span>
                <span className="text-2xl font-black text-slate-800">~40</span>
            </div>
             <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center">
                <span className="text-purple-600 font-bold text-xs mb-1">Pool FORA</span>
                <span className="text-2xl font-black text-slate-800">~20</span>
            </div>
         </div>
         {ioStats && (
            <div className="space-y-2">
                {Object.entries(ioStats.delays).slice(0, 5).map(([v, d]: any) => {
                    const avg = parseFloat(ioStats.avgIntervals[v]);
                    if (d > avg) return (
                        <div key={v} className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-3 text-amber-800 font-bold text-sm">
                            <AlertCircle size={18} /> {v} FORA está atrasado há {d} sorteios (média: {avg.toFixed(1)})
                        </div>
                    );
                    return null;
                })}
            </div>
         )}
      </div>

      {/* Zone Failure Analysis Section */}
      <div className="bg-slate-900 p-6 rounded-2xl shadow-xl text-white">
        <h3 className="text-xl font-black italic mb-6 flex items-center gap-2">
            <Target size={22} className="text-emerald-400" /> ANÁLISE DE FALHAS POR ZONAS (O CICLO DAS ZONAS)
        </h3>
        
        {zoneFailures && (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
                {Object.keys(zoneFailures.current).map((z, _i) => {
                    const failures = zoneFailures.current[z];
                    const avg = parseFloat(zoneFailures.avgHistorical[z]);
                    const isAbove = failures > avg;
                    return (
                        <div key={z} className={`bg-white/10 p-4 rounded-xl border ${isAbove ? 'border-yellow-400 shadow-lg shadow-yellow-400/20' : 'border-white/10'} flex flex-col items-center transition hover:bg-white/20`}>
                            <span className="text-[10px] font-black uppercase text-slate-400 mb-1">{z}</span>
                            <span className={`text-3xl font-black ${isAbove ? 'text-yellow-400' : 'text-white'}`}>{failures}</span>
                            <span className="text-[10px] font-bold text-slate-500">Média: {avg}</span>
                            {isAbove && <span className="text-[8px] bg-yellow-400 text-slate-900 px-1 rounded mt-1 font-black">⚠️ ACIMA</span>}
                        </div>
                    );
                })}
            </div>
        )}

        {/* Probabilidade Alert Dashboard Style */}
        <div className="bg-emerald-500/10 border border-emerald-500/30 p-5 rounded-2xl">
            <div className="flex items-center gap-4 mb-1">
                <span className="bg-emerald-500 p-1.5 rounded-lg"><Layers size={18} className="text-white" /></span>
                <h4 className="font-black text-emerald-400 italic uppercase">Probabilidade de Aparição</h4>
            </div>
            <div className="text-sm text-slate-300 font-medium">
               {zoneFailures && (
                   <>
                     <span className="text-white font-black text-lg">✅ Zonas acima da média de falhas:</span>{' '}
                     <span className="text-yellow-400 font-black text-lg">
                        {Object.keys(zoneFailures.current).filter(z => zoneFailures.current[z] > parseFloat(zoneFailures.avgHistorical[z])).join(', ') || 'Nenhuma zona disponível'}
                     </span>
                     <div className="mt-1 text-emerald-300 font-bold text-sm">🔥 Maior probabilidade de APARECER no próximo sorteio!</div>
                   </>
               )}
            </div>
        </div>
      </div>

      {/* Row, Col, Quadrant Grid for Games Logic */}
      <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
             <h3 className="font-black text-slate-800 mb-4 flex items-center gap-2 italic uppercase">
                <LayoutGrid size={18} /> Quadrantes
             </h3>
             <div className="grid grid-cols-2 gap-3">
                {Object.entries(quadrantStats).map(([q, count]) => (
                    <div key={q} className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex flex-col items-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase">{q}</span>
                        <span className="text-xl font-black text-slate-800">{count}</span>
                        <span className="text-[10px] font-bold text-slate-500">{(count/(filteredDraws.length*6)*100).toFixed(1)}%</span>
                    </div>
                ))}
             </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 col-span-1 md:col-span-2">
             <h3 className="font-black text-slate-800 mb-6 flex items-center gap-2 italic uppercase">
                Análise de Linhas e Colunas (Tendências)
             </h3>
             <div className="space-y-6">
                <div className="space-y-2">
                   <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Frequência por Linha (L1-L6)</div>
                   <div className="grid grid-cols-6 gap-2">
                      {rowColStats.rows.map((v, i) => (
                          <div key={i} className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col items-center">
                             <div className="text-[9px] font-black text-slate-400">L{i+1}</div>
                             <div className="text-sm font-black text-slate-800">{v}</div>
                             <div className="w-full bg-slate-200 h-1 rounded-full mt-1 overflow-hidden">
                                <div className="bg-emerald-500 h-full" style={{ width: `${(v / Math.max(...rowColStats.rows)) * 100}%` }}></div>
                             </div>
                          </div>
                      ))}
                   </div>
                </div>
                <div className="space-y-2">
                   <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Frequência por Coluna (C1-C10)</div>
                   <div className="grid grid-cols-10 gap-2">
                      {rowColStats.cols.map((v, i) => (
                          <div key={i} className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col items-center">
                             <div className="text-[9px] font-black text-slate-400">C{i+1}</div>
                             <div className="text-sm font-black text-slate-800">{v}</div>
                          </div>
                      ))}
                   </div>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
};
