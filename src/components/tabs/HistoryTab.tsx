import React, { useState, useMemo } from 'react';
import { Draw, StatSummary } from '../../types';
import { Filter, Calendar, Flag } from 'lucide-react';
import { StatsEngine } from '../../core/stats';
import { CyclesEngine } from '../../core/cycles';

interface HistoryTabProps {
  draws: Draw[];
  stats: StatSummary | null;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const HistoryTab: React.FC<HistoryTabProps> = ({ draws }) => {
  const [limit, setLimit] = useState(10); // Default to 10 as requested
  
  const results = useMemo(() => {
    let base = [...draws].reverse();
    if (limit !== 0) base = base.slice(0, limit);
    return base;
  }, [draws, limit]);

  const closedContests = useMemo(() => {
    return new Set(CyclesEngine.findClosedCycles(draws).map((c: any) => c.contest));
  }, [draws]);

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center">
        <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase">
           <Filter size={14} /> Filtros de Histórico
        </div>
        <select 
            value={limit} 
            onChange={(e) => setLimit(Number(e.target.value))}
            className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
        >
            <option value={10}>Últimos 10</option>
            <option value={25}>Últimos 25</option>
            <option value={50}>Últimos 50</option>
            <option value={100}>Últimos 100</option>
            <option value={0}>Todos os Concursos ({draws.length})</option>
        </select>
      </div>

      <div className="space-y-6">
        {results.map((r, idx) => {
          const actualIdx = draws.length - 1 - idx;
          const prevResult = actualIdx > 0 ? draws[actualIdx - 1] : null;
          const prevNumbers = prevResult ? prevResult.dezenas : [];
          
          // Se o sorteio ATUAL fechou um ciclo, mostramos o marcador acima dele.
          const isClosingDraw = closedContests.has(r.concurso);
          const closedCyclesList = CyclesEngine.findClosedCycles(draws);
          const cycleIdx = closedCyclesList.findIndex(c => c.contest === r.concurso);

          // Pattern Calculations
          const sum = r.dezenas.reduce((a, b) => a + b, 0);
          const odds = r.dezenas.filter(n => n % 2 !== 0).length;
          const primes = r.dezenas.filter(n => PRIMES.includes(n)).length;
          const fib = r.dezenas.filter(n => FIBONACCI.includes(n)).length;
          const mult3 = r.dezenas.filter(n => MULT3.includes(n)).length;
          const frame = r.dezenas.filter(n => FRAME.includes(n)).length;
          const repeated = r.dezenas.filter(n => prevNumbers.includes(n)).length;
          
          const zeros = r.dezenas.filter(n => n % 10 === 0).length;
          const endings: Record<number, number> = {};
          r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
          const sameEnd = Object.values(endings).filter(c => c >= 2).length;
          
          let consec = 0;
          for (let i = 1; i < r.dezenas.length; i++) {
              if (r.dezenas[i] - r.dezenas[i-1] === 1) consec++;
          }

          // Gap/Delay logic
          const composition = actualIdx > 0 ? draws.slice(Math.max(0, actualIdx - 10), actualIdx) : [];
          const getDelay = (num: number) => {
              for (let i = composition.length - 1; i >= 0; i--) {
                  if (composition[i].dezenas.includes(num)) return composition.length - i;
              }
              return 'F';
          };

          const delayPattern = r.dezenas.map(n => getDelay(n));
          const templateName = StatsEngine.identifyTemplate(delayPattern);
          
          const inside = r.dezenas.filter(n => typeof getDelay(n) === 'number').length;
          const outside = 6 - inside;

          return (
            <React.Fragment key={r.concurso}>
              {isClosingDraw && (
                <div className="flex justify-center my-6">
                  <div className="bg-gradient-to-r from-red-600 to-red-800 text-white px-6 py-2.5 rounded-full shadow-lg border-2 border-white flex items-center gap-2 animate-pulse">
                    <Flag size={16} className="fill-current" />
                    <span className="text-xs font-black uppercase tracking-widest">
                      🏁 CICLO #{cycleIdx + 1} FINALIZADO NO CONCURSO #{r.concurso}
                    </span>
                  </div>
                </div>
              )}
              
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group hover:border-red-200 transition">
                {/* Header Info */}
                <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex justify-between items-center flex-wrap gap-4">
                   <div className="flex items-center gap-4">
                      <span className="bg-slate-900 text-white px-3 py-1 rounded text-xs font-black">#{r.concurso}</span>
                      <div className="flex flex-col">
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest"><Calendar size={12} /> {r.data}</span>
                          <span className="text-[9px] font-black text-slate-500 uppercase mt-0.5">Template: <span className="text-emerald-600">{templateName}</span></span>
                      </div>
                   </div>
                   <div className="flex gap-1">
                      {r.dezenas.map(n => {
                          const delay = getDelay(n);
                          let ballStyle = 'bg-white text-slate-600 border-slate-200';
                          if (delay === 1) ballStyle = 'bg-purple-600 text-white border-purple-400';
                          else if (typeof delay === 'number') ballStyle = 'bg-emerald-500 text-white border-emerald-400';
                          else ballStyle = 'bg-red-500 text-white border-red-400';

                          return (
                              <div key={n} title={delay === 'F' ? 'FORA (novo)' : `Atraso: ${delay}`} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black shadow-sm cursor-help transition-transform hover:scale-110 ${ballStyle}`}>
                                  {String(n).padStart(2, '0')}
                              </div>
                          )
                      })}
                   </div>
                </div>

                {/* Information Grid */}
                <div className="p-6">
                   <div className="grid grid-cols-2 md:grid-cols-7 gap-3 mb-4">
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Soma</div>
                          <div className="text-sm font-black text-slate-800">{sum}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Ímpares</div>
                          <div className="text-sm font-black text-slate-800">{odds}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Primos</div>
                          <div className="text-sm font-black text-slate-800">{primes}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Fibonacci</div>
                          <div className="text-sm font-black text-slate-800">{fib}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Múlt. 3</div>
                          <div className="text-sm font-black text-slate-800">{mult3}</div>
                      </div>
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                          <div className="text-[9px] font-bold text-slate-400 uppercase">Moldura</div>
                          <div className="text-sm font-black text-slate-800">{frame}</div>
                      </div>
                      <div className="bg-purple-100 p-2 rounded-lg border border-purple-200 text-center">
                          <div className="text-[9px] font-bold text-purple-600 uppercase">Repetidos</div>
                          <div className="text-sm font-black text-purple-700">{repeated}</div>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <div className="p-2 rounded-lg border shadow-sm text-center bg-blue-50 border-blue-200">
                          <div className="text-[9px] font-bold uppercase text-blue-600">Finais Zero</div>
                          <div className="text-sm font-black text-blue-700">{zeros}</div>
                      </div>
                      <div className="p-2 rounded-lg border shadow-sm text-center bg-amber-50 border-amber-200">
                          <div className="text-[9px] font-bold uppercase text-amber-600">Finais Iguais</div>
                          <div className="text-sm font-black text-amber-700">{sameEnd}</div>
                      </div>
                      <div className="p-2 rounded-lg border shadow-sm text-center bg-cyan-50 border-cyan-200">
                          <div className="text-[9px] font-bold uppercase text-cyan-600">Consecutivos</div>
                          <div className="text-sm font-black text-cyan-700">{consec}</div>
                      </div>
                      <div className="bg-emerald-100 p-2 rounded-lg border border-emerald-200 text-center shadow-sm">
                          <div className="text-[9px] font-bold text-emerald-600 uppercase">Dentro (D10)</div>
                          <div className="text-sm font-black text-emerald-800">{inside}</div>
                      </div>
                      <div className="bg-red-100 p-2 rounded-lg border border-red-200 text-center shadow-sm">
                          <div className="text-[9px] font-bold text-red-600 uppercase">Fora (D10)</div>
                          <div className="text-sm font-black text-red-800">{outside}</div>
                      </div>
                   </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
