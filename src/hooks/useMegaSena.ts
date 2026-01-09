import { useState, useEffect, useMemo } from 'react';
import { Draw, GameCandidate, StatSummary } from '../types';
import { DataService } from '../services/api';
import { StatsEngine } from '../core/stats';
import { NeuralEngine } from '../core/neural';
import { AlertsEngine } from '../core/alerts';
import { CyclesEngine } from '../core/cycles';
import { DistributionEngine } from '../core/distribution';
import { ClusterEngine } from '../core/clusters';
import { analyzeSumDistribution } from '../core/sumAnalysis';
import { analyzeAllPatterns } from '../core/patternAnalysis';

export function useMegaSena() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<Draw[]>([]);
  const [stats, setStats] = useState<StatSummary | null>(null);
  const [games, setGames] = useState<GameCandidate[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
        setLoading(true);
        const results = await DataService.fetchResults();
        setData(results);
        
        // Calculate Stats
        const summary = StatsEngine.calculateSumStats(results);
        setStats(summary);
        
        // Finalize loading after initial data is ready
        // Game generation will happen after loading is false to keep UI responsive
        setLastUpdate(new Date());
    } catch (error) {
        console.error("Error loading Mega Sena data:", error);
    } finally {
        setLoading(false);
    }
  }

  // Trigger game generation after initial data load
  useEffect(() => {
    if (data.length > 0 && games.length === 0) {
        // Run in a small timeout to let the UI render the loading-to-main transition
        setTimeout(() => {
            generateNewGames(data);
        }, 100);
    }
  }, [data]);

  function generateNewGames(draws = data) {
    if (draws.length === 0) return;
    try {
        const newGames = NeuralEngine.generateGames(draws);
        setGames(newGames);
    } catch (e) {
        console.error("Game generation failed", e);
    }
  }

  const analysis = useMemo(() => {
    if (data.length === 0) return null;
    
    try {
        const patternData = AlertsEngine.calculatePatternData(data);
        const cycleStartIdx = CyclesEngine.getCycleStartIdx(data);
        const closedCycles = CyclesEngine.findClosedCycles(data);
        const cycleStats = CyclesEngine.calculateCycleStats(closedCycles);
        const missingInCycle = CyclesEngine.getMissingInCycle(data);
        
        const cycleFailuresFn = () => closedCycles;
        const zoneFailures = DistributionEngine.calculateZoneFailures(data, cycleStartIdx, cycleFailuresFn);
        const alerts = AlertsEngine.consolidateAlerts(data, patternData, zoneFailures, cycleStats, missingInCycle);
        
        // Optimized Cluster Analysis
        const clusters = ClusterEngine.analyzeAllClusters(data);

        // Number Delays (Atrasos)
        const numberDelays: Record<number, number> = {};
        const lastAppearance: Record<number, number> = {};
        for (let i = 1; i <= 60; i++) lastAppearance[i] = -1;
        data.forEach((d, idx) => d.dezenas.forEach(n => lastAppearance[n] = idx));
        for (let i = 1; i <= 60; i++) {
            numberDelays[i] = lastAppearance[i] === -1 ? data.length : data.length - 1 - lastAppearance[i];
        }
        
        const sortedDelays = Object.entries(numberDelays)
            .sort((a,b) => b[1] - a[1])
            .map(([n, d]) => ({ number: parseInt(n), delay: d }));

        // Sum distribution analysis for optimal ranges
        const sumAnalysis = analyzeSumDistribution(data);
        
        // All patterns analysis for validation
        const allPatternsAnalysis = analyzeAllPatterns(data);

        // Recurrence Stats (Inside/Outside detailed + Templates)
        const recData = StatsEngine.calculateRecurrenceStats(data);

        return {
            patternData,
            cycleStartIdx,
            closedCycles,
            cycleStats,
            missingInCycle,
            zoneFailures,
            alerts,
            ...clusters,
            numberDelays: sortedDelays,
            sumAnalysis,
            allPatternsAnalysis,
            recurrenceStats: recData.delays,
            templateRanking: recData.templates
        };
    } catch (e) {
        console.error("Analysis calculation failed", e);
        return null;
    }
  }, [data]);

  return {
    loading,
    data,
    stats,
    games,
    analysis,
    lastUpdate,
    generateNewGames: () => generateNewGames(data),
    lastDraw: data.length > 0 ? data[data.length - 1] : null
  };
}
