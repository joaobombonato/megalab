import React, { useState } from 'react';
import { Draw } from '../../types';
import { Filter } from 'lucide-react';

interface CyclesTabProps {
  draws: Draw[];
  analysis: any;
}

export const CyclesTab: React.FC<CyclesTabProps> = ({ draws, analysis }) => {
  const [limit, setLimit] = useState<number>(10);
  if (!analysis) return null;

  const { missingInCycle, closedCycles, cycleStats, cycleStartIdx } = analysis;
  const currentCycleNumber = closedCycles.length + 1;

  const currentLength = draws.length - cycleStartIdx;
  const avgDur = parseFloat(cycleStats.avgDuration);
  const isAboveAvg = currentLength > avgDur;

  // O concurso de início do ciclo atual é o concurso após o último fechamento
  const startContest = cycleStartIdx < draws.length 
    ? draws[cycleStartIdx].concurso 
    : (draws[draws.length - 1]?.concurso || 0) + 1;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Resumo do Ciclo Atual */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800">🔄 Ciclo Atual #{currentCycleNumber}</h2>
            <p className="text-slate-500 text-sm">Números que ainda não foram sorteados neste ciclo</p>
          </div>
          <div className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-bold">
            Ciclo Aberto em #{startContest}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 mb-8">
          {missingInCycle.length > 0 ? (
            missingInCycle.map((n: number) => (
              <div key={n} className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-red-500 text-white flex items-center justify-center font-bold shadow-lg text-lg animate-pulse">
                {String(n).padStart(2, '0')}
              </div>
            ))
          ) : (
            <div className="w-full p-4 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 font-bold text-center">
              ✅ Ciclo Completo! Aguardando sorteio #{startContest} para iniciar o Ciclo #{currentCycleNumber + 1}.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Duração Atual</div>
            <div className="flex items-end gap-2">
                <span className={`text-3xl font-black ${isAboveAvg ? 'text-amber-600' : 'text-slate-800'}`}>{currentLength}</span>
                <span className="text-slate-400 text-xs mb-1">sorteios</span>
            </div>
            {isAboveAvg && <div className="text-[10px] text-amber-600 font-bold mt-1 animate-pulse">⚠️ ACIMA DA MÉDIA</div>}
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Faltam</div>
            <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-slate-800">{missingInCycle.length}</span>
                <span className="text-slate-400 text-xs mb-1">números</span>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Média Histórica</div>
            <div className="flex items-end gap-2">
                <span className="text-3xl font-black text-slate-800">{cycleStats.avgDuration}</span>
                <span className="text-slate-400 text-xs mb-1">sorteios</span>
            </div>
          </div>
        </div>
      </div>

      {/* Métricas Globais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-blue-600 p-4 rounded-xl text-white shadow-md">
            <div className="text-blue-100 text-[10px] font-bold uppercase tracking-wider mb-1">Total de Ciclos</div>
            <div className="text-2xl font-black">{cycleStats.cycles}</div>
        </div>
        <div className="bg-emerald-600 p-4 rounded-xl text-white shadow-md">
            <div className="text-emerald-100 text-[10px] font-bold uppercase tracking-wider mb-1">Média de Sorteios</div>
            <div className="text-2xl font-black">{cycleStats.avgDuration}</div>
        </div>
        <div className="bg-amber-500 p-4 rounded-xl text-white shadow-md">
            <div className="text-amber-100 text-[10px] font-bold uppercase tracking-wider mb-1">Mínimo de Sorteios em um Ciclo</div>
            <div className="text-2xl font-black">{cycleStats.minDuration}</div>
        </div>
        <div className="bg-red-600 p-4 rounded-xl text-white shadow-md">
            <div className="text-red-100 text-[10px] font-bold uppercase tracking-wider mb-1">Máximo de Sorteios em um Ciclo</div>
            <div className="text-2xl font-black">{cycleStats.maxDuration}</div>
        </div>
      </div>

      {/* Estatísticas de Ciclos Fechados */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h3 className="text-lg font-bold text-slate-800">📜 Todos Ciclos</h3>
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
                    <Filter size={14} /> Filtros
                </div>
                <select 
                    value={limit} 
                    onChange={(e) => setLimit(Number(e.target.value))}
                    className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
                >
                    <option value={10}>Últimos 10</option>
                    <option value={25}>Últimos 25</option>
                    <option value={50}>Últimos 50</option>
                    <option value={100}>Últimos 100</option>
                    <option value={0}>Todos</option>
                </select>
            </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-slate-400 uppercase text-[10px] font-bold tracking-widest border-b border-slate-100">
                <th className="pb-3">Ciclo</th>
                <th className="pb-3 text-center">Início</th>
                <th className="pb-3 text-center">Fim</th>
                <th className="pb-3 text-center">Última Dezena</th>
                <th className="pb-3 text-right">Duração</th>
              </tr>
            </thead>
            <tbody>
              {[...closedCycles].reverse().slice(0, limit === 0 ? undefined : limit).map((c: any, i: number) => {
                const avg = parseFloat(cycleStats.avgDuration);
                const diff = Math.abs(c.duration - avg) / avg;
                let durationColor = 'text-slate-700';
                
                if (diff <= 0.07) durationColor = 'text-emerald-600'; // +/- 7%
                else if (c.duration > avg) durationColor = 'text-red-600'; // Above avg
                else durationColor = 'text-amber-500'; // Below avg

                return (
                  <tr key={i} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition">
                    <td className="py-4 font-bold text-slate-500">#{closedCycles.length - i}</td>
                    <td className="py-4 text-center text-slate-600 font-medium">#{c.startContest}</td>
                    <td className="py-4 text-center text-slate-600 font-medium">#{c.contest}</td>
                    <td className="py-4 flex justify-center">
                      <span className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                        {String(c.lastNumber).padStart(2, '0')}
                      </span>
                    </td>
                    <td className={`py-4 text-right font-black ${durationColor}`}>{c.duration} <span className="text-[10px] font-normal text-slate-400">sorteios</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
