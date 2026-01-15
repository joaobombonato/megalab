import React, { useState, useMemo } from 'react';
import { Draw } from '../types';
import { Filter, Check, RotateCcw, AlertTriangle, Bell } from 'lucide-react';

interface FilterSimulatorProps {
  draws: Draw[];
}

// Constantes de padroes
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3 = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);

interface FilterConfig {
  id: string;
  name: string;
  min: number;
  max: number;
  defaultMin: number;
  defaultMax: number;
  maxPossible: number;
  needsContext?: boolean;
}

const FILTER_CONFIGS: FilterConfig[] = [
  { id: 'sum', name: 'Somatoria', min: 21, max: 325, defaultMin: 135, defaultMax: 227, maxPossible: 345 },
  // ATUALIZADO: Ímpares REC=[2,3,4], RARO=[1,5], IGNORAR=[0,6]
  { id: 'odds', name: 'Impares', min: 0, max: 6, defaultMin: 2, defaultMax: 4, maxPossible: 6 },
  // ATUALIZADO: Primos REC=[1,2,3], RARO=[0,4], IGNORAR=[5,6]
  { id: 'primes', name: 'Primos', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6 },
  // ATUALIZADO: Fibonacci REC=[0,1,2], IGNORAR=[3,4]
  { id: 'fibonacci', name: 'Fibonacci', min: 0, max: 6, defaultMin: 0, defaultMax: 2, maxPossible: 6 },
  { id: 'mult3', name: 'Mult de 3', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6 },
  { id: 'frame', name: 'Moldura', min: 0, max: 6, defaultMin: 2, defaultMax: 4, maxPossible: 6 },
  { id: 'repeated', name: 'Repetidos', min: 0, max: 6, defaultMin: 0, defaultMax: 1, maxPossible: 6, needsContext: true },
  { id: 'zeros', name: 'Finais Zero', min: 0, max: 6, defaultMin: 0, defaultMax: 1, maxPossible: 6 },
  { id: 'sameEnding', name: 'Finais Iguais', min: 0, max: 3, defaultMin: 0, defaultMax: 2, maxPossible: 3 },
  { id: 'consecutive', name: 'Consecutivos', min: 0, max: 5, defaultMin: 0, defaultMax: 1, maxPossible: 5 },
  { id: 'insideOutside', name: 'Fora D10', min: 0, max: 6, defaultMin: 1, defaultMax: 3, maxPossible: 6, needsContext: true },
  { id: 'sameEnding3', name: 'Finais Triplos', min: 0, max: 2, defaultMin: 0, defaultMax: 0, maxPossible: 2 },
  // ATUALIZADO: LinhasVazias REC=[1,2,3], IGNORAR=[0,4,5]
  { id: 'emptyLines', name: 'Linhas Vazias', min: 0, max: 5, defaultMin: 1, defaultMax: 3, maxPossible: 5 },
  { id: 'emptyCols', name: 'Colunas Vazias', min: 0, max: 9, defaultMin: 4, defaultMax: 6, maxPossible: 9 },
  { id: 'emptyQuads', name: 'Quadrantes Vazios', min: 0, max: 3, defaultMin: 0, defaultMax: 1, maxPossible: 3 },
];

function getFilterValue(filterId: string, draw: Draw, idx: number, allDraws: Draw[]): number {
  const game = draw.dezenas;
  
  switch (filterId) {
    case 'sum': return game.reduce((a, b) => a + b, 0);
    case 'odds': return game.filter(n => n % 2 !== 0).length;
    case 'primes': return game.filter(n => PRIMES.has(n)).length;
    case 'fibonacci': return game.filter(n => FIBONACCI.has(n)).length;
    case 'mult3': return game.filter(n => MULT3.has(n)).length;
    case 'frame': return game.filter(n => FRAME.has(n)).length;
    case 'repeated': {
      if (idx === 0) return 0;
      return game.filter(n => allDraws[idx - 1].dezenas.includes(n)).length;
    }
    case 'zeros': return game.filter(n => n % 10 === 0).length;
    case 'sameEnding': {
      const endings: Record<number, number> = {};
      game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      return Object.values(endings).filter(c => c >= 2).length;
    }
    case 'consecutive': {
      let count = 0;
      const sorted = [...game].sort((a, b) => a - b);
      for (let i = 0; i < sorted.length - 1; i++) if (sorted[i + 1] - sorted[i] === 1) count++;
      return count;
    }
    case 'insideOutside': {
      if (idx < 10) return 0;
      const last10 = allDraws.slice(idx - 10, idx);
      const numbersInLast10 = new Set<number>();
      last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));
      return game.filter(n => !numbersInLast10.has(n)).length;
    }
    case 'sameEnding3': {
      const endings: Record<number, number> = {};
      game.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
      return Object.values(endings).filter(c => c >= 3).length;
    }
    case 'emptyLines': {
      const rows = [0, 0, 0, 0, 0, 0];
      game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
      return rows.filter(r => r === 0).length;
    }
    case 'emptyCols': {
      const cols = Array(10).fill(0);
      game.forEach(n => { cols[n % 10]++; });
      return cols.filter(c => c === 0).length;
    }
    case 'emptyQuads': {
      const getQuad = (n: number) => {
        const row = Math.floor((n - 1) / 10);
        const col = (n - 1) % 10;
        if (row < 3) return col < 5 ? 1 : 2;
        return col < 5 ? 3 : 4;
      };
      const quads = new Set(game.map(n => getQuad(n)));
      return 4 - quads.size;
    }
    default: return 0;
  }
}

// Calcular atraso de um valor em um filtro
function getDelay(filterId: string, value: number, draws: Draw[], upToIdx: number): number {
  for (let i = upToIdx - 1; i >= 0; i--) {
    if (getFilterValue(filterId, draws[i], i, draws) === value) {
      return upToIdx - i - 1;
    }
  }
  return upToIdx;
}

// Calcular media de intervalo para um valor
function getAvgInterval(filterId: string, value: number, draws: Draw[], upToIdx: number): number {
  const occurrences: number[] = [];
  for (let i = 0; i < upToIdx; i++) {
    if (getFilterValue(filterId, draws[i], i, draws) === value) {
      occurrences.push(i);
    }
  }
  if (occurrences.length < 2) return 50;
  let totalGap = 0;
  for (let i = 1; i < occurrences.length; i++) {
    totalGap += occurrences[i] - occurrences[i - 1];
  }
  return totalGap / (occurrences.length - 1);
}

interface FilterState {
  enabled: boolean;
  min: number;
  max: number;
}

export const FilterSimulator: React.FC<FilterSimulatorProps> = ({ draws }) => {
  const [filters, setFilters] = useState<Record<string, FilterState>>(() => {
    const initial: Record<string, FilterState> = {};
    FILTER_CONFIGS.forEach(f => {
      initial[f.id] = { enabled: false, min: f.defaultMin, max: f.defaultMax };
    });
    return initial;
  });

  const [useDelayAlerts, setUseDelayAlerts] = useState(false);

  const toggleFilter = (id: string) => {
    setFilters(prev => ({ ...prev, [id]: { ...prev[id], enabled: !prev[id].enabled } }));
  };

  const updateRange = (id: string, field: 'min' | 'max', value: number) => {
    setFilters(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const resetFilters = () => {
    const reset: Record<string, FilterState> = {};
    FILTER_CONFIGS.forEach(f => {
      reset[f.id] = { enabled: false, min: f.defaultMin, max: f.defaultMax };
    });
    setFilters(reset);
    setUseDelayAlerts(false);
  };

  const results = useMemo(() => {
    const enabledFilters = FILTER_CONFIGS.filter(f => filters[f.id].enabled);
    
    if (enabledFilters.length === 0) {
      return {
        total: draws.length,
        passed: draws.length,
        pct: 100,
        passedWithAlerts: draws.length,
        pctWithAlerts: 100,
        steps: [],
        enabledCount: 0,
        alertsRecovered: 0,
      };
    }
    
    let strictPassed = 0;
    let withAlertsPassed = 0;
    
    const stepResults: { filter: string; passed: number; pct: number }[] = [];
    let passedIndices = draws.map((_, idx) => idx);
    
    // Calcular por sorteio (a partir do idx 10 para filtros que dependem de sorteios anteriores)
    for (let idx = 10; idx < draws.length; idx++) {
      let hasRare = false;
      let rareHasAlert = false;
      
      for (const config of enabledFilters) {
        const state = filters[config.id];
        const value = getFilterValue(config.id, draws[idx], idx, draws);
        
        if (value < state.min || value > state.max) {
          hasRare = true;
          
          // Verificar se este valor raro estava atrasado (alerta ativo)
          if (useDelayAlerts) {
            const delay = getDelay(config.id, value, draws, idx);
            const avg = getAvgInterval(config.id, value, draws, idx);
            if (delay > avg) {
              rareHasAlert = true;
            }
          }
        }
      }
      
      if (!hasRare) {
        strictPassed++;
        withAlertsPassed++;
      } else if (rareHasAlert) {
        withAlertsPassed++;
      }
    }
    
    // Refinamento por filtro
    enabledFilters.forEach(config => {
      const state = filters[config.id];
      passedIndices = passedIndices.filter(idx => {
        const value = getFilterValue(config.id, draws[idx], idx, draws);
        return value >= state.min && value <= state.max;
      });
      stepResults.push({
        filter: config.name,
        passed: passedIndices.length,
        pct: (passedIndices.length / draws.length) * 100,
      });
    });

    const analyzedCount = draws.length - 10;
    const alertsRecovered = withAlertsPassed - strictPassed;

    return {
      total: analyzedCount,
      passed: strictPassed,
      pct: (strictPassed / analyzedCount) * 100,
      passedWithAlerts: withAlertsPassed,
      pctWithAlerts: (withAlertsPassed / analyzedCount) * 100,
      steps: stepResults,
      enabledCount: enabledFilters.length,
      alertsRecovered,
    };
  }, [draws, filters, useDelayAlerts]);

  const fmt = (n: number) => n.toLocaleString('pt-BR');

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-800">Simulador de Filtros</h3>
        </div>
        <button onClick={resetFilters} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700">
          <RotateCcw className="w-3 h-3" /> Resetar
        </button>
      </div>

      <p className="text-xs text-slate-500 mb-4">
        Ative os filtros e ajuste os ranges para ver quantos sorteios historicos sao cobertos.
      </p>

      {/* Lista de Filtros */}
      <div className="space-y-2 mb-4">
        {FILTER_CONFIGS.map(config => {
          const state = filters[config.id];
          return (
            <div key={config.id} className={`p-2 rounded-lg border ${state.enabled ? 'border-blue-200 bg-blue-50' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center justify-between">
                <button onClick={() => toggleFilter(config.id)} className="flex items-center gap-2">
                  <div className={`w-5 h-5 rounded flex items-center justify-center ${state.enabled ? 'bg-blue-600 text-white' : 'bg-slate-300'}`}>
                    {state.enabled && <Check className="w-3 h-3" />}
                  </div>
                  <span className={`text-sm font-medium ${state.enabled ? 'text-blue-700' : 'text-slate-600'}`}>
                    {config.name}
                    {config.needsContext && <span className="text-amber-500 ml-1 text-xs">*</span>}
                  </span>
                </button>
                {state.enabled && (
                  <div className="flex items-center gap-2">
                    <input type="number" value={state.min} onChange={(e) => updateRange(config.id, 'min', Number(e.target.value))}
                      className="w-16 text-xs text-center border border-blue-200 rounded px-1 py-0.5" min={config.min} max={state.max} />
                    <span className="text-xs text-slate-400">a</span>
                    <input type="number" value={state.max} onChange={(e) => updateRange(config.id, 'max', Number(e.target.value))}
                      className="w-16 text-xs text-center border border-blue-200 rounded px-1 py-0.5" min={state.min} max={config.maxPossible} />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-amber-600 mb-3">* Filtros que dependem de sorteios anteriores</p>

      {/* Toggle Alertas de Atraso */}
      {results.enabledCount > 0 && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-bold text-amber-800">Alertas de Atraso</span>
            </div>
            <button
              onClick={() => setUseDelayAlerts(!useDelayAlerts)}
              className={`px-3 py-1 rounded text-sm font-bold ${
                useDelayAlerts ? 'bg-amber-600 text-white' : 'bg-white border border-amber-300 text-amber-700'
              }`}
            >
              {useDelayAlerts ? 'ATIVO' : 'INATIVO'}
            </button>
          </div>
          <p className="text-xs text-amber-700 mt-2">
            Quando ativo, considera que raros atrasados (&gt; media) ganham prioridade e sao incluidos nos jogos.
          </p>
        </div>
      )}

      {/* Resultados */}
      <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 rounded-xl text-white">
        <div className="flex items-center justify-between mb-3">
          <span className="text-slate-400 text-xs uppercase tracking-wide">Resultado</span>
          <span className="text-xs bg-blue-600 px-2 py-0.5 rounded-full">
            {results.enabledCount} filtro{results.enabledCount !== 1 ? 's' : ''} ativo{results.enabledCount !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-3xl font-black text-white">
              {fmt(useDelayAlerts ? results.passedWithAlerts : results.passed)}
            </p>
            <p className="text-slate-400 text-xs">de {fmt(results.total)} sorteios*</p>
          </div>
          <div className="text-right">
            <p className={`text-2xl font-bold ${
              (useDelayAlerts ? results.pctWithAlerts : results.pct) >= 80 ? 'text-emerald-400' 
              : (useDelayAlerts ? results.pctWithAlerts : results.pct) >= 50 ? 'text-amber-400' : 'text-red-400'
            }`}>
              {(useDelayAlerts ? results.pctWithAlerts : results.pct).toFixed(1)}%
            </p>
            <p className="text-slate-400 text-xs">cobertura</p>
          </div>
        </div>

        {/* Ganho com alertas */}
        {useDelayAlerts && results.alertsRecovered > 0 && (
          <div className="mt-2 p-2 bg-amber-500/20 rounded text-xs">
            <span className="text-amber-300">
              Alertas de atraso: +{fmt(results.alertsRecovered)} sorteios recuperados 
              ({results.pct.toFixed(1)}% → {results.pctWithAlerts.toFixed(1)}%)
            </span>
          </div>
        )}

        {/* Legenda explicativa */}
        {results.enabledCount > 0 && (
          <p className="mt-3 text-[9px] text-slate-500 italic">
            * A partir do sorteio 10 (filtros como Fora D10 dependem de sorteios anteriores)
          </p>
        )}

        {results.steps.length > 0 && !useDelayAlerts && (
          <div className="mt-3 pt-3 border-t border-slate-700">
            <p className="text-xs text-slate-400 mb-2">Refinamento por filtro:</p>
            <div className="space-y-1">
              {results.steps.map((step, idx) => (
                <div key={idx} className="flex justify-between text-xs">
                  <span className="text-slate-300">+ {step.filter}</span>
                  <span className="text-slate-400">{fmt(step.passed)} ({step.pct.toFixed(1)}%)</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
