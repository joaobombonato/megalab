import React, { useMemo } from 'react';
import { Draw, StatSummary } from '../../types';
import { StatsEngine } from '../../core/stats';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Trophy, TrendingUp, AlertTriangle, Calendar } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface OverviewTabProps {
  draws: Draw[];
  stats: StatSummary | null;
  analysis: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ draws, stats, analysis: _analysis }) => {
  const lastDraw = draws[draws.length - 1];
  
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

    const parityData: Record<string, number> = { '0P/6I': 0, '1P/5I': 0, '2P/4I': 0, '3P/3I': 0, '4P/2I': 0, '5P/1I': 0, '6P/0I': 0 };
    draws.forEach(r => {
        const p = r.dezenas.filter(n => n % 2 === 0).length;
        parityData[`${p}P/${6-p}I`]++;
    });
    const mostCommonParity = Object.entries(parityData).sort((a,b) => b[1] - a[1])[0];

    const sums = draws.map(r => r.dezenas.reduce((a,b) => a+b, 0));
    const sumRanges: Record<string, number> = {};
    sums.forEach(s => {
        const r = Math.floor(s / 20) * 20;
        const k = `${r}-${r + 19}`;
        sumRanges[k] = (sumRanges[k] || 0) + 1;
    });

    return {
        mostDrawn: sortedFreq[0],
        leastDrawn: sortedFreq[59],
        mostDelayed: sortedDelays[0],
        parityData,
        mostCommonParity,
        sumRanges
    };
  }, [draws]);

  if (!overviewStats || !lastDraw) return null;

  const lastSoma = lastDraw.dezenas.reduce((a,b) => a+b, 0);
  const lastPares = lastDraw.dezenas.filter(n => n % 2 === 0).length;

  const sumChartData = {
    labels: Object.keys(overviewStats.sumRanges),
    datasets: [{
      label: 'Frequência de Somas',
      data: Object.values(overviewStats.sumRanges),
      backgroundColor: '#10b981',
      borderRadius: 6
    }]
  };

  const parityChartData = {
    labels: Object.keys(overviewStats.parityData),
    datasets: [{
      data: Object.values(overviewStats.parityData),
      backgroundColor: ['#ef4444', '#f97316', '#eab308', '#10b981', '#14b8a6', '#3b82f6', '#8b5cf6'],
      borderWidth: 0
    }]
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      {/* Top Banner - Último Com Sucesso */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1">
             <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-widest">
                <Calendar size={14} /> {lastDraw.data}
             </div>
             <h2 className="text-3xl font-black text-slate-800">Concurso <span className="text-emerald-600">#{lastDraw.concurso}</span></h2>
             <div className="flex flex-wrap gap-2 text-sm text-slate-500 font-medium pt-1">
                <span className="bg-slate-100 px-2 py-0.5 rounded">Soma: <strong>{lastSoma}</strong></span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">Pares: <strong>{lastPares}</strong></span>
                <span className="bg-slate-100 px-2 py-0.5 rounded">Ímpares: <strong>{6 - lastPares}</strong></span>
             </div>
          </div>
          
          <div className="flex gap-3">
             {lastDraw.dezenas.map(n => (
               <div key={n} className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center text-xl font-black shadow-lg shadow-emerald-200 ring-4 ring-emerald-50">
                 {String(n).padStart(2, '0')}
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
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

      {/* Detailed Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
           <div className="flex justify-between items-center mb-6">
              <h3 className="font-black text-slate-800 flex items-center gap-2 italic">HISTOGRAMA DE SOMAS</h3>
              <div className="flex gap-2 text-[10px] font-bold">
                 <span className="text-blue-500">Min: {stats?.min}</span>
                 <span className="text-emerald-500">Avg: {stats?.avg.toFixed(0)}</span>
                 <span className="text-red-500">Max: {stats?.max}</span>
              </div>
           </div>
           <Bar data={sumChartData} options={{ 
               responsive: true, 
               plugins: { legend: { display: false } },
               scales: { y: { beginAtZero: true, grid: { display: false } }, x: { grid: { display: false } } }
           }} />
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
           <h3 className="font-black text-slate-800 mb-6 italic">EQUILÍBRIO PAR/ÍMPAR</h3>
           <div className="grid grid-cols-2 items-center">
              <div className="h-48">
                <Doughnut data={parityChartData} options={{ cutout: '70%', plugins: { legend: { display: false } } }} />
              </div>
              <div className="space-y-3">
                 <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Mais Frequente</p>
                    <p className="text-lg font-black text-emerald-600">{overviewStats.mostCommonParity[0]}</p>
                    <p className="text-[10px] text-slate-500 font-medium">{overviewStats.mostCommonParity[1]} vezes ({(overviewStats.mostCommonParity[1]/draws.length*100).toFixed(1)}%)</p>
                 </div>
                 <div className="text-[10px] text-slate-400 leading-relaxed">
                    A distribuição **3P/3I** e **4P/2I** ou **2P/4I** cobre mais de 80% de todos os concursos realizados.
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};
