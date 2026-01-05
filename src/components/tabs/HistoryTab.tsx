import React, { useState, useMemo } from 'react';
import { Draw } from '../../types';
import { Filter, Calendar, Hash } from 'lucide-react';

interface HistoryTabProps {
  draws: Draw[];
  analysis: any;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const HistoryTab: React.FC<HistoryTabProps> = ({ draws, analysis }) => {
  const [limit, setLimit] = useState(10); // Default to 10 as requested
  
  const results = useMemo(() => {
    let base = [...draws].reverse();
    if (limit !== 0) base = base.slice(0, limit);
    return base;
  }, [draws, limit]);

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

          // Inside/Outside Logic for balls
          const numbersIn10ForThis = new Set<number>();
          if (limit === 0 || limit > 10 || actualIdx >= 10) {
              const start = Math.max(0, actualIdx - 10);
              for (let i = start; i < actualIdx; i++) {
                  draws[i].dezenas.forEach(n => numbersIn10ForThis.add(n));
              }
          }
          
          const inside = r.dezenas.filter(n => numbersIn10ForThis.has(n)).length;
          const outside = 6 - inside;

          return (
            <div key={r.concurso} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group hover:border-emerald-200 transition">
              {/* Header Info */}
              <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <span className="bg-slate-900 text-white px-3 py-1 rounded text-xs font-black">#{r.concurso}</span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest"><Calendar size={12} /> {r.data}</span>
                 </div>
                 <div className="flex gap-1">
                    {r.dezenas.map(n => {
                        const isRepeated = prevNumbers.includes(n);
                        const isInside = numbersIn10ForThis.has(n);
                        let ballStyle = 'bg-white text-slate-600 border-slate-200';
                        if (isRepeated) ballStyle = 'bg-purple-600 text-white border-purple-400';
                        else if (isInside) ballStyle = 'bg-emerald-500 text-white border-emerald-400';
                        else ballStyle = 'bg-red-500 text-white border-red-400';

                        return (
                            <div key={n} className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black shadow-sm ${ballStyle}`}>
                                {String(n).padStart(2, '0')}
                            </div>
                        )
                    })}
                 </div>
              </div>

              {/* Information Grid */}
              <div className="p-6">
                 {/* Main statistics row */}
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

                 {/* New Squares info row */}
                 <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className={`p-2 rounded-lg border shadow-sm text-center ${zeros > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                        <div className={`text-[9px] font-bold uppercase ${zeros > 0 ? 'text-emerald-600' : 'text-red-400'}`}>Finais Zero</div>
                        <div className={`text-sm font-black ${zeros > 0 ? 'text-emerald-700' : 'text-red-700'}`}>{zeros}</div>
                    </div>
                    <div className={`p-2 rounded-lg border shadow-sm text-center ${sameEnd > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                        <div className={`text-[9px] font-bold uppercase ${sameEnd > 0 ? 'text-emerald-600' : 'text-red-400'}`}>Finais Iguais</div>
                        <div className={`text-sm font-black ${sameEnd > 0 ? 'text-emerald-700' : 'text-red-700'}`}>{sameEnd}</div>
                    </div>
                    <div className={`p-2 rounded-lg border shadow-sm text-center ${consec > 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                        <div className={`text-[9px] font-bold uppercase ${consec > 0 ? 'text-emerald-600' : 'text-red-400'}`}>Consecutivos</div>
                        <div className={`text-sm font-black ${consec > 0 ? 'text-emerald-700' : 'text-red-700'}`}>{consec}</div>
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
          );
        })}
      </div>
    </div>
  );
};
