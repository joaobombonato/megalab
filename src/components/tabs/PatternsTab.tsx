import React from 'react';
import { Draw } from '../../types';
import { PATTERN_CONFIGS } from '../../core/alerts';
import { StatsEngine } from '../../core/stats';
import { TrendingUp, AlertTriangle } from 'lucide-react';

interface PatternsTabProps {
  draws: Draw[];
  analysis: any;
}

export const PatternsTab: React.FC<PatternsTabProps> = ({ draws, analysis }) => {
  const [templateFilter, setTemplateFilter] = React.useState('ouro');
  const [showFullList, setShowFullList] = React.useState(false);

  // Atomic Logic (Simple Patterns)
  const atomicStats = React.useMemo(() => {
     if (!draws.length) return [];
     return StatsEngine.analyzeAtomicPatterns(draws);
  }, [draws]);

  if (!analysis) return null;

  const { patternData, sumAnalysis, allPatternsAnalysis, templateRanking } = analysis;

  const colors: Record<string, string> = {
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-green-100 text-green-700',
    purple: 'bg-purple-100 text-purple-700',
    teal: 'bg-teal-100 text-teal-700',
    indigo: 'bg-indigo-100 text-indigo-700',
    orange: 'bg-orange-100 text-orange-700',
    rose: 'bg-rose-100 text-rose-700',
    pink: 'bg-pink-100 text-pink-700',
    cyan: 'bg-cyan-100 text-cyan-700',
    violet: 'bg-violet-100 text-violet-700'
  };

  const filteredTemplates = React.useMemo(() => {
    if (!templateRanking) return [];
    
    switch (templateFilter) {
      case 'ouro': return templateRanking.filter((t: any) => t.count >= 5);
      case 'prata': return templateRanking.filter((t: any) => t.count >= 3 && t.count < 5);
      case 'bronze': return templateRanking.filter((t: any) => t.count === 2);
      case 'raro': return templateRanking.filter((t: any) => t.count === 1);
      case 'atrasados': 
        return templateRanking
            .filter((t: any) => t.currentDelay > t.everyX)
            .sort((a: any, b: any) => (b.currentDelay - b.everyX) - (a.currentDelay - a.everyX));
      default: return templateRanking.filter((t: any) => t.count >= 5);
    }
  }, [templateRanking, templateFilter]);

  const filterStats = React.useMemo(() => {
    const ranking = templateRanking || [];
    
    // Calcula a % de OCORRÊNCIAS (não quantidade de templates únicos)
    const calc = (min: number, max: number) => {
        const sumFreq = ranking
            .filter((t: any) => t.count >= min && t.count < max)
            .reduce((acc: number, t: any) => acc + t.count, 0);
        
        return { 
            count: ranking.filter((t: any) => t.count >= min && t.count < max).length,
            sumFreq
        };
    };
    
    const ouro = calc(5, 9999);
    const prata = calc(3, 5);
    const bronze = calc(2, 3);
    const raro = calc(1, 2);
    const raríssimoCalc = { count: 0, sumFreq: 0 }; // Depreciado na nova lógica (tudo < 2 é 1, tudo >= 5 é ouro)

    // Use the sum of all categorized occurrences as the denominator to ensure 100% distribution match
    const validTotal = ouro.sumFreq + prata.sumFreq + bronze.sumFreq + raro.sumFreq + raríssimoCalc.sumFreq;

    const normalize = (item: any) => ({
        ...item,
        pct: validTotal > 0 ? ((item.sumFreq / validTotal) * 100).toFixed(2) : "0.00"
    });

    const atrasadosCount = ranking.filter((t: any) => t.currentDelay > t.everyX).length;

    return { 
        ouro: normalize(ouro), 
        prata: normalize(prata), 
        bronze: normalize(bronze), 
        raro: normalize(raro), 
        rarissimo: normalize(raríssimoCalc), 
        atrasados: { count: atrasadosCount },
        total: ranking.length 
    };
  }, [templateRanking]);



  // Cálculo Automático de Cobertura para Tabela
  const enhancedPatternsAnalysis = React.useMemo(() => {
    if (!allPatternsAnalysis) return [];
    
    const ranking = templateRanking || [];
    const atomic = atomicStats || [];
    
    // Soma das ocorrências (não contagem de templates, mas quantas vezes eles saíram)
    const sumOccurrences = (min: number, max: number) => ranking
        .filter((t: any) => t.count >= min && t.count < max)
        .reduce((sum: number, t: any) => sum + t.count, 0);

    const totalValidOccurrences = ranking.reduce((acc: number, t: any) => acc + t.count, 0);

    // Cobertura Recomendada (Ouro + Prata + Bronze + Raro)
    const recSum = sumOccurrences(2, 9999);
    const recPctRaw = totalValidOccurrences > 0 ? (recSum / totalValidOccurrences) * 100 : 0;

    // Cobertura Excedente (Raríssimos)
    const extraSum = sumOccurrences(1, 2);
    const uncoveredPctRaw = totalValidOccurrences > 0 ? (extraSum / totalValidOccurrences) * 100 : 0;
    
    // 1. Comportamentos Atômicos
    const atomicList = (atomic as any[]) || [];
    
    // Top 15 (Recomendado)
    const recAtomic = atomicList.slice(0, 15);
    const recAtomicSum = recAtomic.reduce((acc, s) => acc + (s.count * s.qtd), 0);
    
    // Restante (Raro)
    const rareAtomic = atomicList.slice(15);
    const rareAtomicSum = rareAtomic.reduce((acc, s) => acc + (s.count * s.qtd), 0);

    const totalDezenasInScope = recAtomicSum + rareAtomicSum;
    const recAtomicPct = totalDezenasInScope > 0 ? (recAtomicSum / totalDezenasInScope) * 100 : 0;
    const rareAtomicPct = totalDezenasInScope > 0 ? (rareAtomicSum / totalDezenasInScope) * 100 : 0;

    const atomicAnalysis = {
        pattern: 'atomic',
        name: 'Comportamentos Atômicos',
        emoji: '🧱',
        recommended: ['Top 1-15 Atômicos'],
        extra: ['Eventos Raros'],
        coverage: {
            recPct: recAtomicPct,
            extraPct: rareAtomicPct,
            totalPct: 100,
            uncoveredPct: 0
        },
        saturation: (atomicList.length / 54) * 100,
        observed: atomicList.length,
        theoretical: 54,
        suggestion: `✅ Âmbito Interno (Atrasos 2-10)`
    };

    // 2. Modelos de Composição (Templates)
    const templateAnalysis = {
        pattern: 'templates',
        name: 'Modelos de Composição (Templates)',
        emoji: '📈',
        recommended: ['Ouro', 'Prata', 'Bronze'],
        extra: ['Raro'],
        coverage: {
            recPct: recPctRaw,
            extraPct: 0.0, 
            totalPct: recPctRaw,
            uncoveredPct: uncoveredPctRaw
        },
        saturation: (ranking.length / 8008) * 100,
        observed: ranking.length,
        theoretical: 8008,
        suggestion: `Raríssimos (${uncoveredPctRaw.toFixed(2)}%)`
    };

    return [...allPatternsAnalysis, atomicAnalysis, templateAnalysis];
  }, [allPatternsAnalysis, templateRanking, atomicStats, draws.length]);

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
        <h2 className="text-2xl font-bold flex items-center gap-3">
          📊 Análise de Padrões Estruturais
        </h2>
        <p className="text-slate-400 text-sm mt-1">
          Distribuição detalhada, recorrência e alertas de atraso para {draws.length} concursos.
        </p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap justify-center gap-6 text-[11px] font-bold">
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-slate-100 border border-slate-200"></span> Recomendados</span>
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-violet-100 border border-violet-200"></span> Raros</span>
        <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-50 border border-amber-200"></span> ⚠️ Atraso &gt; Média</span>
        <span className="text-slate-400">|</span>
        <span className="text-emerald-600">% Rec</span>
        <span>+</span>
        <span className="text-violet-600">% Raros</span>
        <span>=</span>
        <span className="text-blue-600">% Total</span>
      </div>

      {/* Pattern Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Object.keys(PATTERN_CONFIGS).map(patternId => {
          const config = PATTERN_CONFIGS[patternId];
          const data = patternData[patternId];
          if (!data) return null;

          const colorClass = colors[config.color] || 'bg-slate-100 text-slate-700';
          
          const sortedRec = [...data.recommended].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));
          const sortedExtra = [...data.extra].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));

          const total = draws.length;
          const recSum = data.recommended.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          const extraSum = data.extra.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
          
          let recPct = ((recSum / total) * 100).toFixed(1);
          let extraPct = ((extraSum / total) * 100).toFixed(1);
          let totalPct = (((recSum + extraSum) / total) * 100).toFixed(1);

          const recText = typeof data.minRec === 'string' 
            ? `Jogar de ${data.minRec} a ${data.maxRec}`
            : `Jogar de ${data.minRec} a ${data.maxRec}${data.unit ? ' ' + data.unit : ''}`;

          return (
            <div key={patternId} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition group">
              <div className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                      <span className="text-2xl">{config.emoji}</span> {config.name}
                    </h3>
                    {config.numbers && <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tight">{config.numbers}</p>}
                  </div>
                </div>

                <div className={`${colorClass} px-3 py-1.5 rounded-lg text-xs font-bold inline-block mb-3 border border-current opacity-90`}>
                  ✅ {recText}
                </div>

                <div className="text-xs text-slate-500 mb-4 flex justify-between items-end">
                    <span>
                      Cobertura: <span className="text-emerald-600 font-bold">{recPct}%</span> + <span className="text-violet-600 font-bold">{extraPct}%</span> = <strong className="text-blue-600">{totalPct}%</strong>
                    </span>
                    <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">N={total}</span>
                </div>

                <div className="space-y-1.5">
                  {sortedRec.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    const avg = parseFloat(avgInt);
                    const isAbove = !isNaN(avg) && delay > avg;

                    return (
                      <div 
                        key={v} 
                        className={`px-3 py-2 rounded-lg text-[11px] flex flex-col gap-0.5 transition
                          ${isAbove ? 'bg-amber-50 border border-amber-200 font-medium' : 'bg-slate-50 border border-slate-100'}
                        `}
                      >
                        <div className="flex justify-between items-center text-slate-700 font-bold">
                          <span>{isAbove ? '⚠️ ' : ''}{v}{data.unit ? ' ' + data.unit : ''}</span>
                          <span className="text-slate-500 font-normal">{count}x ({pct}%)</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                           <span>Média: {avgInt}</span>
                           <span className={isAbove ? 'text-amber-600' : ''}>Atraso: {delay}</span>
                        </div>
                      </div>
                    );
                  })}
                  {sortedExtra.map(v => {
                    const count = data.distribution[v] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                    const avgInt = data.avgIntervals[v];
                    const delay = data.delays[v] || 0;
                    const avg = parseFloat(avgInt);
                    const isAbove = !isNaN(avg) && delay > avg;

                    return (
                      <div 
                        key={v} 
                        className={`px-3 py-2 rounded-lg text-[11px] flex flex-col gap-0.5 transition
                          ${isAbove ? 'bg-amber-50 border border-amber-200 font-medium' : 'bg-violet-50 border border-violet-200'}
                        `}
                      >
                        <div className="flex justify-between items-center text-slate-700 font-bold">
                          <span>{isAbove ? '⚠️ ' : ''}{v}{data.unit ? ' ' + data.unit : ''}</span>
                          <span className="text-slate-500 font-normal">{count}x ({pct}%)</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400">
                           <span>Média: {avgInt}</span>
                           <span className={isAbove ? 'text-amber-600' : ''}>Atraso: {delay}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {data.extra.length > 0 && (
                   <div className="text-[10px] text-slate-400 mt-3 border-t pt-2 flex gap-1 items-center italic">
                       <span>Possibilidades raras:</span>
                       <span className="text-slate-500 font-medium">{data.extra.join(', ')}</span>
                   </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Top 10 Templates de Composição - Novo Visual */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative">
         <div className="flex flex-col gap-6 mb-6 border-b border-slate-100 pb-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                        <TrendingUp size={24} className="text-blue-600" /> TOP 10 TEMPLATES
                    </h3>
                    <p className="text-slate-400 text-xs mt-1">Os modelos de composição mais frequentes da história</p>
                </div>
                <div className="text-right">
                     <div className="text-3xl font-black text-slate-800 tracking-tighter">
                        {((enhancedPatternsAnalysis.find(p => p.pattern === 'templates')?.saturation) || 0).toFixed(1)}%
                     </div>
                     <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Saturação Total</div>
                </div>
            </div>
            
            <div className="flex gap-2 text-[10px] font-bold uppercase text-slate-400">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Ouro (Top 1-10)</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-300"></span> Prata (Top 11-30)</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400"></span> Bronze</span>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {templateRanking.slice(0, 10).map((template: any, idx: number) => {
                 const isLate = template.currentDelay > template.everyX;
                 const isMuchLate = template.currentDelay > template.everyX * 2;
                 
                 return (
                 <div key={idx} className={`relative overflow-hidden border p-4 rounded-xl transition group ${
                     isMuchLate ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-100 hover:border-blue-300 hover:shadow-md'
                 }`}>
                     <div className="absolute top-0 right-0 p-3 opacity-10 font-black text-6xl text-slate-900 leading-none -mt-2 -mr-2 select-none">
                         #{idx + 1}
                     </div>
                     
                     <div className="relative z-10">
                        <div className="flex justify-between items-start mb-2">
                           <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase flex items-center gap-1 ${
                               idx < 3 ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' : 'bg-slate-100 text-slate-600'
                           }`}>
                               {idx === 0 && '👑'} {template.classification}
                           </span>
                           <span className="text-[10px] text-slate-500 font-bold bg-white/50 px-1 rounded backdrop-blur-sm">
                               {template.count}x ({template.freq})
                           </span>
                        </div>
                        
                        <div className="text-xs font-black text-slate-700 mb-3 pr-8">
                            {template.name}
                        </div>
                        
                        <div className="flex items-center gap-3 text-[10px]">
                            <div className="flex flex-col">
                                <span className="text-slate-400 uppercase font-bold text-[8px]">Média</span>
                                <span className="font-mono font-bold text-slate-600">{Math.round(template.everyX)}</span>
                            </div>
                            <div className="w-px h-6 bg-slate-200"></div>
                            <div className="flex flex-col">
                                <span className={`${isLate ? 'text-amber-500' : 'text-slate-400'} uppercase font-bold text-[8px]`}>Atual</span>
                                <span className={`font-mono font-bold ${isLate ? 'text-amber-600' : 'text-slate-600'}`}>
                                    {template.currentDelay}
                                </span>
                            </div>
                            
                            {isLate && (
                                <div className="ml-auto bg-amber-100 text-amber-700 px-2 py-1 rounded text-[9px] font-bold flex items-center gap-1 animate-pulse">
                                    <AlertTriangle size={10} /> {isMuchLate ? 'CRÍTICO' : 'ATRASADO'}
                                </div>
                            )}
                        </div>
                     </div>
                 </div>
                 );
             })}
        </div>
        
        <div className="mt-6 text-center">
            {!showFullList ? (
                <button 
                    onClick={() => setShowFullList(true)} 
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center justify-center gap-1 mx-auto transition-colors bg-blue-50 px-4 py-2 rounded-full border border-blue-100 hover:bg-blue-100"
                >
                    Ver todos os {templateRanking.length} templates <TrendingUp size={14} />
                </button>
            ) : (
                <div className="mt-8 pt-8 border-t border-slate-100 animate-fadeIn">
                    <div className="flex flex-col gap-6 mb-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-bold text-slate-700 flex items-center gap-2">
                                📋 Lista Completa e Filtros
                            </h3>
                            <button 
                                onClick={() => setShowFullList(false)}
                                className="text-xs text-slate-400 hover:text-slate-600"
                            >
                                Ocultar lista
                            </button>
                        </div>
                        
                        <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100 gap-1.5 flex-wrap items-center">
                            <div className="flex gap-1 flex-wrap">
                                {[
                                    { id: 'ouro', label: `Ouro ${filterStats.ouro.pct}% (${filterStats.ouro.count})` },
                                    { id: 'prata', label: `Prata ${filterStats.prata.pct}% (${filterStats.prata.count})` },
                                    { id: 'bronze', label: `Bronze ${filterStats.bronze.pct}% (${filterStats.bronze.count})` },
                                    { id: 'raro', label: `Raro ${filterStats.raro.pct}% (${filterStats.raro.count})` },
                                    { id: 'rarissimo', label: `Raríssimo ${filterStats.rarissimo.pct}% (${filterStats.rarissimo.count})` }
                                ].map(f => (
                                    <button
                                        key={f.id}
                                        onClick={() => setTemplateFilter(f.id)}
                                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap ${
                                            templateFilter === f.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                            
                            <div className="w-px h-6 bg-slate-200 mx-1 hidden md:block"></div>
                            
                            <button
                                onClick={() => setTemplateFilter('atrasados')}
                                className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase transition-all whitespace-nowrap border flex items-center gap-2 ${
                                    templateFilter === 'atrasados' 
                                        ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30 border-amber-600' 
                                        : 'bg-white text-slate-400 border-slate-200 hover:border-amber-300 hover:text-amber-500 hover:bg-amber-50'
                                }`}
                            >
                                <AlertTriangle size={12} className={templateFilter === 'atrasados' ? "text-white" : "text-amber-500"} />
                                ⚠️ Atrasados ({filterStats.atrasados.count})
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                        {filteredTemplates.map((template: any) => {
                            const isLate = template.currentDelay > template.everyX;
                            return (
                            <div key={template.name} className={`border p-4 rounded-xl transition group flex flex-col justify-between ${
                                isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                            }`}>
                                <div>
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                                            template.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                            template.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                            template.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                            template.classification === 'Raro' ? 'bg-indigo-400 text-white' : 'bg-slate-600 text-slate-300'
                                        }`}>
                                            {template.classification}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-bold">{template.count}x</span>
                                    </div>
                                    <div className="text-xs font-black text-slate-700 group-hover:text-blue-600 transition mb-3">
                                        {template.name}
                                    </div>
                                </div>
                                <div className={`flex justify-between items-end border-t pt-2 ${isLate ? 'border-amber-200' : 'border-slate-200'}`}>
                                    <div className="flex flex-col">
                                        <div className="flex gap-2 text-[8px] font-black uppercase">
                                            <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className="font-mono">{Math.round(template.everyX)}</span></span>
                                            <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                                {isLate && <AlertTriangle size={8} />}
                                                Atraso: <span className="font-mono">{template.currentDelay}</span>
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
      </div>

      {/* Comportamentos Atômicos - Novo Visual Heatmap */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-6">
            <div>
                <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                    <TrendingUp size={24} className="text-blue-600" /> ATÔMICOS (Heatmap)
                </h3>
                <div className="flex gap-4 items-center mt-1">
                    <p className="text-slate-400 text-xs">Identifique rapidamente números quentes e atrasados</p>
                    <div className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold text-slate-500 uppercase tracking-tight">
                        Alert Ratio: <span className="text-amber-600">{((atomicStats.filter((a: any) => a.status === 'late').length / atomicStats.length) * 100).toFixed(1)}%</span>
                    </div>
                </div>
            </div>
            <div className="flex gap-2">
                 <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Quente
                 </div>
                 <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span> Atrasado
                 </div>
                 <div className="flex items-center gap-1 text-[10px] uppercase font-bold text-slate-400">
                    <span className="w-2 h-2 rounded-full bg-slate-200"></span> Neutro
                 </div>
            </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {atomicStats
                .filter((stat: any) => !(stat.qtd === 1 && stat.delay === 1)) // Filter out "1 de 1"
                .slice(0, 20) // Top 20 atomic
                .map((stat: any) => {
                const status = stat.status || 'neutral';
                
                // Color mapping logic
                const bgClass = 
                    status === 'late' ? 'bg-amber-50 border-amber-200' :
                    status === 'hot' ? 'bg-emerald-50 border-emerald-200' :
                    status === 'cold' ? 'bg-slate-100 border-slate-200 opacity-60' :
                    'bg-white border-slate-100';

                const textClass = 
                    status === 'late' ? 'text-amber-700' :
                    status === 'hot' ? 'text-emerald-700' :
                    'text-slate-600';

                const barClass = 
                    status === 'late' ? 'bg-amber-500' :
                    status === 'hot' ? 'bg-emerald-500' :
                    'bg-slate-300';

                return (
                <div key={stat.key} className={`border p-3 rounded-xl flex flex-col justify-between transition hover:shadow-md ${bgClass}`}>
                    <div className="flex justify-between items-start mb-2">
                        <span className={`text-[10px] font-black uppercase ${textClass}`}>
                            {stat.qtd} de {stat.delay}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 bg-white/50 px-1 rounded">
                            #{stat.count}
                        </span>
                    </div>
                    
                    <div className="w-full bg-slate-200/50 h-1.5 rounded-full overflow-hidden mb-2">
                        <div className={`h-full ${barClass}`} style={{ width: `${Math.min(stat.percentage * 2, 100)}%` }}></div>
                    </div>

                    <div className="flex justify-between items-end text-[9px] font-bold uppercase">
                        <div className="flex flex-col">
                            <span className="text-slate-400 text-[7px] leading-tight">Média</span>
                            <span>{stat.avgInterval.toFixed(1)}</span>
                        </div>
                        <div className="flex flex-col text-right">
                             <span className="text-slate-400 text-[7px] leading-tight">Atual</span>
                             <span className={`${status === 'late' ? 'text-amber-600' : 'text-slate-600'}`}>
                                 {stat.currentDelay}
                             </span>
                        </div>
                    </div>
                </div>
            )})}
        </div>
      </div>



      {sumAnalysis && (
        <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            🔬 Análise de Somatória - Dados Reais <span className="text-xs font-normal text-slate-400">(atualiza automaticamente)</span>
          </h3>
          
          {/* Métricas Básicas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Menor Soma</div>
              <div className="text-2xl font-bold">{sumAnalysis.minSum}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Maior Soma</div>
              <div className="text-2xl font-bold">{sumAnalysis.maxSum}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Média</div>
              <div className="text-2xl font-bold">{sumAnalysis.avgSum.toFixed(1)}</div>
            </div>
            <div className="bg-black/20 p-3 rounded-xl">
              <div className="text-purple-300 text-xs uppercase">Mediana</div>
              <div className="text-2xl font-bold">{sumAnalysis.medianSum}</div>
            </div>
          </div>

          {/* Métricas Avançadas */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
            <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
              <div className="text-purple-300 text-[10px] uppercase font-bold">Desvio Padrão</div>
              <div className="text-lg font-bold">{sumAnalysis.stdDev?.toFixed(1) || '-'}</div>
            </div>
            <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
              <div className="text-purple-300 text-[10px] uppercase font-bold">IQR (Q3-Q1)</div>
              <div className="text-lg font-bold">{sumAnalysis.iqr || '-'}</div>
            </div>
            <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
              <div className="text-purple-300 text-[10px] uppercase font-bold">Moda</div>
              <div className="text-lg font-bold">{sumAnalysis.mode || '-'}</div>
            </div>
            <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20">
              <div className="text-purple-300 text-[10px] uppercase font-bold">Assimetria</div>
              <div className="text-lg font-bold">{sumAnalysis.skewness?.toFixed(2) || '-'}</div>
            </div>
            <div className="bg-purple-800/30 p-3 rounded-xl border border-purple-500/20 col-span-2">
              <div className="text-purple-300 text-[10px] uppercase font-bold">IC 95%</div>
              <div className="text-lg font-bold">
                {sumAnalysis.confidenceInterval ? `${sumAnalysis.confidenceInterval.lower} - ${sumAnalysis.confidenceInterval.upper}` : '-'}
              </div>
            </div>
          </div>

          {/* Indicador de Tendência Recente */}
          {sumAnalysis.recentTrend && (
            <div className="bg-gradient-to-r from-indigo-600/20 to-purple-600/20 p-4 rounded-xl border border-indigo-500/30 mb-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="text-indigo-300 text-xs uppercase font-bold mb-1">📈 Tendência Últimos 50 Sorteios</div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm">Média Recente: <strong className="text-white">{sumAnalysis.recentTrend.avgRecent.toFixed(1)}</strong></span>
                    <span className="text-slate-400">vs</span>
                    <span className="text-sm">Histórica: <strong className="text-white">{sumAnalysis.recentTrend.avgHistorical.toFixed(1)}</strong></span>
                  </div>
                </div>
                <div className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm ${
                  sumAnalysis.recentTrend.direction === 'up' ? 'bg-emerald-500/20 text-emerald-400' :
                  sumAnalysis.recentTrend.direction === 'down' ? 'bg-red-500/20 text-red-400' :
                  'bg-slate-500/20 text-slate-400'
                }`}>
                  {sumAnalysis.recentTrend.direction === 'up' && <TrendingUp size={18} />}
                  {sumAnalysis.recentTrend.direction === 'down' && <TrendingUp size={18} className="rotate-180" />}
                  {sumAnalysis.recentTrend.direction === 'stable' && <span>→</span>}
                  <span>
                    {sumAnalysis.recentTrend.direction === 'up' ? 'SUBINDO' :
                     sumAnalysis.recentTrend.direction === 'down' ? 'DESCENDO' : 'ESTÁVEL'}
                  </span>
                  <span className="text-xs opacity-70">({sumAnalysis.recentTrend.delta > 0 ? '+' : ''}{sumAnalysis.recentTrend.delta.toFixed(1)})</span>
                </div>
              </div>
            </div>
          )}

          <div className="mb-6">
            <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Distribuição por Faixas</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {sumAnalysis.distribution.map((d: any) => (
                <div key={d.range} className="bg-black/20 p-2 rounded-lg text-xs">
                  <span className="font-bold">{d.range}</span>: {d.count}x ({d.pct.toFixed(1)}%)
                </div>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h4 className="text-sm font-bold text-purple-300 mb-2 uppercase">Percentis (P10 a P90 = Recomendados)</h4>
            <div className="flex flex-wrap gap-2">
              {sumAnalysis.percentiles.map((p: any) => (
                <div key={p.p} className="bg-black/20 p-2 rounded-lg text-[11px]">
                  <span className="text-purple-300">P{p.p}:</span> {p.value}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {enhancedPatternsAnalysis.length > 0 && (
        <div className="bg-slate-900 p-8 rounded-3xl shadow-2xl relative overflow-hidden border border-white/5">
          <div className="absolute top-0 left-0 w-96 h-96 bg-blue-500/10 blur-[120px] -ml-48 -mt-48 rounded-full"></div>
          
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-white">
            📊 Validação de Cobertura de Padrões <span className="text-xs font-normal text-slate-400">(Dados Reais)</span>
          </h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-800 text-slate-300 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3 rounded-l-lg">Padrão</th>
                  <th className="px-4 py-3">Exploração Histórica</th>
                  <th className="px-4 py-3">Cobertura Recomendada</th>
                  <th className="px-4 py-3">Cobertura Raros</th>
                  <th className="px-4 py-3">COBERTURA TOTAL</th>
                  <th className="px-4 py-3 rounded-r-lg">Excedente / Complemento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {enhancedPatternsAnalysis.map((p: any) => (
                  <tr key={p.pattern} className="hover:bg-slate-800/50 transition">
                    <td className="px-4 py-3 font-bold text-slate-100 flex items-center gap-2">
                       <span className="text-lg opacity-80">{p.emoji || PATTERN_CONFIGS[p.pattern]?.emoji}</span>
                      {p.name}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all ${p.saturation >= 50 ? 'bg-indigo-500' : 'bg-slate-500'}`} 
                              style={{ width: `${Math.min(p.saturation || 0, 100)}%` }}
                            ></div>
                          </div>
                          <span className={`${p.saturation >= 50 ? 'text-indigo-400' : 'text-slate-400'} font-bold text-xs`}>
                            {Math.min(p.saturation || 0, 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium whitespace-nowrap">
                          {p.observed || 0}/{p.theoretical || '?'} Já Sorteados
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${typeof p.coverage.recPct === 'number' ? p.coverage.recPct.toFixed(2) : parseFloat(p.coverage.recPct).toFixed(2)}%` }}></div>
                        </div>
                        <span className="text-emerald-400 font-bold">{typeof p.coverage.recPct === 'number' ? p.coverage.recPct.toFixed(2) : p.coverage.recPct}%</span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                        {p.recommended.join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-violet-500" style={{ width: `${typeof p.coverage.extraPct === 'number' ? p.coverage.extraPct.toFixed(2) : parseFloat(p.coverage.extraPct).toFixed(2)}%` }}></div>
                        </div>
                        <span className="text-violet-400 font-bold">{typeof p.coverage.extraPct === 'number' ? p.coverage.extraPct.toFixed(2) : p.coverage.extraPct}%</span>
                      </div>
                      <div className="text-[10px] text-slate-500 truncate max-w-[150px]">
                        {p.extra.join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold px-2 py-1 rounded ${
                        (typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct : parseFloat(p.coverage.totalPct)) >= 99.9 ? 'bg-blue-900/50 text-blue-300 border border-blue-700' : 
                        (typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct : parseFloat(p.coverage.totalPct)) >= 99 ? 'bg-teal-900/50 text-teal-300 border border-teal-700' :
                        'bg-red-900/50 text-red-300 border border-red-700'
                      }`}>
                        {typeof p.coverage.totalPct === 'number' ? p.coverage.totalPct.toFixed(2) : p.coverage.totalPct}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-amber-300 font-medium whitespace-pre-wrap">
                      {p.suggestion !== "Nenhum (100% coberto)" ? (
                         <span>{p.suggestion}</span>
                      ) : (
                         <span className="text-emerald-500 flex items-center gap-1">✅ 100% Coberto</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
