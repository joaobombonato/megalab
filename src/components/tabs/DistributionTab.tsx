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
  // Date parsing helper
  const parseDate = (dateStr: string) => {
      if (!dateStr) return new Date();
      const parts = dateStr.split('/');
      return parts.length === 3 
          ? new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
          : new Date(dateStr);
  };

  const [limit, setLimit] = useState<number>(0); 
  const [year, setYear] = useState<number>(0);
  const [month, setMonth] = useState<number>(0);
  const [day, setDay] = useState<number>(0);

  const filteredDraws = useMemo(() => {
    let filtered = [...draws];
    if (year !== 0) filtered = filtered.filter(d => parseDate(d.data).getFullYear() === year);
    if (month !== 0) filtered = filtered.filter(d => parseDate(d.data).getMonth() + 1 === month);
    if (day !== 0) filtered = filtered.filter(d => parseDate(d.data).getDate() === day);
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

  const years = useMemo(() => [...new Set(draws.map(d => parseDate(d.data).getFullYear()))].sort((a,b) => b-a), [draws]);

  // Calculate Zone Frequencies (Distribution)
  const zoneStats = useMemo(() => {
      const counts: Record<string, number> = {};
      const zones = ['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'];
      zones.forEach(z => counts[z] = 0);
      
      filteredDraws.forEach(d => {
          d.dezenas.forEach(n => {
             if (n <= 9) counts['01-09']++;
             else if (n <= 19) counts['10-19']++;
             else if (n <= 29) counts['20-29']++;
             else if (n <= 39) counts['30-39']++;
             else if (n <= 49) counts['40-49']++;
             else if (n <= 59) counts['50-59']++;
             else if (n === 60) counts['60']++;
          });
      });
      return counts;
  }, [filteredDraws]);

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Volante Heatmap with Integrated Filters */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
             <h3 className="text-lg font-black italic text-slate-800 flex items-center gap-2 underline decoration-emerald-500 decoration-4 underline-offset-4">
                MAPA TÉRMICO DE LOCALIDADES
            </h3>
            
            {/* Filters Moved Here */}
            <div className="flex flex-wrap gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
                    <Filter size={14} /> Filtros
                </div>
                <select value={limit} onChange={e => setLimit(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value={0}>Todos Sorteios</option>
                    <option value={10}>Últimos 10</option>
                    <option value={25}>Últimos 25</option>
                    <option value={50}>Últimos 50</option>
                    <option value={100}>Últimos 100</option>
                </select>
                <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value={0}>Ano: Todos</option>
                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select value={month} onChange={e => setMonth(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value={0}>Mês: Todos</option>
                    {Array.from({length: 12}, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select value={day} onChange={e => setDay(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                    <option value={0}>Dia: Todos</option>
                    {Array.from({length: 31}, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                </select>
            </div>
        </div>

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

      {/* Inside/Outside Section - Legacy Style Import */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
         <h3 className="text-lg font-black italic mb-6 text-slate-800 flex items-center gap-2 underline decoration-indigo-500 decoration-4 underline-offset-4">
            ANÁLISE DENTRO/FORA (ÚLTIMOS 10 SORTEIOS)
         </h3>
         
         {/* Live Calculation of Averages */}
         {(() => {
             // Calculate averages for the last 10 draws based on available data
             let totalInside = 0;
             let totalOutside = 0;
             let count = 0;
             // Use only recent draws if filter is not showing many, otherwise calculate for last 50 for stability
             const sampleSize = Math.min(draws.length - 10, 50); 
             const relevantDraws = draws.slice(-sampleSize);
             
             relevantDraws.forEach(d => {
                 // Need context of previous 10 for each
                 const realIdx = draws.findIndex(x => x.concurso === d.concurso);
                 if (realIdx < 10) return;
                 const last10 = draws.slice(realIdx - 10, realIdx);
                 const numbersInLast10 = new Set<number>();
                 last10.forEach(r => r.dezenas.forEach(n => numbersInLast10.add(n)));
                 const inside = d.dezenas.filter(n => numbersInLast10.has(n)).length;
                 const outside = d.dezenas.filter(n => !numbersInLast10.has(n)).length;
                 totalInside += inside;
                 totalOutside += outside;
                 count++;
             });
             
             const avgIn = count > 0 ? (totalInside / count).toFixed(2) : "0.00";
             const avgOut = count > 0 ? (totalOutside / count).toFixed(2) : "0.00";
             
             return (
                 <div className="grid md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex flex-col items-center">
                        <span className="text-emerald-600 font-bold text-xs mb-1">Média DENTRO</span>
                        <span className="text-2xl font-black text-slate-800">{avgIn}</span>
                    </div>
                    <div className="bg-red-50 p-4 rounded-xl border border-red-100 flex flex-col items-center">
                        <span className="text-red-600 font-bold text-xs mb-1">Média FORA</span>
                        <span className="text-2xl font-black text-slate-800">{avgOut}</span>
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
             );
         })()}
         
         {/* Detailed History List */}
         <div className="space-y-2 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
            {filteredDraws.slice(-10).reverse().map(d => {
                const realIdx = draws.findIndex(x => x.concurso === d.concurso);
                if (realIdx < 10) return null;

                const last10 = draws.slice(realIdx - 10, realIdx);
                const numbersInLast10 = new Set<number>();
                last10.forEach(r => r.dezenas.forEach(n => numbersInLast10.add(n)));
                
                const insideNums = d.dezenas.filter(n => numbersInLast10.has(n));
                const outsideNums = d.dezenas.filter(n => !numbersInLast10.has(n));
                const poolInside = numbersInLast10.size;
                const poolOutside = 60 - poolInside;

                return (
                    <div key={d.concurso} className="flex flex-col md:flex-row md:items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm hover:bg-slate-100 transition">
                        <span className="font-bold text-slate-600 w-16">#{d.concurso}</span>
                        <div className="flex items-center gap-2 text-xs font-medium">
                            <span className="text-emerald-600">DENTRO: {insideNums.length}</span>
                            <span className="text-slate-300">|</span>
                            <span className="text-red-500">FORA: {outsideNums.length}</span>
                            <span className="text-slate-300">|</span>
                            <span className="text-blue-500 hidden md:inline">(Pool: {poolInside} In / {poolOutside} Out)</span>
                        </div>
                        <div className="flex-1 flex gap-1 flex-wrap justify-end">
                            {insideNums.map(n => (
                                <span key={n} className="w-6 h-6 bg-emerald-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-sm" title="Veio de Dentro">{n}</span>
                            ))}
                            {outsideNums.map(n => (
                                <span key={n} className="w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center shadow-sm" title="Veio de Fora">{n}</span>
                            ))}
                        </div>
                    </div>
                );
            })}
         </div>
         
         {ioStats && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                {Object.entries(ioStats.delays).slice(0, 5).map(([v, d]: any) => {
                    const avg = parseFloat(ioStats.avgIntervals[v]);
                    if (d > avg) return (
                        <div key={v} className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-3 text-amber-800 font-bold text-xs">
                            <AlertCircle size={16} /> {v} FORA está atrasado há {d} sorteios (média: {avg.toFixed(1)})
                        </div>
                    );
                    return null;
                })}
            </div>
         )}
      </div>

      {/* Zone Analysis Section - Distribution & Failures */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-slate-800">
        <h3 className="text-xl font-black italic mb-6 flex items-center gap-2 underline decoration-blue-500 decoration-4 underline-offset-4 uppercase">
            <Target size={22} className="text-slate-800" /> Distribuição e Falhas (Zonas)
        </h3>

        {/* 1. Zone Distribution (Frequencies) */}
        <div className="mb-8">
            <h4 className="font-bold text-slate-700 mb-4 text-sm flex items-center gap-2">
                <Layers size={16} /> Distribuição por Zonas (Frequência)
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                 {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'].map((z, i) => {
                     const count = zoneStats[z] || 0;
                     const pct = filteredDraws.length > 0 ? (count / (filteredDraws.length * 6) * 100).toFixed(1) : '0.0';
                     const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500', 'bg-purple-500', 'bg-pink-500'];
                     
                     return (
                         <div key={z} className={`${colors[i]} text-white p-3 rounded-lg text-center shadow-md`}>
                             <div className="font-bold text-xs opacity-90 mb-1">{z}</div>
                             <div className="text-2xl font-black">{count}</div>
                             <div className="text-[10px] opacity-80 font-bold">{pct}%</div>
                         </div>
                     );
                 })}
            </div>
        </div>
        
        {/* 2. Zone Failures */}
        {zoneFailures && (
            <>
                <h4 className="font-bold text-slate-700 mb-4 text-sm flex items-center gap-2 uppercase">
                   <AlertCircle size={16} /> Análise de Falhas por Zonas (Ciclo das Zonas)
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
                    {/* Mapeamento Específico das Zonas Tradicionais + 60 Isolado */}
                    {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'].map((z, i) => {
                        const failures = zoneFailures.current[z] || 0;
                        const avg = parseFloat(zoneFailures.avgHistorical[z]) || 0;
                        const isAbove = failures > avg;
                        const colors = ['bg-blue-50', 'bg-emerald-50', 'bg-yellow-50', 'bg-orange-50', 'bg-red-50', 'bg-purple-50', 'bg-pink-50'];
                        const borderColors = ['border-blue-200', 'border-emerald-200', 'border-yellow-200', 'border-orange-200', 'border-red-200', 'border-purple-200', 'border-pink-200'];
                        const textColors = ['text-blue-700', 'text-emerald-700', 'text-yellow-700', 'text-orange-700', 'text-red-700', 'text-purple-700', 'text-pink-700'];
                        
                        return (
                            <div key={z} className={`${colors[i]} ${borderColors[i]} ${textColors[i]} border p-3 rounded-xl shadow-sm flex flex-col items-center transition hover:scale-105 ${isAbove ? 'ring-2 ring-red-400 animate-pulse' : ''}`}>
                                <span className="text-[10px] font-black uppercase text-slate-500 mb-1">{z}</span>
                                <span className="text-3xl font-black">{failures}</span>
                                <span className="text-[9px] font-bold opacity-70">Média: {avg}</span>
                                {isAbove && <span className="text-[8px] bg-red-100 text-red-600 border border-red-200 px-1.5 rounded-full mt-1 font-black shadow-sm">⚠️ ACIMA</span>}
                            </div>
                        );
                    })}
                </div>

                <div className="bg-slate-50 rounded-xl border border-slate-200 p-6">
                   <h4 className="font-bold text-slate-700 mb-4 text-sm flex items-center gap-2">
                      <Layers size={16} /> Sorteios do Ciclo Atual - Zonas que falharam:
                   </h4>
                   <div className="space-y-1.5 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                       {(() => {
                            // Cycle logic
                            const appeared = new Set();
                            let cycleStartIdx = 0;
                            for (let i = draws.length - 1; i >= 0; i--) {
                                draws[i].dezenas.forEach(n => appeared.add(n));
                                if (appeared.size === 60) {
                                    cycleStartIdx = i + 1;
                                    break;
                                }
                            }
                            
                            const cycleDraws = draws.slice(cycleStartIdx).reverse();
                            const zonesOrdered = ['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'];
                            const zChecks: {[key:string]: (n:number)=>boolean} = { 
                                '01-09': n => n>=1 && n<=9, '10-19': n => n>=10 && n<=19, '20-29': n => n>=20 && n<=29, 
                                '30-39': n => n>=30 && n<=39, '40-49': n => n>=40 && n<=49, '50-59': n => n>=50 && n<=59, 
                                '60': n => n===60 
                            };

                           return cycleDraws.map(d => {
                               const missingZones: string[] = [];
                               zonesOrdered.forEach(z => {
                                   if (!d.dezenas.some(n => zChecks[z](n))) missingZones.push(z);
                               });

                               return (
                                   <div key={d.concurso} className="flex items-center gap-3 p-2 bg-white rounded border border-slate-200 hover:bg-slate-100 transition shadow-sm">
                                       <span className="font-bold text-emerald-600 w-14 text-xs">#{d.concurso}</span>
                                       <div className="flex gap-1">
                                           {d.dezenas.map(n => (
                                               <span key={n} style={{background: 'linear-gradient(135deg, #10b981, #059669)'}} className="w-6 h-6 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                                                   {String(n).padStart(2, '0')}
                                               </span>
                                           ))}
                                       </div>
                                       <div className="flex-1 flex gap-1 flex-wrap justify-end">
                                           {missingZones.length > 0 ? (
                                               missingZones.map(m => (
                                                   <span key={m} className="bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded text-[10px] font-bold">
                                                       {m}
                                                   </span>
                                               ))
                                           ) : (
                                               <span className="text-emerald-600/70 text-[10px] italic font-medium">Todas zonas ✓</span>
                                           )}
                                       </div>
                                   </div>
                               );
                           });
                       })()}
                   </div>
                    <div className="mt-2 text-[10px] text-slate-400 font-medium text-right italic">
                        *Exibindo sorteios desde o início do Ciclo Atual
                    </div>
                 </div>

                <div className={`mt-4 bg-emerald-50 border border-emerald-100 p-4 rounded-xl flex items-start gap-3 text-slate-700 ${['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'].filter(z => (zoneFailures.current[z]||0) > (parseFloat(zoneFailures.avgHistorical[z])||0)).length > 0 ? 'animate-pulse' : ''}`}>
                   <div className="mt-1">
                       <LayoutGrid size={20} className="text-emerald-500" />
                   </div>
                   <div>
                       <h5 className="font-black text-emerald-600 text-sm mb-1 uppercase">Probabilidade de Aparição</h5>
                       <div className="text-xs text-slate-500">
                            {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60']
                                .filter(z => (zoneFailures.current[z]||0) > (parseFloat(zoneFailures.avgHistorical[z])||0))
                                .map(z => z).length > 0 ? (
                                    <>
                                        As zonas <span className="text-amber-600 font-bold">
                                        {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60']
                                            .filter(z => (zoneFailures.current[z]||0) > (parseFloat(zoneFailures.avgHistorical[z])||0))
                                            .join(', ')}
                                        </span> estão com falhas acima da média histórica. Grande probabilidade de termos números nestas zonas no próximo concurso!
                                    </>
                                ) : (
                                    "Todas as zonas estão performando dentro da média histórica normal."
                                )
                            }
                       </div>
                   </div>
                </div>
            </>
        )}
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
                      {rowColStats.rows.map((v, i) => {
                          const pct = (v / (filteredDraws.length * 6 || 1) * 100);
                          const isHot = pct > 20; // > 20% (avg 16.6%)
                          const isCold = pct < 12; // < 12%
                          return (
                          <div key={i} className={`p-2 rounded-lg border flex flex-col items-center ${isHot ? 'bg-red-50 border-red-100' : isCold ? 'bg-blue-50 border-blue-100' : 'bg-slate-50 border-slate-100'}`}>
                             <div className="text-[9px] font-black text-slate-400">L{i+1}</div>
                             <div className={`text-sm font-black ${isHot ? 'text-red-600' : isCold ? 'text-blue-600' : 'text-slate-800'}`}>{v}</div>
                             <div className="text-[9px] font-bold text-slate-500 mb-1">{pct.toFixed(1)}%</div>
                             <div className="w-full bg-slate-200 h-1 rounded-full overflow-hidden">
                                <div className={`${isHot ? 'bg-red-500' : isCold ? 'bg-blue-400' : 'bg-emerald-500'} h-full`} style={{ width: `${(v / Math.max(...rowColStats.rows)) * 100}%` }}></div>
                             </div>
                          </div>
                      )})}
                   </div>
                </div>
                <div className="space-y-2">
                   <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Frequência por Coluna (C1-C10)</div>
                   <div className="grid grid-cols-10 gap-2">
                      {rowColStats.cols.map((v, i) => {
                          const pct = (v / (filteredDraws.length * 6 || 1) * 100);
                          const isHot = pct > 13; // > 13% (avg 10%)
                          const isCold = pct < 7; // < 7%
                          return (
                          <div key={i} className={`p-2 rounded-lg border flex flex-col items-center ${isHot ? 'bg-red-50 border-red-100' : isCold ? 'bg-blue-50 border-blue-100' : 'bg-slate-50 border-slate-100'}`}>
                             <div className="text-[9px] font-black text-slate-400">C{i+1}</div>
                             <div className={`text-sm font-black ${isHot ? 'text-red-600' : isCold ? 'text-blue-600' : 'text-slate-800'}`}>{v}</div>
                             <div className="text-[9px] font-bold text-slate-500">{pct.toFixed(1)}%</div>
                          </div>
                      )})}
                   </div>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
};
