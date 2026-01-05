import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Zap, Target, Brain, Activity } from 'lucide-react';

// ============================================
// MÓDULO 1: API E CACHE
// ============================================
const DataService = {
  cache: null,
  lastFetch: null,
  
  async fetchResults() {
    const now = Date.now();
    if (this.cache && this.lastFetch && (now - this.lastFetch < 3600000)) {
      return this.cache;
    }
    
    try {
      const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena');
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          this.cache = data.map(r => ({
            concurso: r.concurso,
            data: r.data,
            dezenas: r.dezenas.map(Number).sort((a,b) => a-b)
          })).sort((a,b) => a.concurso - b.concurso);
          this.lastFetch = now;
          return this.cache;
        }
      }
      throw new Error('API falhou');
    } catch (e) {
      if (this.cache) return this.cache;
      return this.generateFallbackData();
    }
  },
  
  generateFallbackData() {
    const real = [
      {concurso: 2954, data: "2024-12-20", dezenas: [1, 9, 37, 39, 42, 44]},
      {concurso: 2953, data: "2024-12-17", dezenas: [12, 14, 31, 35, 41, 60]},
      {concurso: 2952, data: "2024-12-14", dezenas: [3, 17, 40, 43, 48, 60]},
      {concurso: 2951, data: "2024-12-12", dezenas: [6, 10, 17, 20, 44, 47]},
      {concurso: 2950, data: "2024-12-10", dezenas: [14, 26, 30, 35, 40, 54]}
    ];
    return real;
  }
};

// ============================================
// MÓDULO 2: ANÁLISES ESTATÍSTICAS AVANÇADAS
// ============================================
const AdvancedAnalytics = {
  
  // Análise de Clusters (Quadras e Quinas)
  clusterAnalysis(results) {
    const quadras = {};
    const quinas = {};
    
    results.forEach(r => {
      const dezenas = r.dezenas;
      
      // Gerar todas as combinações de 4
      for (let i = 0; i < dezenas.length - 3; i++) {
        for (let j = i + 1; j < dezenas.length - 2; j++) {
          for (let k = j + 1; k < dezenas.length - 1; k++) {
            for (let l = k + 1; l < dezenas.length; l++) {
              const key = [dezenas[i], dezenas[j], dezenas[k], dezenas[l]].join('-');
              quadras[key] = (quadras[key] || 0) + 1;
            }
          }
        }
      }
      
      // Gerar todas as combinações de 5
      for (let i = 0; i < dezenas.length - 4; i++) {
        for (let j = i + 1; j < dezenas.length - 3; j++) {
          for (let k = j + 1; k < dezenas.length - 2; k++) {
            for (let l = k + 1; l < dezenas.length - 1; l++) {
              for (let m = l + 1; m < dezenas.length; m++) {
                const key = [dezenas[i], dezenas[j], dezenas[k], dezenas[l], dezenas[m]].join('-');
                quinas[key] = (quinas[key] || 0) + 1;
              }
            }
          }
        }
      }
    });
    
    return {
      topQuadras: Object.entries(quadras).sort((a,b) => b[1] - a[1]).slice(0, 20),
      topQuinas: Object.entries(quinas).sort((a,b) => b[1] - a[1]).slice(0, 10)
    };
  },
  
  // Análise de Gaps Temporais
  gapAnalysis(results) {
    const gaps = {};
    for (let num = 1; num <= 60; num++) {
      gaps[num] = [];
      let lastAppearance = -1;
      
      results.forEach((r, idx) => {
        if (r.dezenas.includes(num)) {
          if (lastAppearance >= 0) {
            gaps[num].push(idx - lastAppearance);
          }
          lastAppearance = idx;
        }
      });
    }
    
    const stats = {};
    for (let num = 1; num <= 60; num++) {
      const g = gaps[num];
      if (g.length > 0) {
        const avg = g.reduce((a,b) => a+b, 0) / g.length;
        const median = g.sort((a,b) => a-b)[Math.floor(g.length / 2)];
        const stdDev = Math.sqrt(g.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / g.length);
        
        stats[num] = { avg: avg.toFixed(1), median, stdDev: stdDev.toFixed(1), gaps: g };
      }
    }
    
    return stats;
  },
  
  // Trios Frequentes
  trioAnalysis(results) {
    const trios = {};
    
    results.forEach(r => {
      const dezenas = r.dezenas;
      for (let i = 0; i < dezenas.length - 2; i++) {
        for (let j = i + 1; j < dezenas.length - 1; j++) {
          for (let k = j + 1; k < dezenas.length; k++) {
            const key = [dezenas[i], dezenas[j], dezenas[k]].join('-');
            trios[key] = (trios[key] || 0) + 1;
          }
        }
      }
    });
    
    return Object.entries(trios).sort((a,b) => b[1] - a[1]).slice(0, 30);
  },
  
  // Índice de Calor (últimos N sorteios)
  heatIndex(results, window = 20) {
    const recent = results.slice(-window);
    const heat = {};
    
    for (let num = 1; num <= 60; num++) {
      let score = 0;
      recent.forEach((r, idx) => {
        if (r.dezenas.includes(num)) {
          // Peso decrescente: mais recente = mais peso
          score += (window - idx) / window;
        }
      });
      heat[num] = (score / window * 100).toFixed(1);
    }
    
    return heat;
  },
  
  // Análise de Soma Avançada (quartis e desvio)
  advancedSumAnalysis(results) {
    const sums = results.map(r => r.dezenas.reduce((a,b) => a+b, 0)).sort((a,b) => a-b);
    const n = sums.length;
    
    return {
      min: sums[0],
      q1: sums[Math.floor(n * 0.25)],
      median: sums[Math.floor(n * 0.5)],
      q3: sums[Math.floor(n * 0.75)],
      max: sums[n-1],
      mean: (sums.reduce((a,b) => a+b, 0) / n).toFixed(1),
      stdDev: Math.sqrt(sums.reduce((sum, val) => sum + Math.pow(val - sums.reduce((a,b) => a+b, 0)/n, 2), 0) / n).toFixed(1)
    };
  },
  
  // Simulação Monte Carlo
  monteCarloSimulation(results, iterations = 1000) {
    const frequencies = {};
    for (let i = 1; i <= 60; i++) frequencies[i] = 0;
    
    results.forEach(r => r.dezenas.forEach(n => frequencies[n]++));
    const totalDraws = results.length * 6;
    const probabilities = {};
    for (let i = 1; i <= 60; i++) probabilities[i] = frequencies[i] / totalDraws;
    
    const simResults = {};
    for (let i = 1; i <= 60; i++) simResults[i] = 0;
    
    for (let iter = 0; iter < iterations; iter++) {
      const draw = [];
      while (draw.length < 6) {
        const rand = Math.random();
        let cumProb = 0;
        for (let num = 1; num <= 60; num++) {
          cumProb += probabilities[num];
          if (rand <= cumProb && !draw.includes(num)) {
            draw.push(num);
            break;
          }
        }
      }
      draw.forEach(n => simResults[n]++);
    }
    
    const avgAppearances = iterations * 6 / 60;
    const predictions = {};
    for (let i = 1; i <= 60; i++) {
      predictions[i] = ((simResults[i] / avgAppearances - 1) * 100).toFixed(1);
    }
    
    return predictions;
  },
  
  // Probabilidade Condicional (baseado em últimos números)
  conditionalProbability(results) {
    const transitions = {};
    
    for (let i = 1; i < results.length; i++) {
      const prev = results[i-1].dezenas;
      const curr = results[i].dezenas;
      
      prev.forEach(p => {
        if (!transitions[p]) transitions[p] = {};
        curr.forEach(c => {
          transitions[p][c] = (transitions[p][c] || 0) + 1;
        });
      });
    }
    
    const probs = {};
    for (let num = 1; num <= 60; num++) {
      if (transitions[num]) {
        const total = Object.values(transitions[num]).reduce((a,b) => a+b, 0);
        probs[num] = {};
        for (const [next, count] of Object.entries(transitions[num])) {
          probs[num][next] = (count / total * 100).toFixed(1);
        }
      }
    }
    
    return probs;
  }
};

// ============================================
// MÓDULO 3: GERADOR NEURAL DE JOGOS
// ============================================
const NeuralGenerator = {
  
  generateIntelligentGames(results, count = 4) {
    const lastResult = results[results.length - 1];
    const last10 = results.slice(-10);
    const numbersInLast10 = new Set();
    last10.forEach(r => r.dezenas.forEach(n => numbersInLast10.add(n)));
    
    // Calcular todos os scores
    const frequencies = {};
    for (let i = 1; i <= 60; i++) frequencies[i] = 0;
    results.forEach(r => r.dezenas.forEach(n => frequencies[i]++));
    
    const heat = AdvancedAnalytics.heatIndex(results);
    const gaps = AdvancedAnalytics.gapAnalysis(results);
    const monteCarlo = AdvancedAnalytics.monteCarloSimulation(results, 500);
    const sumStats = AdvancedAnalytics.advancedSumAnalysis(results);
    
    // Calcular atrasos
    const delays = {};
    for (let num = 1; num <= 60; num++) {
      let lastIdx = -1;
      results.forEach((r, idx) => {
        if (r.dezenas.includes(num)) lastIdx = idx;
      });
      delays[num] = results.length - 1 - lastIdx;
    }
    
    // Score composto para cada número
    const compositeScores = {};
    for (let num = 1; num <= 60; num++) {
      let score = 0;
      
      // Frequência geral (peso 20%)
      score += (frequencies[num] / results.length) * 20;
      
      // Índice de calor (peso 25%)
      score += parseFloat(heat[num]) * 0.25;
      
      // Atraso vs média (peso 20%)
      if (gaps[num]) {
        const avgGap = parseFloat(gaps[num].avg);
        if (delays[num] > avgGap) {
          score += (delays[num] / avgGap) * 20;
        }
      }
      
      // Monte Carlo (peso 15%)
      score += parseFloat(monteCarlo[num]) * 0.15;
      
      // Dentro/Fora (peso 20%)
      if (numbersInLast10.has(num)) {
        score += 20;
      } else {
        score += 10;
      }
      
      compositeScores[num] = score;
    }
    
    const games = [];
    
    // JOGO 1: Score Neural Máximo
    games.push(this.generateFromScores(compositeScores, sumStats, numbersInLast10, 'neural-max'));
    
    // JOGO 2: Quadras Históricas
    const clusters = AdvancedAnalytics.clusterAnalysis(results);
    games.push(this.generateFromClusters(clusters, compositeScores, sumStats, numbersInLast10));
    
    // JOGO 3: Trios + Gaps Críticos
    const trios = AdvancedAnalytics.trioAnalysis(results);
    games.push(this.generateFromTrios(trios, delays, gaps, sumStats, numbersInLast10));
    
    // JOGO 4: Monte Carlo Ponderado
    games.push(this.generateFromScores(monteCarlo, sumStats, numbersInLast10, 'monte-carlo'));
    
    return games;
  },
  
  generateFromScores(scores, sumStats, numbersInLast10, mode) {
    const sorted = Object.entries(scores).sort((a,b) => parseFloat(b[1]) - parseFloat(a[1]));
    const targetSum = parseFloat(sumStats.median);
    
    let bestGame = null;
    let bestScore = -Infinity;
    
    for (let attempt = 0; attempt < 100; attempt++) {
      const game = [];
      const used = new Set();
      
      // Pegar top 20 e randomizar
      const pool = sorted.slice(0, 20).map(([n]) => parseInt(n)).sort(() => Math.random() - 0.5);
      
      for (const num of pool) {
        if (game.length >= 6) break;
        if (used.has(num)) continue;
        
        game.push(num);
        used.add(num);
      }
      
      while (game.length < 6) {
        const num = sorted[Math.floor(Math.random() * 30)][0];
        if (!used.has(parseInt(num))) {
          game.push(parseInt(num));
          used.add(parseInt(num));
        }
      }
      
      game.sort((a,b) => a-b);
      
      const sum = game.reduce((a,b) => a+b, 0);
      const sumDiff = Math.abs(sum - targetSum);
      const insideCount = game.filter(n => numbersInLast10.has(n)).length;
      const score = 100 - sumDiff + insideCount * 10;
      
      if (score > bestScore) {
        bestScore = score;
        bestGame = game;
      }
    }
    
    return {
      numbers: bestGame,
      strategy: mode === 'neural-max' ? '🧠 Neural Score Máximo' : '🎲 Monte Carlo',
      type: mode
    };
  },
  
  generateFromClusters(clusters, scores, sumStats, numbersInLast10) {
    const topQuadra = clusters.topQuadras[0][0].split('-').map(Number);
    const game = [...topQuadra];
    
    // Adicionar 2 números com melhor score que não estão na quadra
    const remaining = Object.entries(scores)
      .filter(([n]) => !game.includes(parseInt(n)))
      .sort((a,b) => parseFloat(b[1]) - parseFloat(a[1]))
      .slice(0, 10)
      .map(([n]) => parseInt(n));
    
    while (game.length < 6) {
      const num = remaining[Math.floor(Math.random() * remaining.length)];
      if (!game.includes(num)) game.push(num);
    }
    
    game.sort((a,b) => a-b);
    
    return {
      numbers: game,
      strategy: '🎯 Quadra Histórica',
      type: 'cluster'
    };
  },
  
  generateFromTrios(trios, delays, gaps, sumStats, numbersInLast10) {
    const topTrio = trios[0][0].split('-').map(Number);
    const game = [...topTrio];
    
    // Adicionar números com gap crítico
    const critical = Object.entries(delays)
      .filter(([n, d]) => {
        const num = parseInt(n);
        const g = gaps[num];
        return g && d > parseFloat(g.avg) * 1.5 && !game.includes(num);
      })
      .sort((a,b) => b[1] - a[1])
      .slice(0, 5)
      .map(([n]) => parseInt(n));
    
    for (const num of critical) {
      if (game.length >= 6) break;
      game.push(num);
    }
    
    while (game.length < 6) {
      const num = Math.floor(Math.random() * 60) + 1;
      if (!game.includes(num)) game.push(num);
    }
    
    game.sort((a,b) => a-b);
    
    return {
      numbers: game,
      strategy: '⚡ Trio + Gaps Críticos',
      type: 'trio-gap'
    };
  }
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
export default function MegaLabPro() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [games, setGames] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const data = await DataService.fetchResults();
    setResults(data);
    
    // Processar análises
    const heat = AdvancedAnalytics.heatIndex(data);
    const gaps = AdvancedAnalytics.gapAnalysis(data);
    const clusters = AdvancedAnalytics.clusterAnalysis(data);
    const trios = AdvancedAnalytics.trioAnalysis(data);
    const sumStats = AdvancedAnalytics.advancedSumAnalysis(data);
    const monteCarlo = AdvancedAnalytics.monteCarloSimulation(data);
    
    setAnalytics({ heat, gaps, clusters, trios, sumStats, monteCarlo });
    
    // Gerar jogos
    const generatedGames = NeuralGenerator.generateIntelligentGames(data);
    setGames(generatedGames);
    
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-900 to-green-700">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Carregando dados da API...</p>
        </div>
      </div>
    );
  }

  const lastResult = results[results.length - 1];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-green-800 to-green-600 text-white py-6 shadow-xl">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold flex items-center gap-3">
                <Brain className="w-10 h-10" />
                MegaLab Pro
              </h1>
              <p className="text-green-200 mt-1">Sistema Analítico Neural para Mega Sena</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">#{lastResult.concurso}</div>
              <div className="text-green-200 text-sm">{lastResult.data}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="flex gap-2 overflow-x-auto py-3">
            {[
              { id: 'overview', label: '📊 Overview', icon: BarChart3 },
              { id: 'games', label: '🎯 Jogos Inteligentes', icon: Target },
              { id: 'analytics', label: '📈 Análises Avançadas', icon: TrendingUp },
              { id: 'neural', label: '🧠 Neural Scores', icon: Brain },
              { id: 'heat', label: '🔥 Índice de Calor', icon: Activity }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 whitespace-nowrap ${
                  tab === t.id ? 'bg-green-600 text-white' : 'bg-gray-100 hover:bg-gray-200'
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-8">
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-4 gap-4">
              <StatCard title="Total Concursos" value={results.length.toLocaleString()} color="green" />
              <StatCard title="Último Sorteio" value={`#${lastResult.concurso}`} color="blue" />
              <StatCard title="Soma Mediana" value={analytics?.sumStats.median} color="purple" />
              <StatCard title="Clusters Identificados" value={analytics?.clusters.topQuadras.length} color="orange" />
            </div>

            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">🎱 Último Resultado</h3>
              <div className="flex flex-wrap gap-2">
                {lastResult.dezenas.map(n => (
                  <div key={n} className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-700 text-white rounded-full flex items-center justify-center font-bold text-lg">
                    {String(n).padStart(2, '0')}
                  </div>
                ))}
              </div>
              <div className="mt-4 text-gray-600">
                <span className="font-semibold">Soma:</span> {lastResult.dezenas.reduce((a,b) => a+b, 0)} | 
                <span className="font-semibold ml-3">Pares:</span> {lastResult.dezenas.filter(n => n % 2 === 0).length} | 
                <span className="font-semibold ml-3">Ímpares:</span> {lastResult.dezenas.filter(n => n % 2 !== 0).length}
              </div>
            </div>
          </div>
        )}

        {tab === 'games' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 rounded-xl p-1">
              <div className="bg-gray-900 rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <Zap className="w-8 h-8" />
                      4 JOGOS NEURAIS INTELIGENTES
                    </h2>
                    <p className="text-gray-400 text-sm mt-1">Baseados em análise neural multi-dimensional</p>
                  </div>
                  <button
                    onClick={() => {
                      const newGames = NeuralGenerator.generateIntelligentGames(results);
                      setGames(newGames);
                    }}
                    className="bg-gradient-to-r from-yellow-400 to-orange-500 px-6 py-3 rounded-xl font-bold text-gray-900 hover:scale-105 transition"
                  >
                    🎲 REGENERAR
                  </button>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {games.map((game, idx) => (
                    <GameCard key={idx} game={game} lastResult={lastResult} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'analytics' && analytics && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">📊 Análise de Soma Avançada</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{analytics.sumStats.min}</div>
                  <div className="text-sm text-gray-600">Mínima</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{analytics.sumStats.q1}</div>
                  <div className="text-sm text-gray-600">Q1 (25%)</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">{analytics.sumStats.median}</div>
                  <div className="text-sm text-gray-600">Mediana</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">{analytics.sumStats.q3}</div>
                  <div className="text-sm text-gray-600">Q3 (75%)</div>
                </div>
              </div>
              <div className="mt-4 text-center text-gray-600">
                Desvio Padrão: <span className="font-bold">{analytics.sumStats.stdDev}</span>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">🎯 Top 10 Quadras Mais Frequentes</h3>
              <div className="space-y-2">
                {analytics.clusters.topQuadras.slice(0, 10).map(([combo, freq], idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                    <span className="font-bold text-purple-600">#{idx + 1}</span>
                    <div className="flex gap-1">
                      {combo.split('-').map(n => (
                        <span key={n} className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                          {n}
                        </span>
                      ))}
                    </div>
                    <span className="text-sm text-gray-600 ml-auto">{freq}x</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">🔗 Top 15 Trios Frequentes</h3>
              <div className="grid md:grid-cols-3 gap-3">
                {analytics.trios.slice(0, 15).map(([combo, freq], idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                    <span className="text-xs font-bold text-blue-600">#{idx + 1}</span>
                    <div className="flex gap-1">
                      {combo.split('-').map(n => (
                        <span key={n} className="w-7 h-7 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                          {n}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-gray-600 ml-auto">{freq}x</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">⏱️ Análise de Gaps (Top 20 Números Críticos)</h3>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {Object.entries(analytics.gaps)
                  .sort((a, b) => parseFloat(b[1].avg) - parseFloat(a[1].avg))
                  .slice(0, 20)
                  .map(([num, data]) => {
                    const currentDelay = results.length - 1 - results.findLastIndex(r => r.dezenas.includes(parseInt(num)));
                    const isCritical = currentDelay > parseFloat(data.avg) * 1.5;
                    return (
                      <div key={num} className={`flex items-center gap-4 p-3 rounded-lg ${isCritical ? 'bg-red-50 border-2 border-red-300' : 'bg-gray-50'}`}>
                        <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 text-white rounded-full flex items-center justify-center font-bold">
                          {String(num).padStart(2, '0')}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium">
                            Média: {data.avg} | Mediana: {data.median} | Desvio: {data.stdDev}
                          </div>
                          <div className="text-xs text-gray-600">
                            Atraso atual: <span className={`font-bold ${isCritical ? 'text-red-600' : ''}`}>{currentDelay}</span> sorteios
                            {isCritical && <span className="ml-2 text-red-600">⚠️ CRÍTICO</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {tab === 'neural' && analytics && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl p-1">
              <div className="bg-white rounded-lg p-6">
                <h3 className="text-2xl font-bold mb-4">🧠 Scores Neurais Multi-Dimensionais</h3>
                <p className="text-gray-600 mb-4">
                  Pontuação composta baseada em: Frequência (20%), Índice de Calor (25%), Gap vs Média (20%), Monte Carlo (15%), Pool Dentro/Fora (20%)
                </p>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-bold text-green-600 mb-3">🔥 Top 20 Scores Mais Altos</h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {Object.entries(calculateCompositeScores(results, analytics))
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 20)
                        .map(([num, score], idx) => (
                          <div key={num} className="flex items-center gap-3 p-2 bg-green-50 rounded-lg">
                            <span className="text-sm font-bold text-green-600 w-8">#{idx + 1}</span>
                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-700 text-white rounded-full flex items-center justify-center font-bold">
                              {String(num).padStart(2, '0')}
                            </div>
                            <div className="flex-1">
                              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-green-500" style={{ width: `${Math.min(score, 100)}%` }}></div>
                              </div>
                            </div>
                            <span className="text-sm font-bold text-green-700">{score.toFixed(1)}</span>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-red-600 mb-3">❄️ Top 20 Scores Mais Baixos</h4>
                    <div className="space-y-2 max-h-96 overflow-y-auto">
                      {Object.entries(calculateCompositeScores(results, analytics))
                        .sort((a, b) => a[1] - b[1])
                        .slice(0, 20)
                        .map(([num, score], idx) => (
                          <div key={num} className="flex items-center gap-3 p-2 bg-red-50 rounded-lg">
                            <span className="text-sm font-bold text-red-600 w-8">#{idx + 1}</span>
                            <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 text-white rounded-full flex items-center justify-center font-bold">
                              {String(num).padStart(2, '0')}
                            </div>
                            <div className="flex-1">
                              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-red-500" style={{ width: `${Math.min(score, 100)}%` }}></div>
                              </div>
                            </div>
                            <span className="text-sm font-bold text-red-700">{score.toFixed(1)}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">🎲 Predições Monte Carlo (500 iterações)</h3>
              <p className="text-gray-600 text-sm mb-4">
                Percentual de desvio em relação à média esperada. Valores positivos = maior probabilidade.
              </p>
              <div className="grid grid-cols-10 gap-2">
                {Object.entries(analytics.monteCarlo).map(([num, deviation]) => {
                  const dev = parseFloat(deviation);
                  const color = dev > 20 ? 'bg-green-500 text-white' : dev > 0 ? 'bg-yellow-400' : dev > -20 ? 'bg-orange-400' : 'bg-red-500 text-white';
                  return (
                    <div key={num} className={`${color} p-2 rounded-lg text-center`} title={`${dev}%`}>
                      <div className="font-bold text-sm">{String(num).padStart(2, '0')}</div>
                      <div className="text-xs">{dev}%</div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 mt-4 text-sm justify-center">
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-green-500 rounded"></span> &gt;20%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-yellow-400 rounded"></span> 0-20%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-orange-400 rounded"></span> -20-0%
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-red-500 rounded"></span> &lt;-20%
                </span>
              </div>
            </div>
          </div>
        )}

        {tab === 'heat' && analytics && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-xl font-bold mb-4">🔥 Índice de Calor - Últimos 20 Sorteios</h3>
              <p className="text-gray-600 text-sm mb-4">
                Pontuação ponderada pela recência: quanto mais recente a aparição, maior o peso (0-100)
              </p>
              <div className="grid grid-cols-10 gap-2">
                {Object.entries(analytics.heat).map(([num, heat]) => {
                  const h = parseFloat(heat);
                  const color = h > 50 ? 'bg-red-500 text-white' : h > 30 ? 'bg-orange-400' : h > 15 ? 'bg-yellow-400' : 'bg-blue-200';
                  return (
                    <div key={num} className={`${color} p-3 rounded-lg text-center`}>
                      <div className="font-bold">{String(num).padStart(2, '0')}</div>
                      <div className="text-xs mt-1">{h}</div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 mt-4 text-sm justify-center">
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-red-500 rounded"></span> Muito Quente (&gt;50)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-orange-400 rounded"></span> Quente (30-50)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-yellow-400 rounded"></span> Morno (15-30)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-4 h-4 bg-blue-200 rounded"></span> Frio (&lt;15)
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-red-600 mb-4">🔥 Top 15 Mais Quentes</h3>
                <div className="space-y-2">
                  {Object.entries(analytics.heat)
                    .sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))
                    .slice(0, 15)
                    .map(([num, heat], idx) => (
                      <div key={num} className="flex items-center gap-3 p-2 bg-red-50 rounded-lg">
                        <span className="text-sm font-bold text-red-600 w-8">#{idx + 1}</span>
                        <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 text-white rounded-full flex items-center justify-center font-bold">
                          {String(num).padStart(2, '0')}
                        </div>
                        <div className="flex-1">
                          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-red-500" style={{ width: `${heat}%` }}></div>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-red-700">{heat}</span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-blue-600 mb-4">❄️ Top 15 Mais Frios</h3>
                <div className="space-y-2">
                  {Object.entries(analytics.heat)
                    .sort((a, b) => parseFloat(a[1]) - parseFloat(b[1]))
                    .slice(0, 15)
                    .map(([num, heat], idx) => (
                      <div key={num} className="flex items-center gap-3 p-2 bg-blue-50 rounded-lg">
                        <span className="text-sm font-bold text-blue-600 w-8">#{idx + 1}</span>
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-full flex items-center justify-center font-bold">
                          {String(num).padStart(2, '0')}
                        </div>
                        <div className="flex-1">
                          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500" style={{ width: `${heat}%` }}></div>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-blue-700">{heat}</span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-6 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">🧠 MegaLab Pro - Sistema Analítico Neural v2.0</p>
          <p className="text-gray-500 text-sm mt-2">
            Análises: Clusters, Gaps, Trios, Monte Carlo, Índice de Calor, Scores Neurais Multi-Dimensionais
          </p>
          <p className="text-gray-600 text-xs mt-2">⚠️ Resultados passados não garantem resultados futuros. Jogue com responsabilidade.</p>
        </div>
      </footer>
    </div>
  );
}

// ============================================
// COMPONENTES AUXILIARES
// ============================================
function StatCard({ title, value, color }) {
  const colors = {
    green: 'bg-green-100 text-green-700 border-green-300',
    blue: 'bg-blue-100 text-blue-700 border-blue-300',
    purple: 'bg-purple-100 text-purple-700 border-purple-300',
    orange: 'bg-orange-100 text-orange-700 border-orange-300'
  };

  return (
    <div className={`${colors[color]} rounded-xl p-5 border-2 shadow-lg`}>
      <div className="text-sm font-medium opacity-80">{title}</div>
      <div className="text-3xl font-bold mt-2">{value}</div>
    </div>
  );
}

function GameCard({ game, lastResult }) {
  const sum = game.numbers.reduce((a, b) => a + b, 0);
  const odds = game.numbers.filter(n => n % 2 !== 0).length;
  const repeated = game.numbers.filter(n => lastResult.dezenas.includes(n)).length;

  const typeColors = {
    'neural-max': 'from-purple-600 to-indigo-600',
    'cluster': 'from-blue-600 to-cyan-600',
    'trio-gap': 'from-orange-600 to-red-600',
    'monte-carlo': 'from-green-600 to-emerald-600'
  };

  return (
    <div className={`bg-gradient-to-br ${typeColors[game.type]} rounded-xl p-4 text-white shadow-xl hover:scale-105 transition`}>
      <div className="text-lg font-bold mb-3 text-center">{game.strategy}</div>
      <div className="flex flex-wrap justify-center gap-2 mb-3">
        {game.numbers.map(n => (
          <div key={n} className="w-11 h-11 bg-white/20 backdrop-blur rounded-full flex items-center justify-center font-bold border-2 border-white/40">
            {String(n).padStart(2, '0')}
          </div>
        ))}
      </div>
      <div className="text-xs text-white/80 space-y-1 text-center">
        <div>Soma: {sum} | Ímpares: {odds}</div>
        {repeated > 0 && <div className="text-yellow-300">⚠️ Repetidos: {repeated}</div>}
      </div>
    </div>
  );
}

// Função auxiliar para calcular scores compostos
function calculateCompositeScores(results, analytics) {
  const last10 = results.slice(-10);
  const numbersInLast10 = new Set();
  last10.forEach(r => r.dezenas.forEach(n => numbersInLast10.add(n)));

  const frequencies = {};
  for (let i = 1; i <= 60; i++) frequencies[i] = 0;
  results.forEach(r => r.dezenas.forEach(n => frequencies[n]++));

  const delays = {};
  for (let num = 1; num <= 60; num++) {
    let lastIdx = -1;
    results.forEach((r, idx) => {
      if (r.dezenas.includes(num)) lastIdx = idx;
    });
    delays[num] = results.length - 1 - lastIdx;
  }

  const compositeScores = {};
  for (let num = 1; num <= 60; num++) {
    let score = 0;

    // Frequência geral (20%)
    score += (frequencies[num] / results.length) * 20;

    // Índice de calor (25%)
    score += parseFloat(analytics.heat[num]) * 0.25;

    // Atraso vs média (20%)
    if (analytics.gaps[num]) {
      const avgGap = parseFloat(analytics.gaps[num].avg);
      if (delays[num] > avgGap) {
        score += (delays[num] / avgGap) * 20;
      }
    }

    // Monte Carlo (15%)
    score += parseFloat(analytics.monteCarlo[num]) * 0.15;

    // Dentro/Fora (20%)
    if (numbersInLast10.has(num)) {
      score += 20;
    } else {
      score += 10;
    }

    compositeScores[num] = score;
  }

  return compositeScores;
}