import React, { useState, useMemo } from 'react';
import { Draw } from '../../types';
import { MultiNumberStats } from '../../core/clusters';
import { 
    Clock, 
    TrendingUp, 
    Zap, 
    Layers, 
    History,
    AlertTriangle,
    Filter
} from 'lucide-react';
import { ClusterViabilityAnalysis } from '../analysis/ClusterViabilityAnalysis';

interface FrequencyTabProps {
  draws: Draw[];
  analysis: any;
}

const StatTable: React.FC<{ 
    title: string, 
    data: MultiNumberStats[], 
    limit?: number;
    description?: string;
    showTiers?: boolean;
}> = ({ title, data, limit = 0, description, showTiers = false }) => {
    const [filterMode, setFilterMode] = useState<'all' | 'alerts'>('alerts');

    if (!data || data.length === 0) return null;

    // Calculate tiers based on position (divide into 3 equal parts)
    const calculateTiers = (items: MultiNumberStats[]) => {
        const sorted = [...items].sort((a, b) => b.count - a.count);
        const total = sorted.length;
        const thirdSize = Math.ceil(total / 3);
        const tierMap = new Map<string, string>();
        
        sorted.forEach((item, idx) => {
            if (idx < thirdSize) tierMap.set(item.key, 'OURO');
            else if (idx < thirdSize * 2) tierMap.set(item.key, 'PRATA');
            else tierMap.set(item.key, 'BRONZE');
        });
        return tierMap;
    };

    const tierMap = showTiers ? calculateTiers(data) : new Map();

    const getTierBadge = (key: string) => {
        if (!showTiers) return null;
        const tier = tierMap.get(key);
        if (!tier) return null;
        
        const styles: Record<string, string> = {
            'OURO': 'bg-yellow-400 text-yellow-900',
            'PRATA': 'bg-slate-300 text-slate-800',
            'BRONZE': 'bg-orange-400 text-white'
        };
        
        return (
            <span className={`text-[7px] font-black uppercase px-1 py-0.5 rounded ml-1 ${styles[tier]}`}>
                {tier}
            </span>
        );
    };

    // Filter logic
    const filteredData = filterMode === 'alerts' 
        ? data.filter(item => {
            const isDelayedExpected = item.currentDelay > item.avgExpected;
            const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
            return isDelayedExpected && isDelayedReal && item.confidence >= 50;
        })
        : data;

    const displayedData = limit > 0 ? filteredData.slice(0, limit) : filteredData;
    
    // Count alerts for badge
    const alertCount = data.filter(item => {
        const isDelayedExpected = item.currentDelay > item.avgExpected;
        const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
        return isDelayedExpected && isDelayedReal && item.confidence >= 50;
    }).length;

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[420px]">
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-100">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-black text-slate-800 uppercase italic tracking-wider flex items-center gap-2">
                        {title}
                        {showTiers && <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">O+P+B</span>}
                    </h3>
                    <div className="flex gap-1">
                        <button 
                            onClick={() => setFilterMode('all')}
                            className={`px-2 py-1 rounded text-[9px] font-black uppercase transition ${filterMode === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'}`}
                        >
                            Todos ({data.length})
                        </button>
                        <button 
                            onClick={() => setFilterMode('alerts')}
                            className={`px-2 py-1 rounded text-[9px] font-black uppercase transition flex items-center gap-1 ${filterMode === 'alerts' ? 'bg-amber-500 text-white' : 'bg-amber-100 text-amber-700 hover:bg-amber-200'} ${alertCount > 0 ? 'animate-pulse' : ''}`}
                        >
                            <Zap size={10} /> Alertas ({alertCount})
                        </button>
                    </div>
                </div>
                {description && <p className="text-[10px] text-slate-400 font-bold uppercase">{description}</p>}
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <table className="w-full text-left table-fixed">
                    <thead className="bg-slate-50/80 text-[9px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 z-10 backdrop-blur-sm">
                        <tr>
                            <th className="px-3 py-3 w-[22%]">Padrão</th>
                            <th className="px-2 py-3 w-[10%] text-center">N</th>
                            <th className="px-2 py-3 w-[12%] text-center">Atraso</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Média Esperada = Total Concursos / Ocorrências">M.Esp.</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Espaçamento Real Médio">Espaç.</th>
                            <th className="px-2 py-3 w-[10%] text-center" title="Saturação (Atraso / Espaçamento)">Sat.</th>
                            <th className="px-2 py-3 w-[14%] text-center">Min/Max</th>
                            <th className="px-2 py-3 w-[14%] text-center" title="Índice de Confiança">Conf.</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {displayedData.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-[10px] font-bold uppercase">
                                    Nenhum alerta nesta categoria
                                </td>
                            </tr>
                        ) : displayedData.map((item) => {
                            const isDelayedExpected = item.currentDelay > item.avgExpected;
                            const isDelayedReal = item.avgRealSpacing > 0 && item.currentDelay > item.avgRealSpacing;
                            const isAlert = isDelayedExpected && isDelayedReal && item.confidence >= 50;
                            
                            return (
                                <tr key={item.key} className={`text-[10px] hover:bg-slate-50 transition ${isAlert ? 'bg-amber-50/50' : ''}`}>
                                    <td className="px-3 py-2 font-black text-slate-700 break-words">
                                        {item.key}
                                        {getTierBadge(item.key)}
                                    </td>
                                    <td className="px-2 py-2 font-medium text-center">{item.count}x</td>
                                    <td className={`px-2 py-2 font-black text-center ${isAlert ? 'text-amber-600' : 'text-slate-700'}`}>
                                        {item.currentDelay}
                                    </td>
                                    <td className="px-2 py-2 text-slate-500 text-center">{item.avgExpected.toFixed(1)}</td>
                                    <td className="px-2 py-2 text-blue-600 text-center font-bold">{item.avgRealSpacing > 0 ? item.avgRealSpacing.toFixed(1) : '-'}</td>
                                    <td className="px-2 py-2 text-center font-black text-[9px]">
                                        <span className={`px-1.5 py-0.5 rounded ${
                                            (item.saturation || 0) > 120 ? 'bg-red-100 text-red-700' :
                                            (item.saturation || 0) > 80 ? 'bg-amber-100 text-amber-700' :
                                            'bg-emerald-50 text-emerald-600'
                                        }`}>
                                            {(item.saturation || 0).toFixed(0)}%
                                        </span>
                                    </td>
                                    <td className="px-2 py-2 text-[9px] text-slate-400 font-medium tracking-tighter text-center">
                                        <span className="text-emerald-600">{item.minInterval}</span>/<span className="text-red-600">{item.maxInterval}</span>
                                    </td>
                                    <td className="px-2 py-2 text-center">
                                        {item.confidence > 0 ? (
                                            <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black ${item.confidence >= 70 ? 'bg-emerald-100 text-emerald-700' : item.confidence >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                                {item.confidence}%
                                            </div>
                                        ) : '-'}
                                        {isAlert && <Zap size={10} className="inline ml-1 text-amber-500 fill-current" />}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 text-[8px] text-slate-400 font-bold uppercase flex justify-between">
                <span>Exibindo: {displayedData.length} de {filteredData.length}</span>
                <span className="flex items-center gap-1"><Zap size={8} className="text-amber-500"/> = Atraso {'>'} Ambas Médias + Conf≥50%</span>
            </div>
        </div>
    );
};

export const FrequencyTab: React.FC<FrequencyTabProps> = ({ draws, analysis }) => {
  // Date parsing helper
  const parseDate = (dateStr: string) => {
      if (!dateStr) return new Date();
      const parts = dateStr.split('/');
      return parts.length === 3 
          ? new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
          : new Date(dateStr);
  };

  const [selectedYear, setSelectedYear] = useState<number>(0);
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [limit, setLimit] = useState<number>(0);

  const freqStats = useMemo(() => {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;
    
    let filteredDraws = [...draws];
    if (selectedYear !== 0) filteredDraws = filteredDraws.filter(d => parseDate(d.data).getFullYear() === selectedYear);
    if (selectedMonth !== 0) filteredDraws = filteredDraws.filter(d => parseDate(d.data).getMonth() + 1 === selectedMonth);
    if (selectedDay !== 0) filteredDraws = filteredDraws.filter(d => parseDate(d.data).getDate() === selectedDay);
    if (limit !== 0) filteredDraws = filteredDraws.slice(-limit);

    filteredDraws.forEach(r => {
        r.dezenas.forEach(n => freq[n]++);
    });

    const years = [...new Set(draws.map(r => {
        const y = parseDate(r.data).getFullYear();
        return isNaN(y) ? null : y;
    }))].filter(y => y !== null && y >= 1996).sort((a: any, b: any) => b - a);

    return { freq, filteredCount: filteredDraws.length, years };
  }, [draws, selectedYear, selectedMonth, selectedDay, limit]);

  const recentFreq = useMemo(() => {
    const freq: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) freq[i] = 0;
    draws.slice(-10).forEach(r => r.dezenas.forEach(n => freq[n]++));
    return freq;
  }, [draws]);

  const getHeatColor = (count: number, avg: number) => {
    if (count === 0) return 'bg-slate-800/50 text-slate-600 border border-slate-700/50';
    const deviation = (count - avg) / (avg || 1);
    const sensitivity = selectedYear === 0 ? 0.04 : 0.15; 
    if (deviation > sensitivity) return 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 border-transparent';
    if (deviation > -sensitivity) return 'bg-yellow-400 text-slate-900 shadow-lg shadow-yellow-500/20 border-transparent';
    return 'bg-red-500 text-white shadow-lg shadow-red-500/20 border-transparent';
  };

  const avgFreq = Object.values(freqStats.freq).reduce((a,b) => a+b, 0) / 60;
  const monthNames = ['Todos', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  if (!analysis) return null;

  const splitByAvg = (list: MultiNumberStats[], ascending = false) => {
    if (!list) return [];
    const avg = list.reduce((a, b) => a + b.count, 0) / (list.length || 1);
    if (ascending) {
        return list.filter(i => i.count <= avg).sort((a, b) => a.count - b.count);
    }
    return list.filter(i => i.count > avg).sort((a, b) => b.count - a.count);
  };

  const filteredSeq2 = analysis.seq2.filter((s: any) => s.count >= 15);
  const filteredQuadras = analysis.quadras.filter((q: any) => q.count >= 2);
  const filteredQuinas = analysis.quinas.filter((q: any) => q.count >= 2);

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      
      {/* Info Banner */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 rounded-2xl text-white flex items-center gap-4">
        <AlertTriangle size={24} />
        <div>
            <div className="text-xs font-black uppercase tracking-wider">Nova Lógica de Alertas</div>
            <div className="text-[10px] opacity-80">
                Alertas só disparam quando: Atraso {'>'} Média Esperada E Atraso {'>'} Espaçamento Real E Confiança ≥ 50%
            </div>
        </div>
      </div>

      {/* 1. Heatmap Analysis */}
      <div className="bg-slate-900 p-8 rounded-3xl shadow-2xl text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 blur-[100px] -mr-32 -mt-32 rounded-full"></div>
        <div className="relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                <div>
                   <h3 className="text-2xl font-black italic tracking-tight flex items-center gap-3">
                      <History className="text-emerald-400" /> ANÁLISE TEMPORAL (HEATMAP)
                   </h3>
                   <p className="text-slate-400 text-sm mt-1">Nível de atividade estatística por período.</p>
                </div>
                <div className="flex flex-wrap gap-2 items-center bg-slate-800 p-2 rounded-lg border border-slate-700">
                   <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
                        <Filter size={14} /> Filtros
                   </div>
                   <select 
                      value={limit} 
                      onChange={(e) => setLimit(Number(e.target.value))}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                   >
                      <option value={0}>Todos Sorteios</option>
                      <option value={10}>Últimos 10</option>
                      <option value={25}>Últimos 25</option>
                      <option value={50}>Últimos 50</option>
                      <option value={100}>Últimos 100</option>
                   </select>
                   <select 
                      value={selectedYear} 
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                   >
                      <option value={0}>Ano: Todos</option>
                      {freqStats.years.map(y => <option key={y!} value={y!}>{y}</option>)}
                   </select>
                   <select 
                      value={selectedMonth} 
                      onChange={(e) => setSelectedMonth(Number(e.target.value))}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                   >
                      {monthNames.map((m, i) => <option key={i} value={i}>{i === 0 ? 'Mês: Todos' : m}</option>)}
                   </select>
                   <select 
                      value={selectedDay} 
                      onChange={(e) => setSelectedDay(Number(e.target.value))}
                      className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                   >
                      <option value={0}>Dia: Todos</option>
                      {Array.from({length: 31}, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
                   </select>
                </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-10 gap-3">
                {Array.from({length: 60}, (_, i) => i + 1).map(n => {
                    const count = freqStats.freq[n];
                    return (
                        <div key={n} title={`${count}x`} className={`${getHeatColor(count, avgFreq)} h-14 rounded-xl flex flex-col items-center justify-center transition-all duration-300 hover:scale-115 hover:z-20 cursor-help`}>
                            <span className="text-xs font-black">{n.toString().padStart(2, '0')}</span>
                            <span className="text-[9px] font-bold opacity-75">{count}x</span>
                        </div>
                    )
                })}
            </div>
        </div>
      </div>

      {/* 2. v6 Style Frequency Lists */}
      <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
              <div className="bg-emerald-50 px-5 py-4 border-b border-emerald-100">
                  <h3 className="text-xs font-black text-emerald-800 uppercase italic tracking-widest flex items-center gap-2">
                     <TrendingUp size={14} /> Frequência Geral (Histórico)
                  </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                  {Object.entries(freqStats.freq)
                    .sort((a,b) => b[1] - a[1])
                    .map(([num, count]) => (
                      <div key={num} className="bg-slate-50 p-2 rounded-lg flex items-center justify-between group hover:bg-emerald-50 transition border border-transparent hover:border-emerald-100">
                          <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-black">{num.padStart(2, '0')}</span>
                              <div className="text-[10px] font-bold text-slate-500">{((count/draws.length)*100).toFixed(1)}%</div>
                          </div>
                          <div className="text-right">
                              <span className="text-xs font-black text-slate-700">{count} sorteios</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
              <div className="bg-blue-50 px-5 py-4 border-b border-blue-100">
                  <h3 className="text-xs font-black text-blue-800 uppercase italic tracking-widest flex items-center gap-2">
                     <Zap size={14} /> Frequência Recente (Últimos 10)
                  </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                  {Object.entries(recentFreq)
                    .sort((a,b) => b[1] - a[1])
                    .map(([num, count]) => (
                      <div key={num} className="bg-slate-50 p-2 rounded-lg flex items-center justify-between group hover:bg-blue-50 transition border border-transparent hover:border-blue-100">
                          <div className="flex items-center gap-3">
                              <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${count > 0 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-400'}`}>{num.padStart(2, '0')}</span>
                              <div className="text-[10px] font-bold text-slate-500">{count > 0 ? (count * 10) + '%' : '0%'} </div>
                          </div>
                          <div className="text-right">
                              <span className="text-xs font-black text-slate-700">{count}x</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
              <div className="bg-orange-50 px-5 py-4 border-b border-orange-100">
                  <h3 className="text-xs font-black text-orange-800 uppercase italic tracking-widest flex items-center gap-2">
                     <Clock size={14} /> Atrasos Individuais (Estudo Gap)
                  </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                  {analysis.individuals
                    .filter((i: any) => i.currentDelay >= 10)
                    .sort((a: any, b: any) => b.currentDelay - a.currentDelay)
                    .map((item: any) => (
                      <div key={item.key} className="bg-slate-50 p-2 rounded-lg flex flex-col gap-2 group hover:bg-orange-50 transition border border-transparent hover:border-orange-100">
                          <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs font-black">{item.key.padStart(2, '0')}</span>
                                <span className="text-lg font-black text-slate-800">{item.currentDelay} <span className="text-[10px] text-orange-600 uppercase">sorteios</span></span>
                              </div>
                              {item.currentDelay > item.avgExpected && item.currentDelay > item.avgRealSpacing && item.confidence >= 50 && <Zap size={14} className="text-amber-500 fill-current animate-pulse" />}
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-center">
                              <div className="bg-white/50 py-1 rounded">
                                  <div className="text-[8px] text-slate-400 font-bold uppercase">Min</div>
                                  <div className="text-[10px] font-black">{item.minInterval}</div>
                              </div>
                              <div className="bg-white/50 py-1 rounded">
                                  <div className="text-[8px] text-slate-400 font-bold uppercase">Espaç.</div>
                                  <div className="text-[10px] font-black text-blue-600">{item.avgRealSpacing.toFixed(1)}</div>
                              </div>
                              <div className="bg-white/50 py-1 rounded">
                                  <div className="text-[8px] text-slate-400 font-bold uppercase">M.Esp.</div>
                                  <div className="text-[10px] font-black">{item.avgExpected.toFixed(1)}</div>
                              </div>
                              <div className="bg-white/50 py-1 rounded">
                                  <div className="text-[8px] text-slate-400 font-bold uppercase">Max</div>
                                  <div className="text-[10px] font-black">{item.maxInterval}</div>
                              </div>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      </div>

       <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 italic uppercase px-2 tracking-tight mt-12 mb-6">
           <Layers size={22} className="text-emerald-500" /> Agrupamentos Estatísticos
       </h3>

       <ClusterViabilityAnalysis pairs={analysis.pairs} trios={analysis.trios} />

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <StatTable title="Duplas Mais Frequentes" data={splitByAvg(analysis.pairs)} description="Tendências recorrentes" />
          <StatTable title="Duplas Menos Frequentes" data={splitByAvg(analysis.pairs, true)} description="Combinações raras" />
          <StatTable title="Repetições do Anterior" data={analysis.specificRepeats.sort((a:any, b:any) => b.count - a.count)} description="Índice de retorno imediato" showTiers={true} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StatTable title="Trincas Mais Frequentes" data={splitByAvg(analysis.trios)} description="Agrupamentos de 3" />
          <StatTable title="Trincas Menos Frequentes" data={splitByAvg(analysis.trios, true)} description="Trincas infrequentes" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StatTable title="Quadras Frequentes (2x+)" data={filteredQuadras.sort((a:any,b:any)=>b.count-a.count)} description="Padrões de 4 números" />
          <StatTable title="Quinas Frequentes (2x+)" data={filteredQuinas.sort((a:any,b:any)=>b.count-a.count)} description="Padrões de 5 números" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StatTable title="Sequências Curtas (D2)" data={filteredSeq2.sort((a:any,b:any)=>b.count-a.count)} description="Viabilidade ≥ 15x" showTiers={true} />
          <StatTable title="Sequências Médias (D3)" data={analysis.seq3.sort((a:any,b:any)=>b.count-a.count)} description="Três números seguidos" />
      </div>
      
    </div>
  );
};
