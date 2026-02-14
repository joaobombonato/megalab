import React from 'react';
import { Target, AlertCircle } from 'lucide-react';

interface AdvancedZoneAnalysisProps {
    zoneTrends: any;
    zoneFailureStats: any;
}

export const AdvancedZoneAnalysis: React.FC<AdvancedZoneAnalysisProps> = ({
    zoneTrends, zoneFailureStats
}) => {
    return (
       <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
         <h3 className="text-xl font-black italic mb-6 flex items-center gap-2 underline decoration-indigo-500 decoration-4 underline-offset-4 uppercase">
             <Target size={22} className="text-slate-800" /> Análise Avançada de Zonas
         </h3>
 
         {/* 1. Zone Trends Dashboard */}
         <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
             <h4 className="font-bold text-slate-700 text-sm flex items-center gap-2 uppercase">
                 <Target size={16} /> Tendências Recentes (Força & Alternância) (ÚLTIMOS 10 SORTEIOS)
             </h4>
             
             {/* Legend Row */}
             <div className="flex flex-wrap gap-3 text-[9px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-100">
                 <span className="flex items-center gap-1"><span className="text-red-500">🔥</span> Pelando (8+)</span>
                 <span className="flex items-center gap-1"><span className="text-orange-400">☀️</span> Quente (6+)</span>
                 <span className="flex items-center gap-1"><span className="text-blue-400">❄️</span> Fria (2-)</span>
                 <span className="flex items-center gap-1"><span className="text-indigo-400">⚡</span> Alternando</span>
             </div>
         </div>
         <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
              {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'].map((z, i) => {
                  const trend = zoneTrends[z];
                  
                  // Colors array matching the Cycle/Failures logic
                  const colors = ['bg-blue-50', 'bg-emerald-50', 'bg-yellow-50', 'bg-orange-50', 'bg-red-50', 'bg-purple-50', 'bg-pink-50'];
                  const borderColors = ['border-blue-200', 'border-emerald-200', 'border-yellow-200', 'border-orange-200', 'border-red-200', 'border-purple-200', 'border-pink-200'];
                  const textColors = ['text-blue-700', 'text-emerald-700', 'text-yellow-700', 'text-orange-700', 'text-red-700', 'text-purple-700', 'text-pink-700'];
 
                  return (
                      <div key={z} className={`${colors[i]} ${borderColors[i]} border p-3 rounded-xl shadow-sm flex flex-col items-center transition hover:scale-105`}>
                          <div className={`text-[10px] font-black uppercase mb-1 ${textColors[i]}`}>Z{i} ({z})</div>
                          <div className="flex items-center gap-1 mb-1">
                             <span className={`text-xl font-black ${textColors[i]}`}>
                                 {trend.streak > 0 ? `+${trend.streak}` : trend.streak}
                             </span>
                          </div>
                          <span className="text-[9px] text-slate-500 font-bold uppercase mb-1">{trend.streak > 0 ? 'Jogos' : 'Falhas'}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/50 border border-black/5 ${textColors[i]}`}>
                              {trend.status}
                          </span>
                      </div>
                  );
              })}
         </div>
 
         {/* 2. Failure Analysis (Deep Dive) - Table Style */}
         <h4 className="font-bold text-slate-700 mt-8 mb-4 text-sm flex items-center gap-2 uppercase border-t pt-6 border-slate-100">
             <AlertCircle size={16} /> Histórico de Falhas (Recordes)
         </h4>
         <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
             {['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'].map((z, i) => {
                 const stats = zoneFailureStats[z];
                 const currentFail = -(zoneTrends[z].streak < 0 ? zoneTrends[z].streak : 0);
                 const risk = currentFail >= stats.avgSequence ? (currentFail >= stats.maxSequence ? 'critical' : 'high') : 'normal';
                 
                 const colors = ['bg-blue-50', 'bg-emerald-50', 'bg-yellow-50', 'bg-orange-50', 'bg-red-50', 'bg-purple-50', 'bg-pink-50'];
                 const borderColors = ['border-blue-200', 'border-emerald-200', 'border-yellow-200', 'border-orange-200', 'border-red-200', 'border-purple-200', 'border-pink-200'];
                 const textColors = ['text-blue-700', 'text-emerald-700', 'text-yellow-700', 'text-orange-700', 'text-red-700', 'text-purple-700', 'text-pink-700'];
 
                 return (
                     <div key={z} className={`${colors[i]} ${borderColors[i]} border p-3 rounded-xl shadow-sm flex flex-col transition hover:shadow-md ${risk !== 'normal' ? 'ring-2 ring-red-400/30' : ''}`}>
                         <div className="flex justify-center items-center mb-2 relative">
                             <span className={`text-[10px] font-black uppercase ${textColors[i]} text-center`}>Z{i} ({z})</span>
                             {risk === 'critical' && <AlertCircle size={10} className="text-red-600 animate-pulse absolute right-0" />}
                         </div>
                         <div className="flex flex-col items-center">
                             <span className={`text-2xl font-black ${currentFail > stats.avgSequence ? 'text-red-600' : 'text-slate-800'}`}>
                                 {currentFail > 0 ? currentFail : '-'}
                             </span>
                             <span className="text-[8px] text-slate-500 font-bold uppercase">Atraso Atual</span>
                         </div>
                         <div className="mt-3 pt-2 border-t border-black/5 flex flex-col gap-1">
                              <div className="flex justify-between text-[9px] font-medium text-slate-500">
                                 <span>Média:</span>
                                 <span className="font-bold">{stats.avgSequence}</span>
                              </div>
                              <div className="flex justify-between text-[9px] font-medium text-slate-500">
                                 <span>Recorde:</span>
                                 <span className="font-bold">{stats.maxSequence}</span>
                              </div>
                         </div>
                         <div className="mt-2 text-center">
                             {risk === 'critical' && <span className="text-[8px] font-black text-red-600 tracking-tighter uppercase">Recorrência Máx!</span>}
                             {risk === 'high' && <span className="text-[8px] font-black text-amber-600 tracking-tighter uppercase">Atrasado</span>}
                             {risk === 'normal' && <span className="text-[8px] font-black text-emerald-600/50 uppercase">Normal</span>}
                         </div>
                     </div>
                 );
             })}
         </div>
       </div>

       /* NOTE: Part of Zone Patterns is also in the original card, moving it here or separate? 
          The original code had "3. Zone Patterns Section (Dedicated Card)" separate.
          Let's include it here as it fits "Advanced Zone Analysis".
       */
    );
};
