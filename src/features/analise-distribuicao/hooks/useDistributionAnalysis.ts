import React, { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { ZonesEngine } from '../../../core/zones/index';
import { DistributionEngine } from '../../../core/distribution/index';

export const useDistributionAnalysis = (draws: Draw[], analysis: any) => {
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
      return {
          zonePatterns: ZonesEngine.analyzeZonePatterns(draws), 
          zoneTrends: ZonesEngine.analyzeZoneTrends(draws), 
          zoneFailureStats: ZonesEngine.analyzeZoneFailures(draws) 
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

  return {
    state: {
      limit, setLimit,
      year, setYear,
      month, setMonth,
      day, setDay,
      zonePatternFilter, setZonePatternFilter,
      rowGabaritoFilter, setRowGabaritoFilter,
      colGabaritoFilter, setColGabaritoFilter,
      quadGabaritoFilter, setQuadGabaritoFilter,
    },
    data: {
      filteredDraws,
      heatmap,
      zoneStats,
      zoneFailures,
      ioStats,
      years,
      zonePatterns,
      zoneTrends,
      zoneFailureStats,
      enhancedZonePatterns,
      enhancedRowRankings,
      enhancedColRankings,
      enhancedQuadRankings,
      zoneFilterStats,
      rowFilterStats,
      colFilterStats,
      quadFilterStats,
      uniqueZoneCombinations,
    },
    helpers: {
      getFilteredRanking,
      formatRowGabarito,
      formatColGabarito,
      formatQuadGabarito,
    }
  };
};
