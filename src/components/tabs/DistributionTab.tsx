import React, { useState, useMemo } from 'react';
import { Draw } from '../../types';
import { ZonesEngine } from '../../core/zones';
import { DistributionEngine } from '../../core/distribution';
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
  const [zonePatternFilter, setZonePatternFilter] = React.useState('ouro');
  const [year, setYear] = useState<number>(0);
  const [month, setMonth] = useState<number>(0);
  const [day, setDay] = useState<number>(0);
  
  // Novos estados para filtros de Gabaritos
  const [rowGabaritoFilter, setRowGabaritoFilter] = useState('ouro');
  const [colGabaritoFilter, setColGabaritoFilter] = useState('ouro');
  const [quadGabaritoFilter, setQuadGabaritoFilter] = useState('ouro');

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

  const ioStats = analysis?.patternData?.insideOutside;

  const years = useMemo(() => [...new Set(draws.map(d => parseDate(d.data).getFullYear()))].sort((a,b) => b-a), [draws]);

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

  // New Zone Analysis Calcs
  const { zonePatterns, zoneTrends, zoneFailureStats } = useMemo(() => {
      // Use filteredDraws for interactive analysis, or base draws if user wants global hist
      // Usually "History Analysis" implies full history or at least significant sample.
      // Let's use draws for strict historical stats (Failures) but filteredDraws could be used for trends if filter is applied.
      // For consistency with other tabs, using 'filteredDraws' usually reflects user intent (last 100 etc).
      // However, "Historical Failures" needs deep history to find MAX. 
      // Compromise: Trends uses filtered range (Recency), Failures uses FULL history (Global records).
      
      return {
          zonePatterns: ZonesEngine.analyzeZonePatterns(draws), // Patterns over full history usually better to identify "common" ones
          zoneTrends: ZonesEngine.analyzeZoneTrends(draws), // Trends needs strict chronological order, full draws is safest
          zoneFailureStats: ZonesEngine.analyzeZoneFailures(draws) // Global records
      };
  }, [draws]);

  // Enhanced Zone Patterns logic with Tiers (NOVA LÓGICA: por posição no ranking)
  const enhancedZonePatterns = React.useMemo(() => {
    if (!zonePatterns) return [];
    
    // Ordenar por frequência e classificar por posição (cobertura acumulada)
    const sorted = [...zonePatterns].sort((a, b) => b.count - a.count);
    let cumPct = 0;
    
    const classified = sorted.map((p, idx) => {
        const pct = (p.count / draws.length) * 100;
        cumPct += pct;
        const everyX = Math.round(draws.length / p.count);
        
        // Classificação por posição: ~40% Ouro, ~70% O+P, ~90% O+P+B
        let classification = 'Raríssimo';
        if (cumPct <= 40) classification = 'Ouro';
        else if (cumPct <= 70) classification = 'Prata';
        else if (cumPct <= 90) classification = 'Bronze';
        else if (cumPct <= 98) classification = 'Raro';
        
        return {
            ...p,
            pct: pct.toFixed(2),
            everyX,
            classification,
            rank: idx + 1
        };
    });

    // Filter based on state
    switch (zonePatternFilter) {
      case 'ouro': return classified.filter(p => p.classification === 'Ouro');
      case 'prata': return classified.filter(p => p.classification === 'Prata');
      case 'bronze': return classified.filter(p => p.classification === 'Bronze');
      case 'raro': return classified.filter(p => p.classification === 'Raro');
      case 'rarissimo': return classified.filter(p => p.classification === 'Raríssimo');
      case 'atrasados': 
        return classified
            .filter(p => p.currentDelay > p.everyX)
            .sort((a, b) => (b.currentDelay - b.everyX) - (a.currentDelay - a.everyX));
      default: return classified.filter(p => p.classification === 'Ouro');
    }
  }, [zonePatterns, zonePatternFilter, draws.length]);

  // --- NOVOS RANKINGS DE GABARITOS (LINHAS, COLUNAS, QUADRANTES) ---

  // 1. Ranking de Gabarito de Linhas (6 dígitos) - 5 tiers (NOVA LÓGICA: por posição)
  const enhancedRowRankings = useMemo(() => {
    const rawRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getRowGabarito);
    // Já vem ordenado por frequência
    let cumPct = 0;
    return rawRanking.map((r, idx) => {
      const pctValue = parseFloat(r.freq);
      cumPct += pctValue;
      
      let classification = 'Raríssimo';
      if (cumPct <= 40) classification = 'Ouro';
      else if (cumPct <= 70) classification = 'Prata';
      else if (cumPct <= 90) classification = 'Bronze';
      else if (cumPct <= 98) classification = 'Raro';
      
      return { ...r, classification, rank: idx + 1 };
    });
  }, [draws]);

  // 2. Ranking de Gabarito de Colunas (Finais) - 5 tiers (NOVA LÓGICA: por posição)
  const enhancedColRankings = useMemo(() => {
    const rawRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getColumnGabarito);
    let cumPct = 0;
    return rawRanking.map((r, idx) => {
      const pctValue = parseFloat(r.freq);
      cumPct += pctValue;
      
      let classification = 'Raríssimo';
      if (cumPct <= 40) classification = 'Ouro';
      else if (cumPct <= 70) classification = 'Prata';
      else if (cumPct <= 90) classification = 'Bronze';
      else if (cumPct <= 98) classification = 'Raro';
      
      return { ...r, classification, rank: idx + 1 };
    });
  }, [draws]);

  // 3. Ranking de Gabarito de Quadrantes (Combinações) - (NOVA LÓGICA: por posição)
  const enhancedQuadRankings = useMemo(() => {
    const rawRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);
    let cumPct = 0;
    return rawRanking.map((r, idx) => {
      const pctValue = parseFloat(r.freq);
      cumPct += pctValue;
      
      let classification = 'Raríssimo';
      if (cumPct <= 40) classification = 'Ouro';
      else if (cumPct <= 70) classification = 'Prata';
      else if (cumPct <= 90) classification = 'Bronze';
      else if (cumPct <= 98) classification = 'Raro';
      
      return { ...r, classification, rank: idx + 1 };
    });
  }, [draws]);

  // Helper para filtrar rankings por classificação ou atraso
  const getFilteredRanking = (ranking: any[], filter: string) => {
    if (filter === 'atrasados') {
        return ranking.filter(r => {
            const everyX = draws.length / r.count;
            return r.currentDelay > everyX;
        });
    }
    return ranking.filter(r => r.classification.toLowerCase() === filter.toLowerCase());
  };

  // Estatísticas por tier para cada ranking (NOVA LÓGICA: por posição)
  const zoneFilterStats = React.useMemo(() => {
     const ranking = zonePatterns || [];
     if (ranking.length === 0) {
       return { ouro: { count: 0, sumFreq: 0, pct: '0' }, prata: { count: 0, sumFreq: 0, pct: '0' }, bronze: { count: 0, sumFreq: 0, pct: '0' }, raro: { count: 0, sumFreq: 0, pct: '0' }, rarissimo: { count: 0, sumFreq: 0, pct: '0' }, atrasados: { count: 0, pct: '0', sumFreq: 0 } };
     }
     
     // Ordenar por frequência e classificar por posição (cobertura acumulada)
     const sorted = [...ranking].sort((a, b) => b.count - a.count);
     let cumPct = 0;
     const tierCounts = { ouro: 0, prata: 0, bronze: 0, raro: 0, rarissimo: 0 };
     const tierSums = { ouro: 0, prata: 0, bronze: 0, raro: 0, rarissimo: 0 };
     
     sorted.forEach(p => {
       const pct = (p.count / draws.length) * 100;
       cumPct += pct;
       
       let tier: 'ouro' | 'prata' | 'bronze' | 'raro' | 'rarissimo' = 'rarissimo';
       if (cumPct <= 40) tier = 'ouro';
       else if (cumPct <= 70) tier = 'prata';
       else if (cumPct <= 90) tier = 'bronze';
       else if (cumPct <= 98) tier = 'raro';
       
       tierCounts[tier]++;
       tierSums[tier] += p.count;
     });

     const atrasadosCount = ranking.filter(p => {
        const everyX = draws.length / p.count;
        return p.currentDelay > everyX;
     }).length;

     return {
        ouro: { count: tierCounts.ouro, sumFreq: tierSums.ouro, pct: ((tierSums.ouro / draws.length) * 100).toFixed(1) },
        prata: { count: tierCounts.prata, sumFreq: tierSums.prata, pct: ((tierSums.prata / draws.length) * 100).toFixed(1) },
        bronze: { count: tierCounts.bronze, sumFreq: tierSums.bronze, pct: ((tierSums.bronze / draws.length) * 100).toFixed(1) },
        raro: { count: tierCounts.raro, sumFreq: tierSums.raro, pct: ((tierSums.raro / draws.length) * 100).toFixed(1) },
        rarissimo: { count: tierCounts.rarissimo, sumFreq: tierSums.rarissimo, pct: ((tierSums.rarissimo / draws.length) * 100).toFixed(1) },
        atrasados: { count: atrasadosCount, pct: '0', sumFreq: 0 }
     };
  }, [zonePatterns, draws.length]);

  // Estatísticas para Gabaritos de Linhas
  const rowFilterStats = React.useMemo(() => {
    const calcTierStats = (tier: string) => {
      const filtered = enhancedRowRankings.filter(r => r.classification === tier);
      const sumFreq = filtered.reduce((acc, r) => acc + r.count, 0);
      return {
        count: filtered.length,
        sumFreq,
        pct: ((sumFreq / draws.length) * 100).toFixed(1)
      };
    };
    
    const atrasadosCount = enhancedRowRankings.filter(r => {
        const everyX = draws.length / r.count;
        return r.currentDelay > everyX;
    }).length;

    return {
      ouro: calcTierStats('Ouro'),
      prata: calcTierStats('Prata'),
      bronze: calcTierStats('Bronze'),
      raro: calcTierStats('Raro'),
      rarissimo: calcTierStats('Raríssimo'),
      atrasados: { count: atrasadosCount, pct: '0', sumFreq: 0 }
    };
  }, [enhancedRowRankings, draws.length]);

  // Estatísticas para Gabaritos de Colunas
  const colFilterStats = React.useMemo(() => {
    const calcTierStats = (tier: string) => {
      const filtered = enhancedColRankings.filter(r => r.classification === tier);
      const sumFreq = filtered.reduce((acc, r) => acc + r.count, 0);
      return {
        count: filtered.length,
        sumFreq,
        pct: ((sumFreq / draws.length) * 100).toFixed(1)
      };
    };

    const atrasadosCount = enhancedColRankings.filter(r => {
        const everyX = draws.length / r.count;
        return r.currentDelay > everyX;
    }).length;

    return {
      ouro: calcTierStats('Ouro'),
      prata: calcTierStats('Prata'),
      bronze: calcTierStats('Bronze'),
      raro: calcTierStats('Raro'),
      rarissimo: calcTierStats('Raríssimo'),
      atrasados: { count: atrasadosCount, pct: '0', sumFreq: 0 }
    };
  }, [enhancedColRankings, draws.length]);

  // Estatísticas para Gabaritos de Quadrantes
  const quadFilterStats = React.useMemo(() => {
    const calcTierStats = (tier: string) => {
      const filtered = enhancedQuadRankings.filter(r => r.classification === tier);
      const sumFreq = filtered.reduce((acc, r) => acc + r.count, 0);
      return {
        count: filtered.length,
        sumFreq,
        pct: ((sumFreq / draws.length) * 100).toFixed(1)
      };
    };

    const atrasadosCount = enhancedQuadRankings.filter(r => {
        const everyX = draws.length / r.count;
        return r.currentDelay > everyX;
    }).length;

    return {
      ouro: calcTierStats('Ouro'),
      prata: calcTierStats('Prata'),
      bronze: calcTierStats('Bronze'),
      raro: calcTierStats('Raro'),
      rarissimo: calcTierStats('Raríssimo'),
      atrasados: { count: atrasadosCount, pct: '0', sumFreq: 0 }
    };
  }, [enhancedQuadRankings, draws.length]);

  // Cálculo de combinações únicas de PRESENÇA de zonas (para viabilidade)
  const uniqueZoneCombinations = React.useMemo(() => {
    const combinations = new Set<string>();
    draws.forEach(d => {
      // Marcar quais zonas têm pelo menos 1 número
      const zonePresence = [false, false, false, false, false, false];
      d.dezenas.forEach(n => {
        const zoneIdx = Math.floor((n - 1) / 10);
        if (zoneIdx >= 0 && zoneIdx < 6) zonePresence[zoneIdx] = true;
      });
      // Criar chave binária (ex: "101101" = zonas 0,2,3,5 presentes)
      const key = zonePresence.map(p => p ? '1' : '0').join('');
      combinations.add(key);
    });
    return combinations.size;
  }, [draws]);

  // Funções auxiliares para formatar gabaritos (apenas visual, não afeta lógica)
  const formatRowGabarito = (pattern: string) => {
    // "211200" -> "L1-2, L2-1, L3-1, L4-2, L5-0, L6-0"
    return pattern.split('').map((count, idx) => `L${idx + 1}-${count}`).join(', ');
  };

  const formatColGabarito = (pattern: string) => {
    // "1-0-2-1-0-1-0-0-1-0" -> "C1-1, C2-0, C3-2..."
    return pattern.split('-').map((count, idx) => `C${idx + 1}-${count}`).join(', ');
  };

  const formatQuadGabarito = (pattern: string) => {
    // "2-1-2-1" -> "Q1-2, Q2-1, Q3-2, Q4-1"
    return pattern.split('-').map((count, idx) => `Q${idx + 1}-${count}`).join(', ');
  };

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

      {/* MAPA DE CALOR DOS QUADRANTES - Movido para cá */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3 mb-6">
              <LayoutGrid size={24} className="text-amber-600" /> Mapa de Calor: Quadrantes do Volante
          </h3>
          <div className="grid grid-cols-2 gap-4">
              {/* Grid Visual 6x10 com Quadrantes */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="grid grid-cols-10 gap-0.5" style={{ aspectRatio: '10/6' }}>
                      {Array.from({ length: 60 }, (_, i) => {
                          const num = i + 1;
                          const count = filteredDraws.reduce((acc, d) => acc + (d.dezenas.includes(num) ? 1 : 0), 0);
                          const maxCount = Math.max(...Array.from({ length: 60 }, (_, j) => 
                              filteredDraws.reduce((acc, d) => acc + (d.dezenas.includes(j + 1) ? 1 : 0), 0)
                          )) || 1;
                          const intensity = count / maxCount;
                          
                          // Determinar quadrante para borda
                          const row = Math.floor(i / 10);
                          const col = i % 10;
                          const borderRight = col === 4 && row < 6;
                          const borderBottom = row === 2;
                          
                          return (
                              <div 
                                  key={num}
                                  className={`flex items-center justify-center text-[8px] font-bold rounded-sm transition-all hover:scale-110 hover:z-10 ${
                                      borderRight ? 'border-r-2 border-amber-400' : ''
                                  } ${borderBottom ? 'border-b-2 border-amber-400' : ''}`}
                                  style={{
                                      backgroundColor: `rgba(245, 158, 11, ${0.1 + intensity * 0.8})`,
                                      color: intensity > 0.5 ? 'white' : 'rgb(71, 85, 105)'
                                  }}
                                  title={`${num}: ${count}x (${((count / (filteredDraws.length || 1)) * 100).toFixed(1)}%)`}
                              >
                                  {num.toString().padStart(2, '0')}
                              </div>
                          );
                      })}
                  </div>
                  <div className="flex justify-center gap-4 mt-4 text-[9px] font-bold text-slate-500">
                      <span className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: 'rgba(245, 158, 11, 0.2)' }}></div> Frio
                      </span>
                      <span className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: 'rgba(245, 158, 11, 0.9)' }}></div> Quente
                      </span>
                  </div>
              </div>
              
              {/* Stats dos 4 Quadrantes */}
              <div className="grid grid-cols-2 gap-3">
                  {[
                      { name: 'Q1', label: 'Superior Esquerdo', nums: [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25], color: 'emerald' },
                      { name: 'Q2', label: 'Superior Direito', nums: [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30], color: 'blue' },
                      { name: 'Q3', label: 'Inferior Esquerdo', nums: [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55], color: 'amber' },
                      { name: 'Q4', label: 'Inferior Direito', nums: [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60], color: 'purple' }
                  ].map(quad => {
                      const count = filteredDraws.reduce((acc, d) => acc + d.dezenas.filter(n => quad.nums.includes(n)).length, 0);
                      const total = filteredDraws.length * 6;
                      const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                      const avgPerDraw = filteredDraws.length > 0 ? (count / filteredDraws.length).toFixed(1) : '0';
                      
                      return (
                          <div key={quad.name} className={`bg-${quad.color}-50 border border-${quad.color}-100 p-4 rounded-xl`}>
                              <div className={`text-lg font-black text-${quad.color}-600`}>{quad.name}</div>
                              <div className="text-[10px] font-bold text-slate-500 mb-2">{quad.label}</div>
                              <div className="text-2xl font-black text-slate-800">{avgPerDraw}</div>
                              <div className="text-[10px] text-slate-500">dezenas/sorteio</div>
                              <div className={`text-sm font-bold text-${quad.color}-600 mt-1`}>{pct}%</div>
                          </div>
                      );
                  })}
              </div>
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
      
      {/* --- NEW SECTIONS: ANÁLISE AVANÇADA DE ZONAS (Separated Card) --- */}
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

      {/* 3. Zone Patterns Section (Dedicated Card) */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mt-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
                <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                    <Layers size={24} className="text-indigo-600" /> Padrões de Zonas
                </h3>
                <p className="text-slate-400 text-xs mt-1">Combinações de zonas classificadas por temperatura e frequência histórica</p>
            </div>
            
            <div className="flex flex-col items-end gap-2">
                <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                    {[
                        { id: 'ouro', label: `Ouro ${zoneFilterStats.ouro.pct}% (${zoneFilterStats.ouro.count})` },
                        { id: 'prata', label: `Prata ${zoneFilterStats.prata.pct}% (${zoneFilterStats.prata.count})` },
                        { id: 'bronze', label: `Bronze ${zoneFilterStats.bronze.pct}% (${zoneFilterStats.bronze.count})` },
                        { id: 'raro', label: `Raro ${zoneFilterStats.raro.pct}% (${zoneFilterStats.raro.count})` },
                        { id: 'rarissimo', label: `Raríssimo ${zoneFilterStats.rarissimo.pct}% (${zoneFilterStats.rarissimo.count})` }
                    ].map(f => (
                        <button
                            key={f.id}
                            onClick={() => setZonePatternFilter(f.id)}
                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition whitespace-nowrap ${
                                zonePatternFilter === f.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
                
                <button
                    onClick={() => setZonePatternFilter('atrasados')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                        zonePatternFilter === 'atrasados' 
                            ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                            : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                    }`}
                >
                    Padrões Atrasados ({zoneFilterStats.atrasados.count})
                </button>
            </div>
        </div>
        
        {/* Legenda explicativa Zonas */}
        <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl mb-8">
            <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                <span className="text-xs font-black text-indigo-700 uppercase">Legenda e Classificação de Zonas</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                    <p className="text-[10px] text-indigo-800 font-bold uppercase tracking-tight">Definição das Zonas:</p>
                    <p className="text-[10px] text-slate-600 leading-relaxed grid grid-cols-2 gap-x-2">
                        <span><strong>Z0:</strong> 01-09</span> <span><strong>Z1:</strong> 10-19</span>
                        <span><strong>Z2:</strong> 20-29</span> <span><strong>Z3:</strong> 30-39</span>
                        <span><strong>Z4:</strong> 40-49</span> <span><strong>Z5:</strong> 50-59</span>
                        <span className="col-span-2"><strong>Z6:</strong> 60</span>
                    </p>
                </div>
                <div className="space-y-2 border-l border-indigo-100 pl-4">
                    <p className="text-[10px] text-indigo-800 font-bold uppercase tracking-tight">Tiers de Frequência (por posição):</p>
                    <p className="text-[10px] text-slate-600 leading-relaxed">
                        <span className="text-yellow-600 font-black">Ouro:</span> Top padrões (cobertura ~40%) <br/>
                        <span className="text-slate-500 font-black">Prata:</span> Padrões médios (cobertura ~70%) <br/>
                        <span className="text-orange-600 font-black">Bronze:</span> Padrões comuns (cobertura ~90%)
                    </p>
                </div>
                <div className="bg-white/50 p-3 rounded-lg border border-indigo-100 flex flex-col justify-center">
                    <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                        <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                    </p>
                    <p className="text-[9px] text-slate-500 leading-tight">
                        Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                    </p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {enhancedZonePatterns.map((p, i) => {
                const simplifiedName = p.pattern
                    .split(', ')
                    .map(z => {
                        if (z === '01-09') return 'Z0';
                        if (z === '10-19') return 'Z1';
                        if (z === '20-29') return 'Z2';
                        if (z === '30-39') return 'Z3';
                        if (z === '40-49') return 'Z4';
                        if (z === '50-59') return 'Z5';
                        if (z === '60') return 'Z6';
                        return z;
                    })
                    .join(', ');

                // Alerta apenas para Ouro (nova política de tiers)
                const isLate = p.classification === 'Ouro' && p.currentDelay > p.everyX;
                
                return (
                    <div key={i} className={`border p-4 rounded-2xl transition group flex flex-col justify-between ${
                        isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                    }`}>
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                    p.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                    p.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                    p.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                    p.classification === 'Raro' ? 'bg-indigo-400 text-white' : 'bg-slate-600 text-slate-300'
                                }`}>
                                    {p.classification}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold uppercase">{p.count}x ocorrências</span>
                            </div>
                            <div className="text-sm font-black text-slate-700 group-hover:text-indigo-600 transition mb-3 tracking-tighter">
                                {simplifiedName}
                            </div>
                        </div>
                        <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                            <div className="flex flex-col">
                                <div className="text-xl font-black text-indigo-600 leading-none">{p.pct}%</div>
                                <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                    <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{p.everyX}</span></span>
                                    <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                        {isLate && <AlertCircle size={10} />}
                                        Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{p.currentDelay}</span>
                                    </span>
                                </div>
                            </div>
                            <div className={`text-[8px] font-black text-right uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                1x a cada <br/> {p.everyX} sorteios
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
      {/* 4. Advanced Distribution Dashboards */}
      <div className="grid grid-cols-1 gap-8 mb-8">
          
          {/* A. Ranking de Gabaritos de Linhas */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div>
                      <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                          <LayoutGrid size={24} className="text-emerald-600" /> Gabaritos de Linhas
                      </h3>
                      <p className="text-slate-400 text-xs mt-1">Ocupação das 6 faixas de dezenas (01-10 até 51-60)</p>
                  </div>
                   <div className="flex flex-col items-end gap-2">
                       <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                           {(['Ouro', 'Prata', 'Bronze', 'Raro', 'Raríssimo'] as const).map(tier => {
                               const tierKey = tier.toLowerCase().replace('í', 'i') as keyof typeof rowFilterStats;
                               const stats = rowFilterStats[tierKey];
                               return (
                                   <button
                                       key={tier}
                                       onClick={() => setRowGabaritoFilter(tier.toLowerCase())}
                                       className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                                           rowGabaritoFilter === tier.toLowerCase() ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-200'
                                       }`}
                                   >
                                       {tier} ({stats?.count || 0}) <span className="opacity-70">{stats?.pct || '0'}%</span>
                                   </button>
                               );
                           })}
                       </div>
                       <button
                           onClick={() => setRowGabaritoFilter('atrasados')}
                           className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                               rowGabaritoFilter === 'atrasados' 
                                   ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                                   : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                           }`}
                       >
                           Padrões Atrasados ({rowFilterStats.atrasados.count})
                       </button>
                   </div>
              </div>

              {/* Legenda explicativa Linhas */}
              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl mb-4">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                              <span className="text-xs font-black text-emerald-700 uppercase">Legenda e Classificação de Linhas</span>
                          </div>
                          <p className="text-[10px] text-slate-600 leading-relaxed mb-2">
                              <strong>L1</strong> a <strong>L6</strong> = Linhas 01-10 até 51-60. O número após o hífen indica dezenas na linha.
                          </p>
                          <p className="text-[10px] text-emerald-800 font-bold uppercase tracking-tight mb-1">Tiers de Frequência (por posição):</p>
                          <p className="text-[10px] text-slate-500 leading-tight italic">
                              <span className="text-yellow-600 font-black">Ouro:</span> Top padrões (cobertura ~40%) | 
                              <span className="text-slate-500 font-black mx-1">Prata:</span> Padrões médios (~70%) | 
                              <span className="text-orange-600 font-black">Bronze:</span> Padrões comuns (~90%)
                          </p>
                      </div>
                      <div className="md:w-72 bg-white/50 p-2 rounded-lg border border-emerald-100 flex flex-col justify-center">
                          <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                              <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                          </p>
                          <p className="text-[9px] text-slate-500 leading-tight">
                              Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                          </p>
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                   {getFilteredRanking(enhancedRowRankings, rowGabaritoFilter).map((r, i) => {
                       const avgInterval = r.count > 0 ? Math.round(draws.length / r.count) : 0;
                       // Linhas: SEM alertas visuais (nova política de tiers)
                       const isLate = false;
                       return (
                           <div key={i} className={`p-4 rounded-2xl group transition hover:shadow-md border flex flex-col justify-between ${
                               isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100 hover:border-emerald-200'
                           }`}>
                               <div>
                                   <div className="flex justify-between items-start mb-2">
                                         <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                             r.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                             r.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                             r.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                             r.classification === 'Raro' ? 'bg-indigo-400 text-white' :
                                             'bg-slate-600 text-slate-200'
                                         }`}>
                                             {r.classification}
                                         </span>
                                         <span className="text-[9px] text-slate-400 font-bold uppercase">{r.count}x ocorrências</span>
                                   </div>
                                   
                                   {/* Padrão formatado */}
                                   <div className="text-[10px] font-bold text-slate-700 font-mono mb-3 p-2 bg-white rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                                       {formatRowGabarito(r.name)}
                                   </div>
                               </div>
                               
                               {/* Estatísticas Estilo Zonas */}
                               <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                                   <div className="flex flex-col">
                                       <div className="text-xl font-black text-emerald-600 leading-none">{r.freq}</div>
                                       <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                            <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{avgInterval}</span></span>
                                            <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                                {isLate && <AlertCircle size={10} />}
                                                Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{r.currentDelay}</span>
                                            </span>
                                       </div>
                                   </div>
                                   <div className="text-right flex flex-col items-end gap-1">
                                       <div className={`text-[8px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-700`}>
                                            {r.emptySpaces} Linhas Vazias
                                       </div>
                                       <div className={`text-[8px] font-black uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                            1x a cada {avgInterval} sorteios
                                       </div>
                                   </div>
                               </div>
                           </div>
                       );
                   })}
              </div>
          </div>

          {/* B. Ranking de Gabaritos de Colunas (Finais) */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div>
                      <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                          <Target size={24} className="text-purple-600" /> Gabaritos de Colunas
                      </h3>
                      <p className="text-slate-400 text-xs mt-1">Ocupação das 10 colunas (Finais de 1 a 0)</p>
                  </div>
                   <div className="flex flex-col items-end gap-2">
                       <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                           {(['Ouro', 'Prata', 'Bronze', 'Raro', 'Raríssimo'] as const).map(tier => {
                               const tierKey = tier.toLowerCase().replace('í', 'i') as keyof typeof colFilterStats;
                               const stats = colFilterStats[tierKey];
                               return (
                                   <button
                                       key={tier}
                                       onClick={() => setColGabaritoFilter(tier.toLowerCase())}
                                       className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                                           colGabaritoFilter === tier.toLowerCase() ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-200'
                                       }`}
                                   >
                                       {tier} ({stats?.count || 0}) <span className="opacity-70">{stats?.pct || '0'}%</span>
                                   </button>
                               );
                           })}
                       </div>
                       <button
                           onClick={() => setColGabaritoFilter('atrasados')}
                           className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                               colGabaritoFilter === 'atrasados' 
                                   ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                                   : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                           }`}
                       >
                           Padrões Atrasados ({colFilterStats.atrasados.count})
                       </button>
                   </div>
              </div>

              {/* Legenda explicativa Colunas */}
              <div className="bg-purple-50 border border-purple-200 p-3 rounded-xl mb-4">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                              <span className="text-xs font-black text-purple-700 uppercase">Legenda e Classificação de Colunas</span>
                          </div>
                          <p className="text-[10px] text-slate-600 leading-relaxed mb-2">
                              <strong>C1</strong> a <strong>C10</strong> = Colunas (Finais 1 a 0). O número após o hífen indica dezenas na coluna.
                          </p>
                          <p className="text-[10px] text-purple-800 font-bold uppercase tracking-tight mb-1">Tiers de Frequência (por posição):</p>
                          <p className="text-[10px] text-slate-500 leading-tight italic">
                              <span className="text-yellow-600 font-black">Ouro:</span> Top padrões (cobertura ~40%) | 
                              <span className="text-slate-500 font-black mx-1">Prata:</span> Padrões médios (~70%) | 
                              <span className="text-orange-600 font-black">Bronze:</span> Padrões comuns (~90%)
                          </p>
                      </div>
                      <div className="md:w-72 bg-white/50 p-2 rounded-lg border border-purple-100 flex flex-col justify-center">
                          <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                              <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                          </p>
                          <p className="text-[9px] text-slate-500 leading-tight">
                              Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                          </p>
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                   {getFilteredRanking(enhancedColRankings, colGabaritoFilter).map((r, i) => {
                       const avgInterval = r.count > 0 ? Math.round(draws.length / r.count) : 0;
                       // Colunas: SEM alertas visuais (nova política de tiers)
                       const isLate = false;
                       return (
                           <div key={i} className={`p-4 rounded-2xl group transition hover:shadow-md border flex flex-col justify-between ${
                               isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100 hover:border-purple-200'
                           }`}>
                               <div>
                                   <div className="flex justify-between items-start mb-2">
                                         <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                             r.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                             r.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                             r.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                             r.classification === 'Raro' ? 'bg-purple-400 text-white' :
                                             'bg-slate-600 text-slate-200'
                                         }`}>
                                             {r.classification}
                                         </span>
                                         <span className="text-[9px] text-slate-400 font-bold uppercase">{r.count}x ocorrências</span>
                                   </div>
                                   
                                   {/* Padrão formatado */}
                                   <div className="text-[10px] font-bold text-slate-700 font-mono mb-3 p-2 bg-white rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                                       {formatColGabarito(r.name)}
                                   </div>
                               </div>
                               
                               {/* Estatísticas Estilo Zonas */}
                               <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                                   <div className="flex flex-col">
                                       <div className="text-xl font-black text-purple-600 leading-none">{r.freq}</div>
                                       <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                            <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{avgInterval}</span></span>
                                            <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                                {isLate && <AlertCircle size={10} />}
                                                Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{r.currentDelay}</span>
                                            </span>
                                       </div>
                                   </div>
                                   <div className="text-right flex flex-col items-end gap-1">
                                       <div className={`text-[8px] font-black uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-700`}>
                                            {r.emptySpaces} Colunas Vazias
                                       </div>
                                       <div className={`text-[8px] font-black uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                            1x a cada {avgInterval} sorteios
                                       </div>
                                   </div>
                               </div>
                           </div>
                       );
                   })}
              </div>
          </div>

          {/* C. Ranking de Gabaritos de Quadrantes (Geométrico) */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div>
                      <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                          <LayoutGrid size={24} className="text-amber-600" /> Gabaritos de Quadrantes
                      </h3>
                      <p className="text-slate-400 text-xs mt-1">Padrões de ocupação geométrica nos 4 blocos do volante</p>
                  </div>
                   <div className="flex flex-col items-end gap-2">
                       <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                           {(['Ouro', 'Prata', 'Bronze', 'Raro', 'Raríssimo'] as const).map(tier => {
                               const tierKey = tier.toLowerCase().replace('í', 'i') as keyof typeof quadFilterStats;
                               const stats = quadFilterStats[tierKey];
                               return (
                                   <button
                                       key={tier}
                                       onClick={() => setQuadGabaritoFilter(tier.toLowerCase())}
                                       className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                                           quadGabaritoFilter === tier.toLowerCase() ? 'bg-amber-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-200'
                                       }`}
                                   >
                                       {tier} ({stats?.count || 0}) <span className="opacity-70">{stats?.pct || '0'}%</span>
                                   </button>
                               );
                           })}
                       </div>
                       <button
                           onClick={() => setQuadGabaritoFilter('atrasados')}
                           className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                               quadGabaritoFilter === 'atrasados' 
                                   ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                                   : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                           }`}
                       >
                           Padrões Atrasados ({quadFilterStats.atrasados.count})
                       </button>
                   </div>
              </div>

              {/* Legenda explicativa Quadrantes */}
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl mb-4">
                  <div className="flex flex-col md:flex-row justify-between gap-4">
                      <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                              <div className="w-2 h-2 bg-amber-500 rounded-full"></div>
                              <span className="text-xs font-black text-amber-700 uppercase">Legenda e Classificação de Quadrantes</span>
                          </div>
                          <p className="text-[10px] text-slate-600 leading-relaxed mb-2">
                              <strong>Q1</strong> a <strong>Q4</strong> = Quadrantes SupEsq, SupDir, InfEsq, InfDir. O número indica dezenas no bloco.
                          </p>
                          <p className="text-[10px] text-amber-800 font-bold uppercase tracking-tight mb-1">Tiers de Frequência (por posição):</p>
                          <p className="text-[10px] text-slate-500 leading-tight italic">
                              <span className="text-yellow-600 font-black uppercase tracking-tighter mr-1">Ouro:</span> Top padrões (~40%) | 
                              <span className="text-slate-500 font-black uppercase tracking-tighter mx-1">Prata:</span> Padrões médios (~70%) | 
                              <span className="text-orange-600 font-black uppercase tracking-tighter ml-1">Bronze:</span> Padrões comuns (~90%)
                          </p>
                      </div>
                      <div className="md:w-72 bg-white/50 p-2 rounded-lg border border-amber-100 flex flex-col justify-center">
                          <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                              <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                          </p>
                          <p className="text-[9px] text-slate-500 leading-tight">
                              Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                          </p>
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                   {getFilteredRanking(enhancedQuadRankings, quadGabaritoFilter).map((r, i) => {
                       const avgInterval = r.count > 0 ? Math.round(draws.length / r.count) : 0;
                       // Quadrantes: alertas para Ouro e Prata (nova política de tiers)
                       const isLate = (r.classification === 'Ouro' || r.classification === 'Prata') && r.currentDelay > avgInterval;
                       return (
                           <div key={i} className={`p-4 rounded-2xl group transition hover:shadow-md border flex flex-col justify-between ${
                               isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100 hover:border-amber-200'
                           }`}>
                               <div>
                                   <div className="flex justify-between items-start mb-2">
                                         <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                             r.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                             r.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                             r.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                             r.classification === 'Raro' ? 'bg-amber-400 text-white' :
                                             'bg-slate-600 text-slate-200'
                                         }`}>
                                             {r.classification}
                                         </span>
                                         <span className="text-[9px] text-slate-400 font-bold uppercase">{r.count}x ocorrências</span>
                                   </div>
                                   
                                   {/* Padrão formatado */}
                                   <div className="text-[10px] font-bold text-slate-700 font-mono mb-3 p-2 bg-white rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                                       {formatQuadGabarito(r.name)}
                                   </div>
                               </div>
                               
                               {/* Estatísticas Estilo Zonas */}
                               <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                                   <div className="flex flex-col">
                                       <div className="text-xl font-black text-amber-600 leading-none">{r.freq}</div>
                                       <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                            <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{avgInterval}</span></span>
                                            <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                                {isLate && <AlertCircle size={10} />}
                                                Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{r.currentDelay}</span>
                                            </span>
                                       </div>
                                   </div>
                                   <div className="text-right flex flex-col items-end gap-1">
                                       <div className={`text-[8px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-700`}>
                                            4 Quadrantes
                                       </div>
                                       <div className={`text-[8px] font-black uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                            1x a cada {avgInterval} sorteios
                                       </div>
                                   </div>
                               </div>
                           </div>
                       );
                   })}
              </div>
          </div>

          {/* SEÇÃO DE VIABILIDADE DOS FILTROS - Dados Reais */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div>
                      <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                          <Target size={24} className="text-emerald-600" />
                          Análise de Viabilidade dos Filtros
                      </h3>
                      <p className="text-slate-500 text-xs mt-1">
                          Dados reais calculados de {draws.length} sorteios • Atualiza automaticamente
                      </p>
                  </div>
                  <div className="flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-xl border border-emerald-200">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                      <span className="text-xs font-bold text-emerald-700">DADOS REAIS</span>
                  </div>
              </div>

              {/* Grid de Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  {/* Card Zonas */}
                  <div className="bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-200 p-5 rounded-2xl hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <div className="text-xs font-black text-indigo-600 uppercase tracking-wider mb-1">Padrões de Zonas</div>
                              <div className="flex items-baseline gap-2">
                                  <span className="text-3xl font-black text-slate-800">{uniqueZoneCombinations}</span>
                                  <span className="text-xs text-slate-400 font-bold">/ 63</span>
                              </div>
                          </div>
                          <div className="px-2 py-1 bg-indigo-500 text-white text-[8px] font-black rounded uppercase">
                              Excelente
                          </div>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-bold">Saturação (Acontecidos/Possíveis)</span>
                              <span className="text-indigo-600 font-black">
                                  {(uniqueZoneCombinations / 63 * 100).toFixed(0)}%
                              </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                  className="h-full bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-full transition-all duration-500"
                                  style={{width: `${Math.min(100, uniqueZoneCombinations / 63 * 100)}%`}}
                              ></div>
                          </div>
                      </div>

                      <div className="pt-3 border-t border-indigo-100">
                          <div className="flex justify-between items-center">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Cobertura Ouro+Prata+Bronze</span>
                              <span className="text-sm font-black text-indigo-600">
                                  {(parseFloat(zoneFilterStats.ouro.pct) + parseFloat(zoneFilterStats.prata.pct) + parseFloat(zoneFilterStats.bronze.pct)).toFixed(1)}%
                              </span>
                          </div>
                      </div>
                  </div>

                  {/* Card Linhas */}
                  <div className="bg-gradient-to-br from-emerald-50 to-white border-2 border-emerald-200 p-5 rounded-2xl hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <div className="text-xs font-black text-emerald-600 uppercase tracking-wider mb-1">Gabaritos de Linhas</div>
                              <div className="flex items-baseline gap-2">
                                  <span className="text-3xl font-black text-slate-800">{enhancedRowRankings.length}</span>
                                  <span className="text-xs text-slate-400 font-bold">/ 462</span>
                              </div>
                          </div>
                          <div className="px-2 py-1 bg-emerald-500 text-white text-[8px] font-black rounded uppercase">
                              Bom
                          </div>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-bold">Saturação (Acontecidos/Possíveis)</span>
                              <span className="text-emerald-600 font-black">
                                  {(enhancedRowRankings.length / 462 * 100).toFixed(0)}%
                              </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                  className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all duration-500"
                                  style={{width: `${Math.min(100, enhancedRowRankings.length / 462 * 100)}%`}}
                              ></div>
                          </div>
                      </div>

                      <div className="pt-3 border-t border-emerald-100">
                          <div className="flex justify-between items-center">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Cobertura Ouro+Prata+Bronze</span>
                              <span className="text-sm font-black text-emerald-600">
                                  {(parseFloat(rowFilterStats.ouro.pct) + parseFloat(rowFilterStats.prata.pct) + parseFloat(rowFilterStats.bronze.pct)).toFixed(1)}%
                              </span>
                          </div>
                      </div>
                  </div>

                  {/* Card Colunas */}
                  <div className="bg-gradient-to-br from-purple-50 to-white border-2 border-purple-200 p-5 rounded-2xl hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <div className="text-xs font-black text-purple-600 uppercase tracking-wider mb-1">Gabaritos de Colunas</div>
                              <div className="flex items-baseline gap-2">
                                  <span className="text-3xl font-black text-slate-800">{enhancedColRankings.length}</span>
                                  <span className="text-xs text-slate-400 font-bold">/ 5.005</span>
                              </div>
                          </div>
                          <div className="px-2 py-1 bg-purple-500 text-white text-[8px] font-black rounded uppercase">
                              Moderado
                          </div>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-bold">Saturação (Acontecidos/Possíveis)</span>
                              <span className="text-purple-600 font-black">
                                  {(enhancedColRankings.length / 5005 * 100).toFixed(0)}%
                              </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                  className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full transition-all duration-500"
                                  style={{width: `${Math.min(100, enhancedColRankings.length / 5005 * 100)}%`}}
                              ></div>
                          </div>
                      </div>

                      <div className="pt-3 border-t border-purple-100">
                          <div className="flex justify-between items-center">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Cobertura Ouro+Prata+Bronze</span>
                              <span className="text-sm font-black text-purple-600">
                                  {(parseFloat(colFilterStats.ouro.pct) + parseFloat(colFilterStats.prata.pct) + parseFloat(colFilterStats.bronze.pct)).toFixed(1)}%
                              </span>
                          </div>
                      </div>
                  </div>

                  {/* Card Quadrantes */}
                  <div className="bg-gradient-to-br from-amber-50 to-white border-2 border-amber-200 p-5 rounded-2xl hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <div className="text-xs font-black text-amber-600 uppercase tracking-wider mb-1">Gabaritos de Quadrantes</div>
                              <div className="flex items-baseline gap-2">
                                  <span className="text-3xl font-black text-slate-800">{enhancedQuadRankings.length}</span>
                                  <span className="text-xs text-slate-400 font-bold">/ 84</span>
                              </div>
                          </div>
                          <div className="px-2 py-1 bg-amber-500 text-white text-[8px] font-black rounded uppercase">
                              Excelente
                          </div>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-[10px]">
                              <span className="text-slate-500 font-bold">Saturação (Acontecidos/Possíveis)</span>
                              <span className="text-amber-600 font-black">
                                  {(enhancedQuadRankings.length / 84 * 100).toFixed(0)}%
                              </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                  className="h-full bg-gradient-to-r from-amber-400 to-amber-600 rounded-full transition-all duration-500"
                                  style={{width: `${Math.min(100, enhancedQuadRankings.length / 84 * 100)}%`}}
                              ></div>
                          </div>
                      </div>

                      <div className="pt-3 border-t border-amber-100">
                          <div className="flex justify-between items-center">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Cobertura Ouro+Prata+Bronze</span>
                              <span className="text-sm font-black text-amber-600">
                                  {(parseFloat(quadFilterStats.ouro.pct) + parseFloat(quadFilterStats.prata.pct) + parseFloat(quadFilterStats.bronze.pct)).toFixed(1)}%
                              </span>
                          </div>
                      </div>
                  </div>
              </div>

              {/* Conclusão e Recomendações */}
              <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-5 rounded-xl border border-slate-200">
                  <div className="flex items-start gap-4">
                      <div className="p-2 bg-emerald-500 rounded-lg">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                      </div>
                      <div className="flex-1">
                          <h4 className="text-sm font-black text-slate-800 mb-2">Recomendação para o Motor Neural</h4>
                          <p className="text-xs text-slate-600 leading-relaxed mb-3">
                              <strong className="text-emerald-600">Zonas, Linhas e Quadrantes</strong> são ideais como filtros primários. 
                              Usar apenas padrões <strong>Ouro+Prata+Bronze</strong> cobre mais de <strong>90% dos sorteios históricos</strong>, 
                              reduzindo complexidade sem perder efetividade.
                          </p>
                          <div className="flex flex-wrap gap-2">
                              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">
                                  ✓ Filtros Primários: Zonas, Linhas, Quadrantes
                              </span>
                              <span className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full">
                                  ⚠ Validação Secundária: Colunas
                              </span>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      </div>
    </div>
  );
};
