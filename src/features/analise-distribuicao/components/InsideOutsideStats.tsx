import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Draw } from '../../../types';

interface InsideOutsideStatsProps {
    draws: Draw[];
    filteredDraws: Draw[];
    ioStats: any;
}

export const InsideOutsideStats: React.FC<InsideOutsideStatsProps> = ({ draws, filteredDraws, ioStats }) => {
    return (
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
    );
};
