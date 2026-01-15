import React, { useState, useMemo } from 'react';
import { Draw } from '../../types';
import { Filter, Calendar, Flag, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import { getMedal } from '../../utils/medals';
import { StatsEngine } from '../../core/stats';
import { CyclesEngine } from '../../core/cycles';
import { AlertsEngine } from '../../core/alerts';
import { ClusterEngine } from '../../core/clusters';
import { ZonesEngine } from '../../core/zones';
import { DistributionEngine } from '../../core/distribution';
import { FilterSimulator } from '../FilterSimulator';

interface HistoryTabProps {
  draws: Draw[];
  analysis?: any;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];
export const HistoryTab: React.FC<HistoryTabProps> = ({ draws, analysis }) => {
  const [limit, setLimit] = useState(10); 
  const [filterExpanded, setFilterExpanded] = useState(false);
  
  const results = useMemo(() => {
    let base = [...draws].reverse();
    if (limit !== 0) base = base.slice(0, limit);
    return base;
  }, [draws, limit]);

  const closedContests = useMemo(() => {
    return new Set(CyclesEngine.findClosedCycles(draws).map((c: any) => c.contest));
  }, [draws]);

  // --- RETROACTIVE ALERT LOGIC ---
  const retroactiveStatus = useMemo(() => {
      // Performance Guard: Don't calculate if showing too many rows
      if (limit === 0 || limit > 100) return {};

      const statusMap: Record<number, { 
          stats: Record<string, { confirmed: boolean, rare: boolean, pct: string, medal: string | null }>,
          messages: string[],
          templateConfirmed: boolean 
      }> = {};

      results.forEach((r) => {
          // Find original index (0 = first draw ever)
          const actualIdx = draws.findIndex(d => d.concurso === r.concurso);
          if (actualIdx < 50) return; // Need minimum history

          const pastDraws = draws.slice(0, actualIdx);
          const currentNumbers = r.dezenas;

          // 1. STATS (Pattern Data)
          const pastPatternData = AlertsEngine.calculatePatternData(pastDraws);
          const stats: Record<string, { confirmed: boolean, rare: boolean, rarissimo: boolean, pct: string, medal: string | null }> = {};

          // Helper to check a specific value against past expectations
          const check = (key: string, val: number | string) => {
              const data = pastPatternData[key];
              if (!data) return;

              // 1. Calculate Rarity (Distribution)
              let normVal = val;
              if (key === 'sum') {
                   const s = Number(val);
                   if (s < 135) normVal = '66-134';
                   else if (s < 163) normVal = '135-162';
                   else if (s < 183) normVal = '163-182';
                   else if (s < 203) normVal = '183-202';
                   else if (s < 228) normVal = '203-227';
                   else normVal = '228-331';
              }
              const count = data.distribution[String(normVal)] || 0;
              const total = pastDraws.length;
              const pctRaw = (count / total);
              const pct = (pctRaw * 100).toFixed(1);
              
              // Check se valor está em recommended, extra, ou nenhum (rarissimo)
              const valToCheck = key === 'sum' ? normVal : val;
              const inRecommended = data.recommended.includes(valToCheck);
              const inExtra = data.extra.includes(valToCheck);
              
              const isRare = inExtra && !inRecommended;
              const isRarissimo = !inRecommended && !inExtra; // Fora de recomendados e extras

              // 2. Calculate Confirmation (Was Delayed?)
              const delayedItems = [...data.recommended, ...data.extra].filter(v => {
                   const d = data.delays[v];
                   const a = parseFloat(data.avgIntervals[v]);
                   return !isNaN(a) && d > a;
              });
              
              // Only consider confirmed if it was explicitly in the delayed list
              // For 'sum', we check the range string. For others, the value itself.
              const isConfirmed = delayedItems.includes(normVal); // normVal used for sum ranges, val for others

              // 3. Calculate Medal (based on global analysis)
              let medal: string | null = null;
              if (analysis) {
                  // For sum, we pass the actual sum value, not the range string, to getMedal
                  const queryVal = key === 'sum' ? Number(val) : val;
                  medal = getMedal(key, queryVal, analysis);
              }

              stats[key] = { confirmed: isConfirmed, rare: isRare, rarissimo: isRarissimo, pct, medal };
          };

          // Run checks for basic stats
          const sum = r.dezenas.reduce((a, b) => a + b, 0);
          const odds = r.dezenas.filter(n => n % 2 !== 0).length;
          const primes = r.dezenas.filter(n => PRIMES.includes(n)).length;
          const fib = r.dezenas.filter(n => FIBONACCI.includes(n)).length;
          const mult3 = r.dezenas.filter(n => MULT3.includes(n)).length;
          const frame = r.dezenas.filter(n => FRAME.includes(n)).length;
          
          const prevResult = pastDraws[pastDraws.length - 1]; // Immediately previous
          const prevNumbers = prevResult ? prevResult.dezenas : [];
          const repeated = r.dezenas.filter(n => prevNumbers.includes(n)).length;

          const zeros = r.dezenas.filter(n => n % 10 === 0).length;
          const endings: Record<number, number> = {};
          r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
          const sameEnd = Object.values(endings).filter(c => c >= 2).length;
          
          let consec = 0;
          for (let i = 1; i < r.dezenas.length; i++) {
              if (r.dezenas[i] - r.dezenas[i-1] === 1) consec++;
          }

          // Calcular insideOutside (fora dos ultimos 10)
          let insideOutsideVal = 0;
          if (actualIdx >= 10) {
              const last10 = draws.slice(actualIdx - 10, actualIdx);
              const numbersInLast10 = new Set<number>();
              last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
              insideOutsideVal = r.dezenas.filter(n => !numbersInLast10.has(n)).length;
          }

          check('sum', sum);
          check('odds', odds);
          check('primes', primes);
          check('fibonacci', fib);
          check('mult3', mult3);
          check('frame', frame);
          check('repeated', repeated);
          check('zeros', zeros);
          check('sameEnding', sameEnd);
          check('consecutive', consec);
          check('insideOutside', insideOutsideVal);

          // Linhas Vazias para retroactive
          const usedLinesRetro = new Set(r.dezenas.map(n => Math.floor((n-1)/10)));
          const emptyLinesRetro = 6 - usedLinesRetro.size;
          
          // Colunas Vazias para retroactive
          const usedColsRetro = new Set(r.dezenas.map(n => n % 10));
          const emptyColsRetro = 10 - usedColsRetro.size;
          
          // Quadrantes Vazios para retroactive
          const getQuadRetro = (n: number) => {
              const rowQ = Math.floor((n-1)/10);
              const colQ = (n-1) % 10;
              if (rowQ < 3 && colQ < 5) return 0;
              if (rowQ < 3 && colQ >= 5) return 1;
              if (rowQ >= 3 && colQ < 5) return 2;
              return 3;
          };
          const usedQuadsRetro = new Set(r.dezenas.map(n => getQuadRetro(n)));
          const emptyQuadsRetro = 4 - usedQuadsRetro.size;
          
          check('emptyLines', emptyLinesRetro);
          check('emptyCols', emptyColsRetro);
          check('emptyQuads', emptyQuadsRetro);

          // 2. MESSAGES (Complex Alerts: Atomic, Clusters)
          const messages: string[] = [];

          // -- Atomic Patterns
          const pastAtomic = StatsEngine.analyzeAtomicPatterns(pastDraws);
          const delayedAtomic = pastAtomic.filter((s: any) => s.currentDelay > s.avgInterval && s.frequency < 20); 
          delayedAtomic.forEach((stat: any) => {
               const [qtd, delay] = stat.key.split('_de_').map(Number);
               const targetDrawIndex = (pastDraws.length) - delay; 
               if (targetDrawIndex >= 0) {
                   const targetDraw = pastDraws[targetDrawIndex];
                   const hits = currentNumbers.filter(n => targetDraw.dezenas.includes(n)).length;
                   if (hits === qtd) {
                       messages.push(`🎯 Padrão Simples: ${qtd} nºs de ${delay} atrás (Estava atrasado)`);
                   }
               }
          });

          // -- Cluster Alerts
          const pastClusters = ClusterEngine.analyzeAllClusters(pastDraws);
          const checkClusterType = (list: any[], typeName: string, minConfidence = 50, extraVal?: (nums: number[]) => boolean) => {
              const avgCount = list.length > 0 ? list.reduce((a,b)=>a+b.count,0) / list.length : 0;
              const highPressure = list.filter((item: any) => 
                   item.count > avgCount && 
                   item.currentDelay > item.avgExpected && 
                   item.avgRealSpacing > 0 && 
                   item.currentDelay > item.avgRealSpacing &&
                   item.confidence >= minConfidence
              );
              
              highPressure.forEach((item: any) => {
                   let nums: number[] = [];
                   if (typeof item.key === 'string') {
                       if (item.key.includes('-')) {
                           nums = item.key.split('-').map(Number);
                       } else if (!isNaN(Number(item.key))) {
                           nums = [Number(item.key)];
                       }
                   }
                   if (nums.length > 0) {
                       const allIn = nums.every((n: number) => currentNumbers.includes(n));
                       const extraOk = extraVal ? extraVal(nums) : true;
                       
                       if (allIn && extraOk) {
                           const numStr = nums.join(', ');
                           messages.push(`🎯 ${typeName}: ${numStr} (Estava atrasado)`);
                       }
                   }
              });
          }
          
          if (pastClusters) {
             checkClusterType(pastClusters.individuals || [], "Dezena");
             checkClusterType(pastClusters.pairs || [], "Dupla");
             checkClusterType(pastClusters.trios || [], "Trinca");
             checkClusterType((pastClusters.quadras || []).filter((q:any)=>q.count>=2), "Quadra");
             checkClusterType(pastClusters.specificRepeats || [], "Repetição", 50, (nums) => nums.every(n => prevNumbers.includes(n)));
          }

          // 3. TEMPLATE CONFIRMATION
          let templateConfirmed = false;
          const pastRecurrence = StatsEngine.calculateRecurrenceStats(pastDraws);
          const pastTemplates = pastRecurrence.templates;
          const templateAlerts = pastTemplates.filter((t: any) => 
              t.count >= 3 &&
              t.currentDelay > t.expectedInterval &&
              t.avgRealSpacing > 0 &&
              t.currentDelay > t.avgRealSpacing &&
              t.confidence >= 40
          );
          
          // Identity current template relative to PAST
          const currentDelayPattern = currentNumbers.map(n => {
                for (let i = pastDraws.length - 1; i >= Math.max(0, pastDraws.length - 10); i--) {
                     if (pastDraws[i].dezenas.includes(n)) return pastDraws.length - 1 - i + 1;
                }
                return 0; 
          });
          const currentTemplateName = StatsEngine.identifyTemplate(currentDelayPattern);
          const matchedTemplate = templateAlerts.find((t: any) => t.name === currentTemplateName);
          
          if (matchedTemplate) {
              templateConfirmed = true;
              messages.push(`🎯 Template: "${currentTemplateName}" (Confirmado)`);
          }

          statusMap[r.concurso] = { stats, messages, templateConfirmed };
      });

      return statusMap;
  }, [results, limit, draws]); // Intentionally using results/limit to re-calc when view changes



  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Simulador de Filtros - Expansível */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <button
          onClick={() => setFilterExpanded(!filterExpanded)}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Filter className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-slate-800">Simulador de Filtros</h3>
              <p className="text-xs text-slate-500">Teste combinações de filtros para calcular possibilidades</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {filterExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
          </div>
        </button>
        {filterExpanded && (
          <div className="border-t border-slate-100 p-4">
            <FilterSimulator draws={draws} />
          </div>
        )}
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col gap-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase">
             <Filter size={14} /> Historico & Verificacao Retroativa
          </div>
          <div className="flex items-center gap-4">
              {limit > 100 || limit === 0 ? (
                  <span className="text-[10px] text-amber-500 font-bold bg-amber-50 px-2 py-1 rounded">Verificacao Retroativa Pausada (+100 itens)</span>
              ) : null}
              <select 
                  value={limit} 
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-emerald-500"
              >
                  <option value={10}>Ultimos 10</option>
                  <option value={25}>Ultimos 25</option>
                  <option value={50}>Ultimos 50</option>
                  <option value={100}>Ultimos 100</option>
                  <option value={0}>Todos os Concursos (Sem Alertas)</option>
              </select>
          </div>
        </div>
        {/* Legenda Completa - igual OverviewTab */}
        <div className="flex flex-wrap justify-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-t border-slate-100 pt-3">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Dentro (D10)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Fora (D10)</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-600"></span> Repetida</span>
            <span className="flex items-center gap-1.5 ml-4 text-amber-600"><span className="w-2 h-2 border border-amber-500 rounded-sm"></span> Alerta Raro</span>
            <span className="flex items-center gap-1.5 text-pink-600"><span className="w-2 h-2 border border-pink-400 rounded-sm"></span> Alerta Raríssimo</span>
            <span className="flex items-center gap-1.5 text-emerald-700"><AlertTriangle size={12} className="text-emerald-500 animate-pulse" /> Alerta Confirmado</span>
        </div>
      </div>

      <div className="space-y-6">
        {results.map((r, idx) => {
          const actualIdx = draws.length - 1 - idx;
          const prevResult = actualIdx > 0 ? draws[actualIdx - 1] : null;
          const prevNumbers = prevResult ? prevResult.dezenas : [];
          
          const isClosingDraw = closedContests.has(r.concurso);
          const closedCyclesList = CyclesEngine.findClosedCycles(draws);
          const cycleIdx = closedCyclesList.findIndex(c => c.contest === r.concurso);

          // Get Retroactive ID for this draw
          const rowStatus = retroactiveStatus[r.concurso];
          const statsStatus = rowStatus?.stats || {};
          const messages = rowStatus?.messages || [];
          const isTemplateConfirmed = rowStatus?.templateConfirmed || false;

          // Helper to get card class
          const getCardClass = (key: string) => {
               const status = statsStatus[key];
               if (!status) return "bg-slate-50 border-slate-100 text-slate-800";
               if (status.confirmed) return "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 animate-pulse text-emerald-800 shadow-md";
               if (status.rare) return "bg-amber-50 border-amber-200 text-amber-700";
               if (status.rarissimo) return "bg-pink-50 border-pink-300 text-pink-700"; // RARÍSSIMO - Vinho/Rosa
               return "bg-slate-50 border-slate-100 text-slate-800";
          };
          
          const getIcon = (key: string) => {
              const status = statsStatus[key];
              if (!status) return null;
              
              return (
                <>
                    {status.confirmed && <AlertTriangle size={10} className="text-emerald-600 ml-1 inline-block" />}
                    {status.medal && <span className="text-base ml-1 inline-block leading-none" title="Ranking">{status.medal}</span>}
                </>
              );
          }
          
          // Helper para obter % do filtro (igual OverviewTab)
          const getPct = (key: string) => {
              const status = statsStatus[key];
              if (!status || !status.pct) return null;
              // Cor: verde para confirmado/normal, laranja para raro, rosa para raríssimo
              let colorClass = 'text-emerald-600';
              if (status.rarissimo) colorClass = 'text-pink-600';
              else if (status.rare) colorClass = 'text-amber-500';
              else if (status.confirmed) colorClass = 'text-emerald-600';
              return <span className={`text-[10px] font-bold ${colorClass}`}>{status.pct}%</span>;
          };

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

          // Linhas Vazias (6 linhas: 01-10, 11-20, 21-30, 31-40, 41-50, 51-60)
          const usedLines = new Set(r.dezenas.map(n => Math.floor((n-1)/10)));
          const emptyLines = 6 - usedLines.size;
          
          // Colunas Vazias (10 colunas: finais 0-9)
          const usedCols = new Set(r.dezenas.map(n => n % 10));
          const emptyCols = 10 - usedCols.size;
          
          // Quadrantes Vazios (4 quadrantes)
          const getQuadrant = (n: number) => {
              const row = Math.floor((n-1)/10);
              const col = (n-1) % 10;
              if (row < 3 && col < 5) return 0;
              if (row < 3 && col >= 5) return 1;
              if (row >= 3 && col < 5) return 2;
              return 3;
          };
          const usedQuads = new Set(r.dezenas.map(n => getQuadrant(n)));
          const emptyQuads = 4 - usedQuads.size;

          // Gap/Delay logic for Balls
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
              
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group hover:border-emerald-200 transition">
                {/* Header Info */}
                <div className="bg-slate-50 border-b border-slate-100 px-6 py-3 flex flex-col gap-3">
                   {/* Top Row: ID, Date, Template */}
                   <div className="flex justify-between items-center flex-wrap gap-4">
                       <div className="flex items-center gap-4">
                          <span className="bg-slate-900 text-white px-3 py-1 rounded text-xs font-black">#{r.concurso}</span>
                          <div className="flex flex-col">
                              <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest"><Calendar size={12} /> {r.data}</span>
                              <span className="text-[9px] font-black text-slate-500 uppercase mt-0.5">
                                  Template: <span className={`${isTemplateConfirmed ? 'text-emerald-600 font-black animate-pulse bg-emerald-100 px-1 rounded' : 'text-emerald-600'}`}>{templateName} {isTemplateConfirmed && <AlertTriangle size={8} className="inline" />}</span>
                              </span>
                          </div>
                       </div>
                   </div>

                   {/* Banner: Alerts (Middle) */}
                   {messages.length > 0 && (
                      <div className="w-full bg-emerald-50 border border-emerald-100 rounded-lg p-2">
                          <p className="text-[9px] font-black uppercase tracking-widest text-emerald-600 mb-1 flex items-center gap-1">
                              <CheckCircle2 size={10} /> Alertas Confirmados:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                              {messages.map((alert, i) => (
                                  <span key={i} className="px-2 py-0.5 bg-white border border-emerald-200 rounded text-[9px] font-bold text-emerald-700 shadow-sm">
                                      {alert}
                                  </span>
                              ))}
                          </div>
                      </div>
                   )}

                   {/* Bottom Row: Balls (Right aligned inside flow, or just block) */}
                   <div className="flex justify-end gap-1 mt-1">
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
                      {/* SOMA */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('sum')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Soma</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                              {sum} {getIcon('sum')}
                          </div>
                          {getPct('sum')}
                      </div>
                      {/* IMPARES */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('odds')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Ímpares</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {odds} {getIcon('odds')}
                          </div>
                          {getPct('odds')}
                      </div>
                      {/* PRIMOS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('primes')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Primos</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {primes} {getIcon('primes')}
                          </div>
                          {getPct('primes')}
                      </div>
                      {/* FIBONACCI */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('fibonacci')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Fibonacci</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {fib} {getIcon('fibonacci')}
                          </div>
                          {getPct('fibonacci')}
                      </div>
                      {/* MULT 3 */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('mult3')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Múlt. 3</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {mult3} {getIcon('mult3')}
                          </div>
                          {getPct('mult3')}
                      </div>
                      {/* MOLDURA */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('frame')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Moldura</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {frame} {getIcon('frame')}
                          </div>
                          {getPct('frame')}
                      </div>
                      {/* REPETIDOS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('repeated')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Repetidos</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {repeated} {getIcon('repeated')}
                          </div>
                          {getPct('repeated')}
                      </div>
                   </div>

                   <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
                      {/* ZEROS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('zeros')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Finais Zero</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {zeros} {getIcon('zeros')}
                          </div>
                          {getPct('zeros')}
                      </div>
                      {/* FINAIS IGUAIS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('sameEnding')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Finais Iguais</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {sameEnd} {getIcon('sameEnding')}
                          </div>
                          {getPct('sameEnding')}
                      </div>
                      {/* CONSECUTIVOS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('consecutive')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Consecutivos</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {consec} {getIcon('consecutive')}
                          </div>
                          {getPct('consecutive')}
                      </div>
                      {/* FORA (D10) */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('insideOutside')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Fora (D10)</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {outside} {getIcon('insideOutside')}
                          </div>
                          {getPct('insideOutside')}
                      </div>
                      {/* LINHAS VAZIAS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('emptyLines')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Lin. Vazias</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {emptyLines} {getIcon('emptyLines')}
                          </div>
                          {getPct('emptyLines')}
                      </div>
                      {/* COLUNAS VAZIAS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('emptyCols')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Col. Vazias</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {emptyCols} {getIcon('emptyCols')}
                          </div>
                          {getPct('emptyCols')}
                      </div>
                      {/* QUADRANTES VAZIOS */}
                      <div className={`p-2 rounded-lg border text-center ${getCardClass('emptyQuads')}`}>
                          <div className="text-[9px] font-bold opacity-70 uppercase">Quad. Vazios</div>
                          <div className="text-sm font-black flex items-center justify-center gap-1">
                               {emptyQuads} {getIcon('emptyQuads')}
                          </div>
                          {getPct('emptyQuads')}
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
