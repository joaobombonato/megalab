import React, { useMemo } from "react";
import { Draw } from "../../types";
import { StatsEngine } from "../../core/stats";
import { ZonesEngine } from "../../core/zones";
import { DistributionEngine } from "../../core/distribution";
import {
  Zap,
  AlertCircle,
  Target,
  TrendingUp,
  Clock,
  Layers,
  Star,
  ShieldCheck,
  Repeat,
  Hash,
  Map,
} from "lucide-react";
import { PATTERN_CONFIGS } from "../../core/alerts";

interface PredictionsTabProps {
  draws: Draw[];
  lastDraw: Draw;
  analysis: any;
  generateNewGames: () => void;
}

export const PredictionsTab: React.FC<PredictionsTabProps> = ({
  draws,
  lastDraw,
  analysis,
  generateNewGames: _generateNewGames,
}) => {
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [templateTypeFilter, setTemplateTypeFilter] =
    React.useState<string>("all");
  const [rankingFilter, setRankingFilter] = React.useState<string>("all");

  const colors: Record<string, string> = {
    amber: 'bg-amber-100 text-amber-700 border-amber-500/30',
    blue: 'bg-blue-100 text-blue-700 border-blue-500/30',
    green: 'bg-green-100 text-green-700 border-green-500/30',
    purple: 'bg-purple-100 text-purple-700 border-purple-500/30',
    teal: 'bg-teal-100 text-teal-700 border-teal-500/30',
    indigo: 'bg-indigo-100 text-indigo-700 border-indigo-500/30',
    orange: 'bg-orange-100 text-orange-700 border-orange-500/30',
    rose: 'bg-rose-100 text-rose-700 border-rose-500/30',
    pink: 'bg-pink-100 text-pink-700 border-pink-500/30',
    cyan: 'bg-cyan-100 text-cyan-700 border-cyan-500/30',
    violet: 'bg-violet-100 text-violet-700 border-violet-500/30'
  };

  const templateRankingAlerts = useMemo(() => {
    if (!analysis.templateRanking) return [];
    return analysis.templateRanking
      .filter((t: any) => t.currentDelay > t.everyX)
      .sort(
        (a: any, b: any) =>
          b.currentDelay / b.everyX - a.currentDelay / a.everyX
      ); // Sort by Pressure desc
  }, [analysis.templateRanking]);

  const filteredTemplateAlerts = useMemo(() => {
    if (templateTypeFilter === "all") return templateRankingAlerts;
    return templateRankingAlerts.filter(
      (t: any) => t.classification === templateTypeFilter
    );
  }, [templateRankingAlerts, templateTypeFilter]);

  if (!analysis) return null;

  const {
    alerts,
    missingInCycle,
    pairs,
    trios,
    seq2,
    seq3,
    quadras,
    numberDelays,
    specificRepeats,
    zoneFailures,
  } = analysis;

  // Consolidar ALERTAS DE PADRÕES (Status + Atômicos de alta pressão)
  const consolidatedPatternsAlerts = useMemo(() => {
    const baseAlerts = (alerts || []).map((a: any) => ({
      ...a,
      badge: 'STATUS'
    }));

    // Pegar comportamentos atômicos com pressão > 1.8
    const atomic = analysis.atomicStats || StatsEngine.analyzeAtomicPatterns(draws);
    const atomicAlerts = atomic
      .filter((s: any) => s.avgInterval > 0 && s.currentDelay / s.avgInterval >= 1.8)
      .map((s: any) => {
        const pressure = s.currentDelay / s.avgInterval;
        return {
          category: 'Comportamento Atômico',
          message: `${s.key.replace(/_de_/g, " de ")} está atrasado há ${s.currentDelay} sorteio(s) (média: ${s.avgInterval.toFixed(1)})`,
          severity: pressure >= 2.5 ? 'high' : 'medium',
          badge: 'ATRASO'
        };
      });

    return [...baseAlerts, ...atomicAlerts].sort((a, b) => {
        if (a.severity === 'high' && b.severity !== 'high') return -1;
        if (a.severity !== 'high' && b.severity === 'high') return 1;
        return 0;
    });
  }, [alerts, analysis.atomicStats, draws]);

  const highAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "high");
  const mediumAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "medium");
  const lowAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "low");


  // Collect alerts ONLY from MOST FREQUENT categories (above average)
  const allClusterAlerts = useMemo(() => {
    const pairsAvg = pairs
      ? pairs.reduce((a: number, b: any) => a + b.count, 0) /
        (pairs.length || 1)
      : 0;
    const triosAvg = trios
      ? trios.reduce((a: number, b: any) => a + b.count, 0) /
        (trios.length || 1)
      : 0;

    const pairsFiltered = (pairs || []).filter((p: any) => p.count > pairsAvg);
    const triosFiltered = (trios || []).filter((t: any) => t.count > triosAvg);

    const filterFn = (list: any[], type: string, icon: string, color: string) =>
      (list || [])
        .filter(
          (item: any) =>
            item.currentDelay > item.avgExpected &&
            item.avgRealSpacing > 0 &&
            item.currentDelay > item.avgRealSpacing &&
            item.confidence >= 50
        )
        .map((item: any) => ({
          ...item,
          type,
          icon,
          color,
          pressure: item.currentDelay / item.avgExpected,
        }));

    const all = [
      ...filterFn(pairsFiltered, "Duplas", "layers", "blue"),
      ...filterFn(triosFiltered, "Trincas", "zap", "purple"),
      ...filterFn(
        (quadras || []).filter((q: any) => q.count >= 2),
        "Quadras",
        "target",
        "indigo"
      ),
      ...filterFn(specificRepeats || [], "Repetições", "repeat", "emerald"),
      ...filterFn(
        (seq2 || []).filter((s: any) => s.count >= 15),
        "Seq. D2",
        "clock",
        "orange"
      ),
      ...filterFn(seq3 || [], "Seq. D3", "clock", "amber"),
    ];

    return all.sort((a, b) => b.pressure - a.pressure);
  }, [specificRepeats, pairs, trios, quadras, seq2, seq3]);

  // Helpers para formatar padrões igual aba Distribuição
  const formatZonePattern = (pattern: string) => {
    // "01-09, 10-19, 20-29" -> "Z1, Z2, Z3"
    return pattern.split(', ').map(z => {
      if (z === '01-09') return 'Z1';
      if (z === '10-19') return 'Z2';
      if (z === '20-29') return 'Z3';
      if (z === '30-39') return 'Z4';
      if (z === '40-49') return 'Z5';
      if (z === '50-59') return 'Z6';
      if (z === '60') return 'Z60';
      return z;
    }).join(', ');
  };

  const formatQuadPattern = (pattern: string) => {
    // "2-1-2-1" -> "Q1-2, Q2-1, Q3-2, Q4-1"
    return pattern.split('-').map((count, idx) => `Q${idx + 1}-${count}`).join(', ');
  };

  // Alertas de Rankings (Zonas Ouro + Quadrantes Ouro/Prata) - NOVA LÓGICA
  const rankingAlerts = useMemo(() => {
    const alerts: any[] = [];
    
    // 1. Zonas - alertar apenas Ouro
    const zonePatterns = ZonesEngine.analyzeZonePatterns(draws);
    if (zonePatterns && zonePatterns.length > 0) {
      const sorted = [...zonePatterns].sort((a, b) => b.count - a.count);
      let cumPct = 0;
      sorted.forEach((p, idx) => {
        const pct = (p.count / draws.length) * 100;
        cumPct += pct;
        const tier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : 'Bronze';
        const everyX = Math.round(draws.length / p.count);
        const pressure = p.currentDelay / everyX;
        
        // Alertar apenas Ouro quando atrasado
        if (tier === 'Ouro' && p.currentDelay > everyX) {
          alerts.push({
            type: 'Zonas',
            pattern: formatZonePattern(p.pattern),
            count: p.count,
            tier,
            rank: idx + 1,
            everyX,
            currentDelay: p.currentDelay,
            pressure,
            color: 'emerald'
          });
        }
      });
    }
    
    // 2. Quadrantes - alertar Ouro e Prata
    const quadRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);
    if (quadRanking && quadRanking.length > 0) {
      let cumPct = 0;
      quadRanking.forEach((r, idx) => {
        const pct = parseFloat(r.freq);
        cumPct += pct;
        const tier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : 'Bronze';
        const everyX = draws.length / r.count;
        const pressure = r.currentDelay / everyX;
        
        // Alertar Ouro e Prata quando atrasados
        if ((tier === 'Ouro' || tier === 'Prata') && r.currentDelay > everyX) {
          alerts.push({
            type: 'Quadrantes',
            pattern: formatQuadPattern(r.name),
            count: r.count,
            tier,
            rank: idx + 1,
            everyX: everyX.toFixed(1),
            currentDelay: r.currentDelay,
            pressure,
            color: 'amber'
          });
        }
      });
    }
    
    return alerts.sort((a, b) => b.pressure - a.pressure);
  }, [draws]);

  const totalAlertsCount = useMemo(() => {
    return consolidatedPatternsAlerts.length + allClusterAlerts.length + templateRankingAlerts.length + rankingAlerts.length;
  }, [consolidatedPatternsAlerts.length, allClusterAlerts.length, templateRankingAlerts.length, rankingAlerts.length]);

  const filteredAlerts =
    typeFilter === "all"
      ? allClusterAlerts
      : allClusterAlerts.filter((a) => a.type === typeFilter);

  const typeOrder = [
    "Duplas",
    "Trincas",
    "Quadras",
    "Repetições",
    "Seq. D2",
    "Seq. D3",
  ];
  const availableTypes = useMemo(() => {
    const existing = new Set(allClusterAlerts.map((a) => a.type));
    return typeOrder.filter((t) => existing.has(t));
  }, [allClusterAlerts]);

  const recommendations = useMemo(() => {
    const frequencies = StatsEngine.calculateFrequencies(draws);
    const delaysMap: Record<number, number> = {};
    numberDelays.forEach((item: any) => (delaysMap[item.number] = item.delay));

    const last10 = draws.slice(-10);
    const numbersInLast10 = new Set<number>();
    last10.forEach((r) => r.dezenas.forEach((n) => numbersInLast10.add(n)));

    const zoneBonus: Record<number, number> = {};
    const zones = [
      { range: [1, 10], idx: 0 },
      { range: [11, 20], idx: 1 },
      { range: [21, 30], idx: 2 },
      { range: [31, 40], idx: 3 },
      { range: [41, 50], idx: 4 },
      { range: [51, 60], idx: 5 },
    ];

    zones.forEach((zone) => {
      const failures = zoneFailures?.zones?.[zone.idx]?.failures || 0;
      const bonus = failures * 3;
      for (let n = zone.range[0]; n <= zone.range[1]; n++) {
        zoneBonus[n] = bonus;
      }
    });

    const scores: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) {
      scores[i] = 0;
      scores[i] += (frequencies[i] / draws.length) * 35;
      scores[i] += (delaysMap[i] || 0) * 1.8;
      if (numbersInLast10.has(i)) scores[i] += 12;
      if (missingInCycle.includes(i)) scores[i] += 25;
      scores[i] += zoneBonus[i] || 0;
    }

    const top30 = Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .map(([n, s]) => ({
        n: parseInt(n),
        score: s,
        isInside: numbersInLast10.has(parseInt(n)),
        isMissing: missingInCycle.includes(parseInt(n)),
      }));

    return { top30, numbersInLast10 };
  }, [draws, missingInCycle, numberDelays, zoneFailures]);

  const getIcon = (type: string) => {
    switch (type) {
      case "Repetições": return <Repeat size={12} />;
      case "Duplas": return <Layers size={12} />;
      case "Trincas": return <Zap size={12} />;
      case "Quadras": return <Target size={12} />;
      case "Quinas": return <Star size={12} />;
      default: return <Clock size={12} />;
    }
  };

  const getColor = (color: string) => {
    const colors: Record<string, string> = {
      emerald: "bg-emerald-100 text-emerald-700 border-emerald-200",
      blue: "bg-blue-100 text-blue-700 border-blue-200",
      purple: "bg-purple-100 text-purple-700 border-purple-200",
      indigo: "bg-indigo-100 text-indigo-700 border-indigo-200",
      rose: "bg-rose-100 text-rose-700 border-rose-200",
      orange: "bg-orange-100 text-orange-700 border-orange-200",
      amber: "bg-amber-100 text-amber-700 border-amber-200",
    };
    return colors[color] || "bg-slate-100 text-slate-700";
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      {/* 1. Dashboard Header */}
      <div className="relative bg-slate-900 p-8 rounded-3xl shadow-2xl overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-600/20 blur-[120px] -mr-48 -mt-48 rounded-full"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h2 className="text-3xl font-black italic tracking-tighter text-white flex items-center gap-3">
              <Zap className="text-emerald-400" size={32} /> PAINEL DE PREVISÕES PRO
            </h2>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">
              Inteligência Analítica em Tempo Real • Concurso #{lastDraw.concurso + 1}
            </p>
          </div>
          <div className="flex gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Motor Ativo</span>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <ShieldCheck size={16} className="text-amber-400" />
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">{totalAlertsCount} Alertas</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: System Alerts & Guide */}
        <div className="lg:col-span-1 space-y-6">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-2">
            <AlertCircle size={14} className="text-orange-500" /> Alertas de Padrões
          </h3>

          <div className="space-y-3">
            {highAlerts.length > 0 ? (
              highAlerts.map((a: any, i: number) => (
                <div key={i} className="bg-red-50/80 border border-red-100 p-4 rounded-2xl flex items-center gap-4 group transition-all hover:scale-[1.02]">
                  <div className="bg-red-500 text-white p-2 rounded-xl shadow-lg shadow-red-500/20"><Zap size={18} fill="currentColor" /></div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <div className="text-[9px] font-black text-red-600 uppercase tracking-tighter">{a.category}</div>
                      <span className="bg-red-200 text-red-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">{a.badge}</span>
                    </div>
                    <div className="text-xs font-black text-slate-800 leading-tight">{a.message}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 bg-slate-100/50 rounded-2xl border border-dashed border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase">
                Nenhum alerta de alta prioridade
              </div>
            )}

            {mediumAlerts.map((a: any, i: number) => (
              <div key={i} className="bg-amber-50/80 border border-amber-100 p-4 rounded-2xl flex items-center gap-4 transition-all hover:scale-[1.02]">
                <div className="bg-amber-500 text-white p-2 rounded-xl shadow-lg shadow-amber-500/20"><AlertCircle size={18} /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className="text-[9px] font-black text-amber-600 uppercase tracking-tighter">{a.category}</div>
                    <span className="bg-amber-200 text-amber-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">{a.badge}</span>
                  </div>
                  <div className="text-xs font-black text-slate-800 leading-tight">{a.message}</div>
                </div>
              </div>
            ))}

            {lowAlerts.map((a: any, i: number) => (
              <div key={i} className="bg-blue-50/80 border border-blue-100 p-4 rounded-2xl flex items-center gap-4 transition-all hover:scale-[1.02] opacity-80 hover:opacity-100">
                <div className="bg-blue-400 text-white p-2 rounded-xl shadow-lg shadow-blue-400/20"><TrendingUp size={18} /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className="text-[9px] font-black text-blue-600 uppercase tracking-tighter">{a.category}</div>
                    <span className="bg-blue-200 text-blue-800 text-[7px] font-black px-1.5 py-0.5 rounded-full">OBSERVAR</span>
                  </div>
                  <div className="text-xs font-black text-slate-700 leading-tight">{a.message}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Guia de Interpretação */}
          <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl relative overflow-hidden text-slate-600">
             <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldCheck size={60} className="text-slate-400" /></div>
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-200 pb-3 mb-5">Guia de Interpretação</h4>
             <div className="grid grid-cols-1 gap-6 relative z-10">
                <div className="space-y-4">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 font-mono border-l-2 border-slate-300 pl-2">Natureza</p>
                    <div className="space-y-3">
                        <div className="flex items-start gap-3">
                            <span className="bg-slate-200 text-slate-700 text-[8px] font-black px-2 py-1 rounded mt-0.5">STATUS</span>
                            <div className="text-[10px] leading-snug"><span className="text-slate-800 font-bold">Equilíbrio:</span> Resultado do último sorteio fora do padrão estatístico.</div>
                        </div>
                        <div className="flex items-start gap-3">
                            <span className="bg-slate-200 text-slate-700 text-[8px] font-black px-2 py-1 rounded mt-0.5">ATRASO</span>
                            <div className="text-[10px] leading-snug"><span className="text-slate-800 font-bold">Pressão:</span> Tempo de espera histórico do padrão (Atraso {">"} Média).</div>
                        </div>
                    </div>
                </div>
                <div className="space-y-4">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 font-mono border-l-2 border-slate-300 pl-2">Intensidade</p>
                    <div className="space-y-3">
                        <div className="flex items-center gap-3">
                            <div className="bg-red-500 text-white p-1.5 rounded-md shadow-sm"><Zap size={12} fill="currentColor" /></div>
                            <div className="text-[10px] leading-snug"><span className="text-red-600 font-bold uppercase">ALTA:</span> Pressão Crítica (≥ 2.5x a média esperada).</div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="bg-amber-500 text-white p-1.5 rounded-md shadow-sm"><AlertCircle size={12} /></div>
                            <div className="text-[10px] leading-snug"><span className="text-amber-600 font-bold uppercase">MÉDIA:</span> Atenção Elevada (≥ 1.8x a média esperada).</div>
                        </div>
                    </div>
                </div>
             </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Agrupamentos & Templates */}
        <div className="lg:col-span-2 space-y-6">
          {/* Agrupamentos */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Hash size={14} className="text-purple-500" /> Alertas de Agrupamentos
                  </h3>
                  <p className="text-[9px] text-slate-400 mt-1 font-bold">Padrões estatísticos com atraso superior à expectativa matemática</p>
                </div>
                <div className="text-amber-600 font-black text-[10px] bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 uppercase tracking-widest">{allClusterAlerts.length} ATIVOS</div>
              </div>
              
              <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
                <button onClick={() => setTypeFilter("all")} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${typeFilter === "all" ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>Todos</button>
                {availableTypes.map((type) => (
                  <button key={type} onClick={() => setTypeFilter(type)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${typeFilter === type ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>
                    {type} ({allClusterAlerts.filter(a => a.type === type).length})
                  </button>
                ))}
              </div>
            </div>
            
            <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-1">#</div>
              <div className="col-span-3">Tipo</div>
              <div className="col-span-3">Padrão</div>
              <div className="col-span-2 text-center">Pressão</div>
              <div className="col-span-1 text-center">Atraso</div>
              <div className="col-span-2 text-center">Médias</div>
            </div>

            <div className="max-h-[350px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
              {filteredAlerts.map((item, i) => (
                <div key={`${item.type}-${item.key}`} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors group">
                  <div className="col-span-1 text-[10px] text-slate-300 font-black italic">{i + 1}</div>
                  <div className="col-span-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${getColor(item.color)} shadow-sm`}>
                      {getIcon(item.type)} {item.type}
                    </span>
                  </div>
                  <div className="col-span-3">
                    <div className="text-sm font-black text-slate-800 tracking-tight">{item.key}</div>
                    <div className="text-[8px] text-slate-400 font-black uppercase">{item.count} ocorrências</div>
                  </div>
                  <div className="col-span-2 text-center">
                    <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${item.pressure >= 2.5 ? "bg-red-500 text-white" : item.pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                      {item.pressure.toFixed(1)}x
                    </span>
                  </div>
                  <div className="col-span-1 text-center font-black text-orange-600 text-sm">{item.currentDelay}</div>
                  <div className="col-span-2 text-center">
                    <div className="text-[9px] text-slate-500 font-black">M.Exp: {item.avgExpected.toFixed(0)}</div>
                    <div className="text-[9px] text-blue-500 font-black">M.Real: {item.avgRealSpacing.toFixed(0)}</div>
                  </div>
                </div>
              ))}
              {allClusterAlerts.length === 0 && (
                <div className="p-12 text-center text-slate-400">
                  <ShieldCheck size={32} className="mx-auto mb-3 opacity-10" />
                  <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed">Nenhum evento crítico de agrupamento<br/>detectado para este concurso</p>
                </div>
              )}
            </div>
          </div>

          {/* Templates */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-6 py-5 border-b border-slate-100 flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Hash size={14} className="text-purple-500" /> Alertas Modelos de Composição (Templates)
                    </h3>
                    <p className="text-[9px] text-slate-400 mt-1 font-bold">Distribuição de dezenas por atrasos relativos</p>
                  </div>
                  <div className="text-amber-600 font-black text-[10px] bg-amber-50 px-2 py-1 rounded-lg border border-amber-100 uppercase tracking-widest">
                    {templateRankingAlerts.length} ATIVOS
                  </div>
                </div>
                
                <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
                  {["all", "Ouro", "Prata", "Bronze", "Raro"].map((type) => {
                    const count = type === "all" ? templateRankingAlerts.length : templateRankingAlerts.filter((t: any) => t.classification === type).length;
                    if (count === 0 && type !== "all") return null;
                    return (
                      <button key={type} onClick={() => setTemplateTypeFilter(type)} className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${templateTypeFilter === type ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" : "text-slate-500 hover:bg-slate-100"}`}>
                        {type === "all" ? "Todos" : type} ({count})
                      </button>
                    );
                  })}
                </div>
            </div>
            
            <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-1">#</div>
              <div className="col-span-2">Classificação</div>
              <div className="col-span-4">Template (D1-D2-D3-D4-D5-D6)</div>
              <div className="col-span-2 text-center">Pressão</div>
              <div className="col-span-3 text-center">Atraso vs Média</div>
            </div>

            <div className="max-h-[350px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
              {filteredTemplateAlerts.slice(0, 15).map((t: any, i: number) => {
                const pressure = t.currentDelay / t.everyX;
                return (
                  <div key={i} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors">
                    <div className="col-span-1 text-[10px] text-slate-300 font-black">{i + 1}</div>
                    <div className="col-span-2">
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border border-slate-100 ${t.classification === 'Ouro' ? 'bg-yellow-100 text-yellow-700' : t.classification === 'Prata' ? 'bg-slate-200 text-slate-700' : 'bg-orange-100 text-orange-700'}`}>
                        {t.classification}
                      </span>
                    </div>
                    <div className="col-span-4">
                      <div className="text-[11px] font-black text-slate-800 tracking-tighter">{t.name}</div>
                      <div className="text-[8px] text-slate-400 font-black uppercase">{t.count} ocorrências</div>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${pressure >= 2.5 ? "bg-red-500 text-white" : pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                        {pressure.toFixed(1)}x
                      </span>
                    </div>
                    <div className="col-span-3 text-center">
                      <div className="text-sm font-black text-orange-600">{t.currentDelay} <span className="text-[8px] text-slate-300 font-sans uppercase">atual</span></div>
                      <div className="text-[9px] text-slate-400 font-black">Média: {t.everyX}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alertas de Rankings (Zonas + Quadrantes) - NOVA SEÇÃO */}
          {rankingAlerts.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col gap-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Map size={14} className="text-indigo-500" /> Alertas de Rankings (Zonas + Quadrantes)
                    </h3>
                    <p className="text-[9px] text-slate-400 mt-1 font-bold">Padrões de distribuição atrasados (Zonas: Ouro | Quadrantes: Ouro+Prata)</p>
                  </div>
                  <div className="text-indigo-600 font-black text-[10px] bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-100 uppercase tracking-widest">
                    {rankingAlerts.length} ATIVOS
                  </div>
                </div>
                
                {/* Filtros */}
                <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
                  <button 
                    onClick={() => setRankingFilter("all")} 
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "all" ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20" : "text-slate-500 hover:bg-slate-100"}`}
                  >
                    Todos ({rankingAlerts.length})
                  </button>
                  <button 
                    onClick={() => setRankingFilter("Zonas")} 
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "Zonas" ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20" : "text-slate-500 hover:bg-slate-100"}`}
                  >
                    Zonas ({rankingAlerts.filter(a => a.type === 'Zonas').length})
                  </button>
                  <button 
                    onClick={() => setRankingFilter("Quadrantes")} 
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all ${rankingFilter === "Quadrantes" ? "bg-amber-500 text-white shadow-md shadow-amber-500/20" : "text-slate-500 hover:bg-slate-100"}`}
                  >
                    Quadrantes ({rankingAlerts.filter(a => a.type === 'Quadrantes').length})
                  </button>
                </div>
              </div>
              
              <div className="bg-slate-50/50 px-4 py-2 border-b border-slate-100 grid grid-cols-12 gap-2 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                <div className="col-span-1">#</div>
                <div className="col-span-2">Tipo</div>
                <div className="col-span-3">Padrão</div>
                <div className="col-span-1">Tier</div>
                <div className="col-span-2 text-center">Pressão</div>
                <div className="col-span-3 text-center">Atraso / Média</div>
              </div>

              <div className="max-h-[250px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
                {rankingAlerts
                  .filter(item => rankingFilter === "all" || item.type === rankingFilter)
                  .map((item, i) => (
                  <div key={`${item.type}-${item.pattern}`} className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition-colors">
                    <div className="col-span-1 text-[10px] text-slate-300 font-black italic">{i + 1}</div>
                    <div className="col-span-2">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black border ${item.type === 'Zonas' ? 'bg-indigo-100 text-indigo-700 border-indigo-200' : 'bg-amber-100 text-amber-700 border-amber-200'} shadow-sm`}>
                        {item.type === 'Zonas' ? <Layers size={10} /> : <Target size={10} />} {item.type}
                      </span>
                    </div>
                    <div className="col-span-3">
                      <div className="text-[11px] font-black text-slate-800 tracking-tight">{item.pattern}</div>
                      <div className="text-[8px] text-slate-400 font-black uppercase">{item.count} ocorrências</div>
                    </div>
                    <div className="col-span-1">
                      <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border ${item.tier === 'Ouro' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' : 'bg-slate-200 text-slate-700 border-slate-300'}`}>
                        {item.tier}
                      </span>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className={`px-2 py-1 rounded-lg text-xs font-black shadow-sm ${item.pressure >= 2.5 ? "bg-red-500 text-white" : item.pressure >= 1.8 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                        {item.pressure.toFixed(1)}x
                      </span>
                    </div>
                    <div className="col-span-3 text-center">
                      <span className="text-sm font-black text-orange-600">{item.currentDelay}</span>
                      <span className="text-[9px] text-slate-400 font-black ml-1">/ {item.everyX}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Atraso Individual */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-xl group">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3">
              <Clock size={14} className="text-orange-500" /> Atraso Individual (Top 10)
            </h4>
            <div className="grid grid-cols-5 md:grid-cols-10 gap-2">
              {numberDelays.slice(0, 10).map((item: any) => (
                <div key={item.number} className="flex flex-col items-center p-2 bg-slate-50 rounded-xl border border-slate-100 transition-all hover:bg-orange-50 hover:border-orange-100 group">
                  <span className="text-xs font-black text-slate-800">{String(item.number).padStart(2, "0")}</span>
                  <span className="text-[10px] font-black text-orange-600 mt-0.5">{item.delay}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Faltantes no Ciclo */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 transition-all hover:shadow-xl group">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3">
              <Target size={14} className="text-emerald-500" /> Faltantes no Ciclo <span className="text-[9px] text-slate-400 normal-case ml-auto font-black">{missingInCycle.length} restantes</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {missingInCycle.length > 0 ? missingInCycle.map((n: number) => (
                <div key={n} className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 text-white shadow-md shadow-orange-500/20 flex items-center justify-center font-black text-[10px] hover:scale-110 transition-transform">
                  {String(n).padStart(2, "0")}
                </div>
              )) : (
                <div className="w-full p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
                  <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest">🏆 Ciclo Fechado!</p>
                </div>
              )}
            </div>
          </div>

          {/* Números Recomendados */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative overflow-hidden transition-all hover:shadow-xl group">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-slate-900 group-hover:scale-110 transition-transform"><Target size={120} /></div>
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-50 pb-3 relative z-10">
              <Target size={14} className="text-emerald-500" /> Números Recomendados (Top 30)
            </h4>
            <div className="grid grid-cols-6 md:grid-cols-10 gap-2 mb-4 relative z-10">
              {recommendations.top30.map((item: any) => (
                <div key={item.n} className={`aspect-square rounded-lg flex flex-col items-center justify-center border-2 transition-all hover:scale-110 shadow-sm ${item.isInside ? "bg-emerald-500 text-white border-emerald-400 shadow-emerald-500/20" : "bg-white text-slate-700 border-slate-100 hover:border-blue-400"} ${item.isMissing ? "ring-2 ring-yellow-400 ring-offset-2" : ""}`}>
                  <span className="text-[11px] font-black">{String(item.n).padStart(2, "0")}</span>
                  <span className="text-[6px] font-black opacity-70 uppercase tracking-tighter">{item.score.toFixed(0)} pts</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 text-[8px] font-black uppercase relative z-10 border-t border-slate-50 pt-4">
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-emerald-500 shadow-sm"></span> DENTRO (ÚLTIMOS 10)</div>
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-white border border-slate-200"></span> FORA (FRIO)</div>
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-md bg-yellow-400 ring-1 ring-yellow-400 ring-offset-1"></span> FALTANTE NO CICLO</div>
            </div>
          </div>
        </div>
      </div>

      {/* SEÇÃO: Filtros de Segurança */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
        <h4 className="text-xs font-black text-slate-800 uppercase italic tracking-widest mb-6 flex items-center gap-2 border-b pb-4">
          <TrendingUp size={16} className="text-blue-500" /> Filtros de Segurança Operacional
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {[
            "sum", "odds", "primes", "fibonacci", "mult3", "frame", "repeated", 
            "zeros", "sameEnding", "consecutive", "insideOutside", "sameEnding3", 
            "emptyLines", "emptyCols", "emptyQuads"
          ].map((key) => {
            const data = analysis.patternData[key];
            if (!data) return null;

            // Restore sorting: Distribution Count (desc)
            const sortedRec = [...data.recommended].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));
            const sortedExtra = [...data.extra].sort((a: any, b: any) => (data.distribution[b] || 0) - (data.distribution[a] || 0));

            const total = key === "repeated" ? draws.length - 1 : key === "insideOutside" ? draws.length - 10 : draws.length;
            const recSum = data.recommended.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
            const extraSum = data.extra.reduce((acc: number, v: any) => acc + (data.distribution[v] || 0), 0);
            const totalPct = (((recSum + extraSum) / total) * 100).toFixed(1);

            const recText = typeof data.minRec === 'string' 
              ? `Jogar de ${data.minRec} a ${data.maxRec}`
              : `Jogar de ${data.minRec} a ${data.maxRec}${data.unit ? ' ' + data.unit : ''}`;

            const config = PATTERN_CONFIGS[key];
            const colorClass = config ? (colors[config.color] || 'bg-emerald-50 text-emerald-700 border-emerald-500/30') : 'bg-emerald-50 text-emerald-700 border-emerald-500/30';

            return (
              <div key={key} className="bg-slate-50 p-4 rounded-2xl hover:bg-white transition-all hover:shadow-xl hover:shadow-slate-200/50 border border-slate-100 group">
                <div className="text-[10px] font-black text-slate-800 flex items-center gap-2 mb-2">
                  <span className="text-xl group-hover:scale-125 transition-transform">{data.emoji}</span> {data.name}
                </div>
                <div className={`px-2 py-1 rounded-lg text-[9px] font-black inline-block mb-3 border shadow-sm ${colorClass}`}>
                  ✅ {recText}
                </div>
                <div className="flex gap-1.5 flex-wrap mb-3">
                    {sortedRec.map((v: any) => <span key={v} className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md font-black font-mono shadow-sm">{v}</span>)}
                    {sortedExtra.length > 0 && <span className="text-slate-300 self-center font-black">|</span>}
                    {sortedExtra.map((v: any) => <span key={v} className="text-[10px] bg-violet-100 text-violet-700 px-2 py-0.5 rounded-md font-black font-mono shadow-sm">{v}</span>)}
                </div>
                <div className="text-[10px] text-slate-400 font-black flex justify-between items-center pt-2 border-t border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-emerald-600 text-xs font-black font-mono">{recSum ? ((recSum / total) * 100).toFixed(0) : 0}%</span> 
                    <span className="text-[8px] uppercase tracking-tighter opacity-70">Cobertura Rec.</span>
                  </div>
                  <span className="text-slate-300 font-bold text-[9px]">Base <span className="font-mono">{totalPct}%</span></span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-6 p-2 bg-slate-100 rounded-lg text-[9px] text-slate-500 font-medium text-center flex justify-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded bg-emerald-100"></span> Rec.
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded bg-violet-100"></span> Raros
          </span>
          <span className="text-blue-600 font-bold uppercase">
            Base Histórica: {draws.length} sorteios
          </span>
        </div>
      </div>
    </div>
  );
};
