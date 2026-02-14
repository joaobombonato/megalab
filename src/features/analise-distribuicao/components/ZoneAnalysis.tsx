import React from 'react';
import { Target, Layers, AlertCircle, LayoutGrid } from 'lucide-react';
import { Draw } from '../../../types';

interface ZoneAnalysisProps {
    zoneStats: Record<string, number>;
    filteredDraws: Draw[];
    zoneFailures: any;
    draws: Draw[];
}

export const ZoneAnalysis: React.FC<ZoneAnalysisProps> = ({ zoneStats, filteredDraws, zoneFailures, draws }) => {
    return (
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
    );
};
