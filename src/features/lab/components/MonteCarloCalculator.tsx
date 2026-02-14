import React, { useState, useCallback } from 'react';
import { Calculator, Play, Loader2 } from 'lucide-react';

// Constantes de padrões
const PRIMES_SET = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]);
const FIBONACCI_SET = new Set([1, 2, 3, 5, 8, 13, 21, 34, 55]);
const FRAME_SET = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60]);
const MULT3_SET = new Set([3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60]);
const INSIDE = [12, 13, 14, 15, 22, 23, 24, 25, 32, 33, 34, 35, 42, 43, 44, 45];
const TOTAL_COMBINATIONS = 50063860;

// Gerar um jogo aleatório de 6 números
function generateRandomGame(): number[] {
  const game = new Set<number>();
  while (game.size < 6) {
    game.add(Math.floor(Math.random() * 60) + 1);
  }
  return Array.from(game).sort((a, b) => a - b);
}

// Verificar se o jogo passa em TODOS os filtros
function passesAllFilters(game: number[]): boolean {
  const sum = game.reduce((a, b) => a + b, 0);
  if (sum < 132 || sum > 233) return false;

  const odds = game.filter(n => n % 2 !== 0).length;
  if (odds < 2 || odds > 4) return false;

  const primes = game.filter(n => PRIMES_SET.has(n)).length;
  if (primes < 1 || primes > 2) return false;

  const fib = game.filter(n => FIBONACCI_SET.has(n)).length;
  if (fib < 0 || fib > 1) return false;

  const mult3 = game.filter(n => MULT3_SET.has(n)).length;
  if (mult3 < 1 || mult3 > 3) return false;

  const frame = game.filter(n => FRAME_SET.has(n)).length;
  if (frame < 2 || frame > 4) return false;

  const zeros = game.filter(n => n % 10 === 0).length;
  if (zeros < 0 || zeros > 1) return false;

  let consecutive = 0;
  const sorted = [...game].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length - 1; i++) {
    if (sorted[i + 1] - sorted[i] === 1) consecutive++;
  }
  if (consecutive < 0 || consecutive > 1) return false;

  const inside = game.filter(n => INSIDE.includes(n)).length;
  if (inside < 0 || inside > 1) return false;

  const rows = [0, 0, 0, 0, 0, 0];
  game.forEach(n => { rows[Math.floor((n - 1) / 10)]++; });
  const emptyRows = rows.filter(r => r === 0).length;
  if (emptyRows < 0 || emptyRows > 1) return false;

  const cols = Array(10).fill(0);
  game.forEach(n => { cols[n % 10]++; });
  const emptyCols = cols.filter(c => c === 0).length;
  if (emptyCols < 4 || emptyCols > 6) return false;

  const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
  const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
  const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
  const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];
  const quads = [0, 0, 0, 0];
  game.forEach(n => {
    if (Q1.includes(n)) quads[0]++;
    else if (Q2.includes(n)) quads[1]++;
    else if (Q3.includes(n)) quads[2]++;
    else if (Q4.includes(n)) quads[3]++;
  });
  const emptyQuads = quads.filter(q => q === 0).length;
  if (emptyQuads < 0 || emptyQuads > 1) return false;

  return true;
}

interface MonteCarloResult {
  samples: number;
  passed: number;
  rate: number;
  estimated: number;
  elapsed: number;
}

export const MonteCarloCalculator: React.FC = () => {
  const [sampleSize, setSampleSize] = useState(100000);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<MonteCarloResult | null>(null);
  const [progress, setProgress] = useState(0);

  const fmt = (n: number) => n.toLocaleString('pt-BR');

  const runSimulation = useCallback(async () => {
    setIsRunning(true);
    setProgress(0);
    setResult(null);

    const startTime = Date.now();
    let passed = 0;
    const batchSize = 10000;
    const batches = Math.ceil(sampleSize / batchSize);

    for (let batch = 0; batch < batches; batch++) {
      const start = batch * batchSize;
      const end = Math.min(start + batchSize, sampleSize);
      
      for (let i = start; i < end; i++) {
        const game = generateRandomGame();
        if (passesAllFilters(game)) passed++;
      }
      
      setProgress(Math.round(((batch + 1) / batches) * 100));
      
      // Yield to UI
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    const elapsed = (Date.now() - startTime) / 1000;
    const rate = passed / sampleSize;
    const estimated = Math.round(TOTAL_COMBINATIONS * rate);

    setResult({ samples: sampleSize, passed, rate, estimated, elapsed });
    setIsRunning(false);
  }, [sampleSize]);

  return (
    <div className="mt-3 p-4 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200">
      <div className="flex items-center gap-2 mb-3">
        <Calculator className="w-5 h-5 text-purple-600" />
        <h3 className="text-purple-700 font-bold text-sm">🎲 Calculadora Monte Carlo</h3>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3">
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-600">Amostras:</label>
          <select 
            value={sampleSize}
            onChange={(e) => setSampleSize(Number(e.target.value))}
            disabled={isRunning}
            className="text-xs border border-purple-200 rounded px-2 py-1 bg-white"
          >
            <option value={10000}>10.000</option>
            <option value={50000}>50.000</option>
            <option value={100000}>100.000</option>
            <option value={500000}>500.000</option>
            <option value={1000000}>1.000.000</option>
            <option value={2000000}>2.000.000</option>
            <option value={5000000}>5.000.000</option>
            <option value={10000000}>10.000.000</option>
            <option value={20000000}>20.000.000</option>
            <option value={50000000}>50.000.000</option>
          </select>
        </div>
        
        <button
          onClick={runSimulation}
          disabled={isRunning}
          className="flex items-center gap-1 px-3 py-1 bg-purple-600 text-white text-xs font-bold rounded hover:bg-purple-700 disabled:opacity-50"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              {progress}%
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              Executar
            </>
          )}
        </button>
      </div>

      {result && (
        <div className="bg-white rounded-lg border border-purple-200 overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-purple-100">
              <tr>
                <th colSpan={2} className="py-2 text-purple-700 font-bold">RESULTADOS</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-purple-100">
                <td className="py-1.5 px-3 text-slate-600">Amostras testadas:</td>
                <td className="py-1.5 px-3 text-right font-mono font-bold text-slate-700">{fmt(result.samples)}</td>
              </tr>
              <tr className="border-b border-purple-100">
                <td className="py-1.5 px-3 text-slate-600">Passaram nos filtros:</td>
                <td className="py-1.5 px-3 text-right font-mono font-bold text-emerald-600">{fmt(result.passed)}</td>
              </tr>
              <tr className="border-b border-purple-100">
                <td className="py-1.5 px-3 text-slate-600">Taxa de aprovação:</td>
                <td className="py-1.5 px-3 text-right font-mono font-bold text-blue-600">{(result.rate * 100).toFixed(4)}%</td>
              </tr>
              <tr className="border-b border-purple-100 bg-purple-50">
                <td className="py-1.5 px-3 text-slate-600">Total de combinações:</td>
                <td className="py-1.5 px-3 text-right font-mono text-slate-700">{fmt(TOTAL_COMBINATIONS)}</td>
              </tr>
              <tr className="bg-purple-100">
                <td className="py-2 px-3 text-purple-700 font-bold">POOL REAL ESTIMADO:</td>
                <td className="py-2 px-3 text-right font-mono font-black text-purple-700 text-lg">{fmt(result.estimated)}</td>
              </tr>
            </tbody>
          </table>
          <div className="p-2 text-[10px] text-slate-400 text-center">
            Concluído em {result.elapsed.toFixed(1)}s
          </div>
        </div>
      )}

      {!result && !isRunning && (
        <p className="text-xs text-slate-500">
          Clique em "Executar" para calcular o pool real de combinações úteis.
        </p>
      )}
    </div>
  );
};
