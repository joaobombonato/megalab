import React, { useMemo } from 'react';
import { Draw } from '../../types';
import { StatsEngine } from '../../core/stats';
import { AlertsEngine, PATTERN_CONFIGS } from '../../core/alerts';
import { DistributionEngine } from '../../core/distribution';
import { ZonesEngine } from '../../core/zones';
import { CyclesEngine } from '../../core/cycles';
import { ClusterEngine } from '../../core/clusters';
import { Trophy, TrendingUp, AlertTriangle, Calendar, CheckCircle2 } from 'lucide-react';
import { GlobalFunnelStats } from '../GlobalFunnelStats';
import { getMedal } from '../../utils/medals';
import { LabAnalysis } from '../LabAnalysis';

interface OverviewTabProps {
  draws: Draw[];
  analysis: any;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const OverviewTab: React.FC<OverviewTabProps> = ({ draws, analysis }) => {
  const lastDraw = draws[draws.length - 1];
  const previousDraw = draws[draws.length - 2];
  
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

  // --- RETROACTIVE ALERT VERIFICATION ---
  const { confirmedMessages, confirmedPatternKeys } = useMemo(() => {
      if (draws.length < 50) return { confirmedMessages: [], confirmedPatternKeys: new Set<string>() }; 
      
      // 1. Simulate "Past" (N-1)
      const pastDraws = draws.slice(0, -1);
      
      // -- Past Patterns & Cycles
      const pastPatternData = AlertsEngine.calculatePatternData(pastDraws);
      const cycleStartIdx = CyclesEngine.getCycleStartIdx(pastDraws);
      const closedCycles = CyclesEngine.findClosedCycles(pastDraws);
      const cycleStats = CyclesEngine.calculateCycleStats(closedCycles);
      const missingInCycle = CyclesEngine.getMissingInCycle(pastDraws);
      const cycleFailuresFn = () => closedCycles;
      const zoneFailures = DistributionEngine.calculateZoneFailures(pastDraws, cycleStartIdx, cycleFailuresFn);
      const pastAlerts = AlertsEngine.consolidateAlerts(pastDraws, pastPatternData, zoneFailures, cycleStats, missingInCycle);

      // -- Past Atomic Patterns
      const pastAtomic = StatsEngine.analyzeAtomicPatterns(pastDraws);
      
      // -- Past Clusters
      const pastClusters = ClusterEngine.analyzeAllClusters(pastDraws);
      
      // -- Past Templates
      const pastRecurrence = StatsEngine.calculateRecurrenceStats(pastDraws);
      const pastTemplates = pastRecurrence.templates;

      // 2. Check Verification
      const messages: string[] = [];
      const confirmedKeys = new Set<string>();
      const currentNumbers = lastDraw.dezenas;

      // --- CHECK PATTERN ALERTS ---
      pastAlerts.forEach(alert => {
          if (alert.type === 'pattern') {
              const configEntry = Object.entries(PATTERN_CONFIGS).find(([_, c]) => c.name === alert.category);
              if (configEntry) {
                  const [key, config] = configEntry;
                  const actualVal = config.getValue(lastDraw, draws.length - 1, draws);
                  const pastData = pastPatternData[key];
                  if (pastData) {
                       const delayedItems = [...pastData.recommended, ...pastData.extra].filter(v => {
                           const d = pastData.delays[v];
                           const a = parseFloat(pastData.avgIntervals[v]);
                           return !isNaN(a) && d > a;
                       });
                       if (delayedItems.includes(actualVal)) {
                           // Map to card keys
                           if (key === 'odds') confirmedKeys.add('odds'); 
                           else if (key === 'sameEnding') confirmedKeys.add('sameEnding');
                           else confirmedKeys.add(key);
                       }
                  }
              }
          }
          else if (alert.type === 'cycle') {
              const cameMissing = currentNumbers.filter(n => missingInCycle.includes(n));
              if (cameMissing.length > 0) {
                 messages.push(`🎯 Ciclo: Vieram ${cameMissing.length} números do ciclo (${cameMissing.join(', ')})`);
              }
          }
      });

      // --- CHECK ATOMIC ALERTS (Complex Patterns) ---
      const delayedAtomic = pastAtomic.filter((s: any) => s.currentDelay > s.avgInterval && s.frequency < 20); 
      delayedAtomic.forEach((stat: any) => {
           const [qtd, delay] = stat.key.split('_de_').map(Number);
           const targetDrawIndex = (draws.length - 1) - delay; 
           if (targetDrawIndex >= 0) {
               const targetDraw = draws[targetDrawIndex];
               const hits = currentNumbers.filter(n => targetDraw.dezenas.includes(n)).length;
               if (hits === qtd) {
                   messages.push(`🎯 Padrão Simples: ${qtd} nºs de ${delay} atrás (Estava atrasado)`);
               }
           }
      });

      // --- CHECK CLUSTER ALERTS (Complex Patterns) ---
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
                       messages.push(`🎯 ${typeName}: ${numStr} (Estava atrasado & forte)`);
                   }
               }
          });
      }
      
      if (pastClusters) {
         checkClusterType(pastClusters.individuals || [], "Dezena");
         checkClusterType(pastClusters.pairs || [], "Dupla");
         checkClusterType(pastClusters.trios || [], "Trinca");
         checkClusterType((pastClusters.quadras || []).filter((q:any)=>q.count>=2), "Quadra");
         checkClusterType(pastClusters.specificRepeats || [], "Repetição", 50, (nums) => nums.every(n => previousDraw.dezenas.includes(n)));
         checkClusterType((pastClusters.seq2 || []).filter((s:any)=>s.count>=15), "Seq. D2");
         checkClusterType(pastClusters.seq3 || [], "Seq. D3");
      }

      // --- CHECK TEMPLATE ALERTS (Complex Patterns) ---
      const templateAlerts = pastTemplates
          .filter((t: any) => 
              t.count >= 3 &&
              t.currentDelay > t.expectedInterval &&
              t.avgRealSpacing > 0 &&
              t.currentDelay > t.avgRealSpacing &&
              t.confidence >= 40
          );
          
      const currentDelayPattern = currentNumbers.map(n => {
            const pDraws = pastDraws; 
            for (let i = pDraws.length - 1; i >= Math.max(0, pDraws.length - 10); i--) {
                 if (pDraws[i].dezenas.includes(n)) return pDraws.length - 1 - i + 1;
            }
            return 0; 
      });
      const currentTemplateName = StatsEngine.identifyTemplate(currentDelayPattern);
      
      const matchedTemplate = templateAlerts.find((t: any) => t.name === currentTemplateName);
      if (matchedTemplate) {
           messages.push(`🎯 Template: "${currentTemplateName}" (Estava atrasado)`);
      }

      return { confirmedMessages: messages, confirmedPatternKeys: confirmedKeys };
  }, [draws]);

  // Calculations for Last Game Card
  const lastGameStats = useMemo(() => {
    if (!lastDraw || !previousDraw || !analysis) return null;

    const nums = [...lastDraw.dezenas].sort((a,b) => a-b);
    const last10 = draws.slice(-11, -1); // Last 10 BEFORE current
    const numbersInLast10 = new Set<number>();
    last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));

    // Basic Stats
    const sum = nums.reduce((a,b) => a+b, 0);
    const pares = nums.filter(n => n % 2 === 0).length;
    const impares = 6 - pares;
    const primes = nums.filter(n => PRIMES.includes(n)).length;
    const fib = nums.filter(n => FIBONACCI.includes(n)).length;
    const mult3 = nums.filter(n => MULT3.includes(n)).length;
    const frame = nums.filter(n => FRAME.includes(n)).length;
    const repeated = nums.filter(n => previousDraw.dezenas.includes(n)).length;
    const inside = nums.filter(n => numbersInLast10.has(n)).length;
    const outside = 6 - inside;
    const zeros = nums.filter(n => n % 10 === 0).length;
    const endings: Record<number, number> = {};
    nums.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
    const sameEnd = Object.values(endings).filter(c => c >= 2).length;
    let consec = 0;
    for (let i = 1; i < nums.length; i++) {
        if (nums[i] - nums[i-1] === 1) consec++;
    }

    // Linhas Vazias (6 linhas: 01-10, 11-20, 21-30, 31-40, 41-50, 51-60)
    const usedLines = new Set(nums.map(n => Math.floor((n-1)/10)));
    const emptyLines = 6 - usedLines.size;
    
    // Colunas Vazias (10 colunas: finais 0-9)
    const usedCols = new Set(nums.map(n => n % 10));
    const emptyCols = 10 - usedCols.size;
    
    // Quadrantes Vazios (4 quadrantes)
    const getQuadrant = (n: number) => {
        const rowQ = Math.floor((n-1)/10);
        const colQ = (n-1) % 10;
        if (rowQ < 3 && colQ < 5) return 0;
        if (rowQ < 3 && colQ >= 5) return 1;
        if (rowQ >= 3 && colQ < 5) return 2;
        return 3;
    };
    const usedQuads = new Set(nums.map(n => getQuadrant(n)));
    const emptyQuads = 4 - usedQuads.size;

    const zoneCountsArr = Array(7).fill(0);
    nums.forEach(n => {
        if (n >= 1 && n <= 9) zoneCountsArr[0]++;
        else if (n >= 10 && n <= 19) zoneCountsArr[1]++;
        else if (n >= 20 && n <= 29) zoneCountsArr[2]++;
        else if (n >= 30 && n <= 39) zoneCountsArr[3]++;
        else if (n >= 40 && n <= 49) zoneCountsArr[4]++;
        else if (n >= 50 && n <= 59) zoneCountsArr[5]++;
        else if (n === 60) zoneCountsArr[6]++;
    });
    const zonesStr = zoneCountsArr.join('-');

    const delayPattern = nums.map(n => {
        const prevDraws = draws.slice(0, -1);
        for (let i = prevDraws.length - 1; i >= Math.max(0, prevDraws.length - 10); i--) {
             if (prevDraws[i].dezenas.includes(n)) return prevDraws.length - 1 - i + 1;
        }
        return 0; 
    });
    const templateName = StatsEngine.identifyTemplate(delayPattern);

    // Helpers for Analysis Lookup
    const getAnalysis = (key: string, val: number | string) => {
        if (!analysis.patternData || !analysis.patternData[key]) return { pct: '0.0', alert: false, confirmed: false, medal: null };
        const data = analysis.patternData[key];
        
        // Normalize val for Sum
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
        const total = draws.length;
        const pct = ((count / total) * 100).toFixed(1);

        // Check se valor está em recommended, extra, ou nenhum (rarissimo)
        const valToCheck = key === 'sum' ? normVal : val;
        const inRecommended = data.recommended && data.recommended.includes(valToCheck);
        const inExtra = data.extra && data.extra.includes(valToCheck);
        
        const isRare = inExtra && !inRecommended;
        const isRarissimo = !inRecommended && !inExtra; // Fora de recomendados e extras
        const isConfirmed = confirmedPatternKeys.has(key);
        
        // Medal Logic
        // For sum, pass raw number. For others, pass val.
        const queryVal = key === 'sum' ? Number(val) : val;
        const medal = getMedal(key, queryVal, analysis);
        
        return { pct, alert: isRare, rarissimo: isRarissimo, confirmed: isConfirmed, medal };
    }

    const statsList = [
        { label: 'Soma', value: sum, ...getAnalysis('sum', sum) },
        { label: 'Pares', value: pares, pct: '-', alert: false, confirmed: false, medal: null },
        { label: 'Ímpares', value: impares, ...getAnalysis('odds', impares) }, 
        { label: 'Primos', value: primes, ...getAnalysis('primes', primes) },
        { label: 'Fibonacci', value: fib, ...getAnalysis('fibonacci', fib) },
        { label: 'Múlt. 3', value: mult3, ...getAnalysis('mult3', mult3) },
        { label: 'Moldura', value: frame, ...getAnalysis('frame', frame) },
        { label: 'Repetidos', value: repeated, ...getAnalysis('repeated', repeated) },
        { label: 'Finais Zero', value: zeros, ...getAnalysis('zeros', zeros) },
        { label: 'Finais Iguais', value: sameEnd, ...getAnalysis('sameEnding', sameEnd) },
        { label: 'Consecutivos', value: consec, ...getAnalysis('consecutive', consec) },
        { label: 'Dentro (d10)', value: inside, pct: '-', alert: false, confirmed: false, medal: null },
        { label: 'Fora (d10)', value: outside, ...getAnalysis('insideOutside', outside) }, 
        { label: 'Lin. Vazias', value: emptyLines, ...getAnalysis('emptyLines', emptyLines) },
        { label: 'Col. Vazias', value: emptyCols, ...getAnalysis('emptyCols', emptyCols) },
        { label: 'Quad. Vazios', value: emptyQuads, ...getAnalysis('emptyQuads', emptyQuads) },
    ];

    // Calcular tier do padrão de zonas atual
    const zonePatterns = ZonesEngine.analyzeZonePatterns(draws);
    const currentZonePattern = zonePatterns.find((p: any) => {
       // Comparar padrão formatado
       const pZones = p.pattern.split(', ');
       const currentZones: string[] = [];
       if (zoneCountsArr[0] > 0) currentZones.push('01-09');
       if (zoneCountsArr[1] > 0) currentZones.push('10-19');
       if (zoneCountsArr[2] > 0) currentZones.push('20-29');
       if (zoneCountsArr[3] > 0) currentZones.push('30-39');
       if (zoneCountsArr[4] > 0) currentZones.push('40-49');
       if (zoneCountsArr[5] > 0) currentZones.push('50-59');
       if (zoneCountsArr[6] > 0) currentZones.push('60');
       return pZones.join(', ') === currentZones.join(', ');
    });
    
    // Calcular tier do padrão de zonas (por posição)
    let zoneTier = 'Raro';
    let zoneAlert = false;
    if (zonePatterns && zonePatterns.length > 0) {
       const sorted = [...zonePatterns].sort((a: any, b: any) => b.count - a.count);
       let cumPct = 0;
       sorted.forEach((p: any, idx: number) => {
          const pct = (p.count / draws.length) * 100;
          cumPct += pct;
          if (currentZonePattern && p.pattern === currentZonePattern.pattern) {
             zoneTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
             // Alerta só para Ouro atrasado
             const everyX = Math.round(draws.length / p.count);
             zoneAlert = zoneTier === 'Ouro' && currentZonePattern.currentDelay > everyX;
          }
       });
    }
    
    // Formatação melhorada de Zonas (Z1, Z2...)
    const zonesFmt = zoneCountsArr.map((cnt, i) => 
       cnt > 0 ? `Z${i === 6 ? '60' : i + 1}-${cnt}` : null
    ).filter(Boolean).join(', ');

    // Calcular tier e alerta de Quadrantes
    const quadRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);
    const currentQuadPattern = DistributionEngine.getQuadrantGabarito(nums);
    let quadTier = 'Raro';
    let quadAlert = false;
    if (quadRanking && quadRanking.length > 0) {
       let cumPct = 0;
       quadRanking.forEach((r: any) => {
          const pct = parseFloat(r.freq);
          cumPct += pct;
          if (r.name === currentQuadPattern) {
             quadTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
             // Alerta para Ouro+Prata atrasados
             const everyX = draws.length / r.count;
             quadAlert = (quadTier === 'Ouro' || quadTier === 'Prata') && r.currentDelay > everyX;
          }
       });
    }
    
    // Formatação de Quadrantes (Q1-X, Q2-X...)  
    const quadFmt = currentQuadPattern.split('-').map((cnt: string, i: number) => `Q${i + 1}-${cnt}`).join(', ');

    // Calcular gabarito de Linhas
    const currentRowPattern = DistributionEngine.getRowGabarito(nums);
    const rowRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getRowGabarito);
    let rowTier = 'Raro';
    if (rowRanking && rowRanking.length > 0) {
       let cumPct = 0;
       rowRanking.forEach((r: any) => {
          const pct = parseFloat(r.freq);
          cumPct += pct;
          if (r.name === currentRowPattern) {
             rowTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
          }
       });
    }
    const rowParts = currentRowPattern.includes('-') ? currentRowPattern.split('-') : currentRowPattern.split('');
    const rowFmt = rowParts.map((cnt: string, i: number) => `L${i + 1}-${cnt}`).join(', ');

    // Calcular gabarito de Colunas
    const currentColPattern = DistributionEngine.getColumnGabarito(nums);
    const colRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getColumnGabarito);
    let colTier = 'Raro';
    if (colRanking && colRanking.length > 0) {
       let cumPct = 0;
       colRanking.forEach((r: any) => {
          const pct = parseFloat(r.freq);
          cumPct += pct;
          if (r.name === currentColPattern) {
             colTier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : cumPct <= 90 ? 'Bronze' : 'Raro';
          }
       });
    }
    const colFmt = currentColPattern.split('-').map((cnt: string, i: number) => `C${i + 1}-${cnt}`).join(', ');

    const detailedStats = [
        { label: 'Zonas', value: zonesFmt, tier: zoneTier, alert: zoneAlert, fullWidth: true },
        { label: 'Linhas', value: rowFmt, tier: rowTier, alert: false, fullWidth: true },
        { label: 'Colunas', value: colFmt, tier: colTier, alert: false, fullWidth: true },
        { label: 'Quadrantes', value: quadFmt, tier: quadTier, alert: quadAlert, fullWidth: true },
        { label: 'Template', value: templateName, fullWidth: true },
    ];

    return { nums, previousDezenas: previousDraw.dezenas, numbersInLast10, statsList, detailedStats };

  }, [draws, lastDraw, previousDraw, analysis, confirmedPatternKeys]);
  
  const getBallStyle = (num: number, prevDezenas: number[], insideSet: Set<number>) => {
      if (prevDezenas.includes(num)) return 'bg-purple-600 text-white shadow-purple-500/30 ring-2 ring-purple-200';
      if (insideSet.has(num)) return 'bg-emerald-500 text-white shadow-emerald-500/30 ring-2 ring-emerald-200';
      return 'bg-red-500 text-white shadow-red-500/30 ring-2 ring-red-200';
  };

  if (!overviewStats || !lastDraw || !lastGameStats) return null;

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Enhanced Last Game Card */}
      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
                <div>
                   <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest mb-1">
                      <Calendar size={14} /> {lastDraw.data}
                   </div>
                   <h2 className="text-3xl font-black text-white">Concurso <span className="text-emerald-400">#{lastDraw.concurso}</span></h2>
                </div>
                
                {/* Balls */}
                <div className="flex gap-3 scale-90 md:scale-100 origin-left">
                   {lastGameStats.nums.map(n => (
                       <div key={n} className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-black shadow-lg ${getBallStyle(n, lastGameStats.previousDezenas, lastGameStats.numbersInLast10)}`}>
                           {String(n).padStart(2, '0')}
                       </div>
                   ))}
                </div>
            </div>
        </div>

        {/* Confirmed Alerts Banner (Complex Only) */}
        {confirmedMessages.length > 0 && (
            <div className="bg-emerald-50 border-b border-emerald-100 px-6 py-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-2 flex items-center gap-2">
                    <CheckCircle2 size={12} /> Alertas Anteriores Confirmados:
                </p>
                <div className="flex flex-wrap gap-2">
                    {confirmedMessages.map((alert, i) => (
                        <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-emerald-200 rounded-lg text-[10px] font-bold text-emerald-700 shadow-sm">
                            {alert}
                        </span>
                    ))}
                </div>
            </div>
        )}

        {/* Stats Grid */}
        <div className="p-6 bg-slate-50">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-3">
                {lastGameStats.statsList.map((stat, i) => {
                    const isConfirmed = stat.confirmed;
                    const isRare = stat.alert;
                    const isRarissimo = stat.rarissimo;
                    
                    let cardClass = "bg-white border-slate-100";
                    let textClass = "text-slate-800";
                    
                    if (isConfirmed) {
                         // Confirmed: Pulse + Green Highlight + Triangle
                         cardClass = "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 animate-pulse shadow-md";
                         textClass = "text-emerald-800";
                    } else if (isRare) {
                         // Rare: Just Orange/Amber text and border.
                         cardClass = "bg-amber-50 border-amber-200 shadow-sm";
                         textClass = "text-amber-600";
                    } else if (isRarissimo) {
                         // Raríssimo: Pink/Wine color
                         cardClass = "bg-pink-50 border-pink-300 shadow-sm";
                         textClass = "text-pink-700";
                    }

                    return (
                        <div key={i} className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center transition ${cardClass}`}>
                            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">{stat.label}</span>
                            <div className="flex items-center gap-1">
                                <span className={`text-lg font-black ${textClass}`}>
                                    {stat.value}
                                </span>
                                {/* Show Triangle ONLY if Confirmed */}
                                {isConfirmed && <AlertTriangle size={12} className="text-emerald-600" />}
                                {/* Show Medal if available */}
                                {stat.medal && <span className="text-xl ml-1" title="Ranking de Frequência">{stat.medal}</span>}
                            </div>
                            {stat.pct !== '-' && (
                            <span className={`text-[10px] font-bold ${isConfirmed ? 'text-emerald-600' : (isRarissimo ? 'text-pink-600' : (isRare ? 'text-amber-500' : 'text-emerald-600'))}`}>
                                {stat.pct}%
                            </span>
                            )}
                        </div>
                    );
                })}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                 {lastGameStats.detailedStats.map((stat: any, i: number) => {
                     // Determinar estilo do card baseado no tier e alerta
                     const isRaro = stat.tier === 'Raro';
                     const isRarissimo = stat.tier === 'Raríssimo';
                     const cardClass = stat.alert 
                         ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-200' 
                         : isRarissimo 
                             ? 'bg-pink-50 border-pink-300' 
                             : isRaro 
                                 ? 'bg-amber-50 border-amber-200' 
                                 : 'bg-white border-slate-200';
                     
                     return (
                         <div key={i} className={`border p-3 rounded-xl flex flex-col justify-center items-center text-center shadow-sm ${cardClass}`}>
                             <div className="flex items-center gap-2 mb-1">
                                 <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{stat.label}</span>
                                 {/* Badge só para Ouro/Prata/Bronze */}
                                 {stat.tier && !isRaro && !isRarissimo && (
                                     <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded ${
                                         stat.tier === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                         stat.tier === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                         'bg-orange-400 text-white'
                                     }`}>{stat.tier}</span>
                                 )}
                                 {stat.alert && <AlertTriangle size={12} className="text-amber-500 animate-pulse" />}
                             </div>
                             <span className="text-sm font-black text-slate-800 break-all">{stat.value}</span>
                         </div>
                     );
                 })}
            </div>
            
            <div className="flex flex-wrap justify-center gap-4 mt-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Dentro (d10)</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Fora (d10)</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-purple-600"></span> Repetida</span>
                <span className="flex items-center gap-1.5 ml-4 text-amber-600"><span className="w-2 h-2 border border-amber-500 rounded-sm"></span> Alerta Raro</span>
                <span className="flex items-center gap-1.5 text-pink-600"><span className="w-2 h-2 border border-pink-400 rounded-sm"></span> Alerta Raríssimo</span>
                <span className="flex items-center gap-1.5 text-emerald-700"><AlertTriangle size={12} className="text-emerald-500 animate-pulse" /> Alerta Confirmado</span>
            </div>
        </div>
      </div>

      {/* Legacy Quick Stats Grid (Preserved) */}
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

      {/* Probability Funnel */}
      <div>
         <GlobalFunnelStats draws={draws} />
      </div>

      {/* Lab Analysis - Trade-off de todos os valores raros */}
      <div>
         <LabAnalysis draws={draws} />
      </div>

    </div>
  );
};
