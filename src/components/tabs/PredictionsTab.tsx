import React, { useMemo } from "react";
import { Draw } from "../../types";
import { StatsEngine } from "../../core/stats";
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
  AlertTriangle,
} from "lucide-react";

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
  generateNewGames,
}) => {
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [templateTypeFilter, setTemplateTypeFilter] =
    React.useState<string>("all");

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

  const highAlerts = alerts.filter((a: any) => a.severity === "high");
  const mediumAlerts = alerts.filter((a: any) => a.severity === "medium");

  // Alertas de Templates (Atraso > Média e Alta Consistência)
  const templateAlerts = useMemo(() => {
    if (!analysis.templateRanking) return [];
    return analysis.templateRanking
      .filter(
        (t: any) =>
          t.count >= 3 &&
          t.currentDelay > t.expectedInterval &&
          t.avgRealSpacing > 0 &&
          t.currentDelay > t.avgRealSpacing &&
          t.confidence >= 40 // Templates são mais complexos, baixamos levemente a confiança mínima
      )
      .sort(
        (a: any, b: any) =>
          b.currentDelay / b.expectedInterval -
          a.currentDelay / a.expectedInterval
      )
      .slice(0, 6);
  }, [analysis.templateRanking]);

  // Collect alerts ONLY from MOST FREQUENT categories (above average)
  const allClusterAlerts = useMemo(() => {
    // Calculate averages for pairs and trios to filter only "above average" (most frequent)
    const pairsAvg = pairs
      ? pairs.reduce((a: number, b: any) => a + b.count, 0) /
        (pairs.length || 1)
      : 0;
    const triosAvg = trios
      ? trios.reduce((a: number, b: any) => a + b.count, 0) /
        (trios.length || 1)
      : 0;

    // Filter only ABOVE AVERAGE (most frequent) for pairs and trios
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

    // Order: Duplas, Trincas, Quadras, Repetições, Seq D2, Seq D3 (as requested)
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

  // Apply type filter
  const filteredAlerts =
    typeFilter === "all"
      ? allClusterAlerts
      : allClusterAlerts.filter((a) => a.type === typeFilter);

  // Fixed order for filter buttons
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

  // Logic for recommended numbers - TOP 30
  const recommendations = useMemo(() => {
    const frequencies = StatsEngine.calculateFrequencies(draws);
    const delaysMap: Record<number, number> = {};
    numberDelays.forEach((item: any) => (delaysMap[item.number] = item.delay));

    const last10 = draws.slice(-10);
    const numbersInLast10 = new Set<number>();
    last10.forEach((r) => r.dezenas.forEach((n) => numbersInLast10.add(n)));

    // Calculate zone bonus based on zone failures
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
      const bonus = failures * 3; // 3 pontos por falha
      for (let n = zone.range[0]; n <= zone.range[1]; n++) {
        zoneBonus[n] = bonus;
      }
    });

    const scores: Record<number, number> = {};
    for (let i = 1; i <= 60; i++) {
      scores[i] = 0;
      scores[i] += (frequencies[i] / draws.length) * 35; // Frequência histórica
      scores[i] += (delaysMap[i] || 0) * 1.8; // Atraso
      if (numbersInLast10.has(i)) scores[i] += 12; // Recência
      if (missingInCycle.includes(i)) scores[i] += 25; // Faltante no ciclo
      scores[i] += zoneBonus[i] || 0; // Bonus de zona com falhas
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
      case "Repetições":
        return <Repeat size={12} />;
      case "Duplas":
        return <Layers size={12} />;
      case "Trincas":
        return <Zap size={12} />;
      case "Quadras":
        return <Target size={12} />;
      case "Quinas":
        return <Star size={12} />;
      default:
        return <Clock size={12} />;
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
              <Zap className="text-emerald-400" size={32} /> PAINEL DE PREVISÕES
              PRO
            </h2>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-2">
              Inteligência Analítica em Tempo Real • Concurso #
              {lastDraw.concurso + 1}
            </p>
          </div>
          <div className="flex gap-4">
            <div className="bg-emerald-500/10 border border-emerald-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></div>
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                Motor Ativo
              </span>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 px-5 py-3 rounded-2xl backdrop-blur-md flex items-center gap-3">
              <ShieldCheck size={16} className="text-amber-400" />
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest">
                {allClusterAlerts.length} Alertas
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: System Alerts & Missing */}
        <div className="lg:col-span-1 space-y-6">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 px-2">
            <AlertCircle size={14} className="text-orange-500" /> Alertas de
            Padrões
          </h3>

          <div className="space-y-3">
            {highAlerts.length > 0 ? (
              highAlerts.map((a: any, i: number) => (
                <div
                  key={i}
                  className="bg-red-50/80 border border-red-100 p-4 rounded-2xl flex items-center gap-4 group"
                >
                  <div className="bg-red-500 text-white p-2 rounded-xl">
                    <Zap size={18} fill="currentColor" />
                  </div>
                  <div>
                    <div className="text-[9px] font-black text-red-600 uppercase">
                      {a.category}
                    </div>
                    <div className="text-xs font-black text-slate-800">
                      {a.message}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 bg-slate-100/50 rounded-2xl border border-dashed border-slate-200 text-center text-[10px] font-bold text-slate-400 uppercase">
                Nenhum alerta de alta prioridade
              </div>
            )}

            {mediumAlerts.map((a: any, i: number) => (
              <div
                key={i}
                className="bg-amber-50/80 border border-amber-100 p-4 rounded-2xl flex items-center gap-4"
              >
                <div className="bg-amber-500 text-white p-2 rounded-xl">
                  <AlertCircle size={18} />
                </div>
                <div>
                  <div className="text-[9px] font-black text-amber-600 uppercase">
                    {a.category}
                  </div>
                  <div className="text-xs font-black text-slate-800">
                    {a.message}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: UNIFIED Cluster Alerts List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col gap-4">
              <div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Hash size={14} className="text-purple-500" /> Alertas de
                  Agrupamentos
                </h3>
                <p className="text-[9px] text-slate-400 mt-1 font-bold">
                  Padrões estatísticos com atraso superior à expectativa
                  matemática
                </p>
              </div>

              <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1 flex-wrap">
                <button
                  onClick={() => setTypeFilter("all")}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                    typeFilter === "all"
                      ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  Todos ({allClusterAlerts.length})
                </button>
                {availableTypes.map((type) => {
                  const count = allClusterAlerts.filter(
                    (a) => a.type === type
                  ).length;
                  return (
                    <button
                      key={type}
                      onClick={() => setTypeFilter(type)}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                        typeFilter === type
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                          : "text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      {type} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Header */}
            <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 grid grid-cols-12 gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-1">#</div>
              <div className="col-span-2">Tipo</div>
              <div className="col-span-3">Padrão</div>
              <div className="col-span-2 text-center">Pressão</div>
              <div className="col-span-2 text-center">Atraso</div>
              <div className="col-span-2 text-center">Médias</div>
            </div>

            {/* Scrollable List */}
            <div className="max-h-[500px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
              {filteredAlerts.map((item, i) => (
                <div
                  key={`${item.type}-${item.key}-${i}`}
                  className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition group"
                >
                  <div className="col-span-1 text-[10px] text-slate-300 font-black">
                    {i + 1}
                  </div>
                  <div className="col-span-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-black border ${getColor(
                        item.color
                      )}`}
                    >
                      {getIcon(item.type)} {item.type}
                    </span>
                  </div>
                  <div className="col-span-3">
                    <span className="text-sm font-black text-slate-800">
                      {item.key}
                    </span>
                    <div className="text-[8px] text-slate-400">
                      {item.count}x na história
                    </div>
                  </div>
                  <div className="col-span-2 text-center">
                    <span
                      className={`inline-block px-2 py-1 rounded-lg text-xs font-black ${
                        item.pressure >= 2.5
                          ? "bg-red-500 text-white"
                          : item.pressure >= 2
                          ? "bg-red-100 text-red-700"
                          : item.pressure >= 1.5
                          ? "bg-orange-100 text-orange-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {item.pressure.toFixed(1)}x
                    </span>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="text-sm font-black text-orange-600">
                      {item.currentDelay}
                    </div>
                    <div className="text-[8px] text-slate-400">concursos</div>
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="text-[9px] text-slate-500">
                      Esp:{" "}
                      <span className="font-black">
                        {item.avgExpected.toFixed(0)}
                      </span>
                    </div>
                    <div className="text-[9px] text-blue-500">
                      Real:{" "}
                      <span className="font-black">
                        {item.avgRealSpacing.toFixed(0)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {allClusterAlerts.length === 0 && (
                <div className="p-10 text-center text-slate-400">
                  <Zap size={32} className="mx-auto mb-3 opacity-20" />
                  <p className="text-[10px] font-black uppercase tracking-widest">
                    Nenhum alerta de alta confiança no momento
                  </p>
                  <p className="text-[8px] mt-1">
                    (Atraso {">"} M.Esperada E {">"} Espaçamento Real E
                    Conf≥50%)
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-[9px] text-slate-400 font-bold">
                Total:{" "}
                <span className="text-slate-700 font-black">
                  {allClusterAlerts.length}
                </span>{" "}
                padrões em alerta
              </div>
              <div className="flex gap-3 text-[8px] font-bold">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-red-500"></span> ≥2.5x
                  Crítico
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-red-200"></span> ≥2x Alto
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-orange-200"></span> ≥1.5x
                  Médio
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-amber-200"></span> {"<"}
                  1.5x Baixo
                </span>
              </div>
            </div>
          </div>

          {/* NOVO: Alertas Ranking de Templates */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden mt-6">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Hash size={14} className="text-purple-500" /> Alertas Ranking
                  de Templates
                </h3>
                <p className="text-[9px] text-slate-400 mt-1 font-bold">
                  Templates com atraso superior à média histórica
                </p>
              </div>

              <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm gap-1">
                {["all", "Ouro", "Prata", "Bronze", "Raro"].map((type) => {
                  const count =
                    type === "all"
                      ? templateRankingAlerts.length
                      : templateRankingAlerts.filter(
                          (t: any) => t.classification === type
                        ).length;

                  if (count === 0 && type !== "all") return null;

                  return (
                    <button
                      key={type}
                      onClick={() => setTemplateTypeFilter(type)}
                      className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                        templateTypeFilter === type
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                          : "text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      {type === "all" ? "Todos" : type} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Header Tabela */}
            <div className="bg-slate-50/50 px-4 py-3 border-b border-slate-100 grid grid-cols-12 gap-2 text-[9px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-1">#</div>
              <div className="col-span-2">Tipo</div>
              <div className="col-span-3">Padrão</div>
              <div className="col-span-2 text-center">Pressão</div>
              <div className="col-span-2 text-center">Atraso</div>
              <div className="col-span-2 text-center">Médias</div>
            </div>

            <div className="max-h-[500px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
              {filteredTemplateAlerts.map((t: any, i: number) => {
                const pressure = t.currentDelay / t.everyX;
                return (
                  <div
                    key={i}
                    className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-slate-50 transition group"
                  >
                    {/* # */}
                    <div className="col-span-1 text-[10px] text-slate-300 font-black">
                      {i + 1}
                    </div>

                    {/* Tipo */}
                    <div className="col-span-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-black border ${
                          t.classification === "Ouro"
                            ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                            : t.classification === "Prata"
                            ? "bg-slate-200 text-slate-700 border-slate-300"
                            : t.classification === "Bronze"
                            ? "bg-orange-100 text-orange-700 border-orange-200"
                            : "bg-indigo-100 text-indigo-700 border-indigo-200"
                        }`}
                      >
                        {t.classification}
                      </span>
                    </div>

                    {/* Padrão */}
                    <div className="col-span-3">
                      <span className="text-[11px] font-black text-slate-800 leading-tight block">
                        {t.name}
                      </span>
                      <div className="text-[8px] text-slate-400 mt-0.5">
                        {t.count}x na história
                      </div>
                    </div>

                    {/* Pressão */}
                    <div className="col-span-2 text-center">
                      <span
                        className={`inline-block px-2 py-1 rounded-lg text-xs font-black ${
                          pressure >= 2.5
                            ? "bg-red-500 text-white"
                            : pressure >= 2
                            ? "bg-red-100 text-red-700"
                            : pressure >= 1.5
                            ? "bg-orange-100 text-orange-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {pressure.toFixed(1)}x
                      </span>
                    </div>

                    {/* Atraso */}
                    <div className="col-span-2 text-center">
                      <div className="text-sm font-black text-orange-600">
                        {t.currentDelay}
                      </div>
                      <div className="text-[8px] text-slate-400">concursos</div>
                    </div>

                    {/* Médias */}
                    <div className="col-span-2 text-center">
                      <div className="text-[9px] text-slate-500">
                        Esp: <span className="font-black">{t.everyX}</span>
                      </div>
                      {t.avgRealSpacing ? (
                        <div className="text-[9px] text-blue-500">
                          Real:{" "}
                          <span className="font-black">
                            {t.avgRealSpacing.toFixed(0)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              {filteredTemplateAlerts.length === 0 && (
                <div className="p-8 text-center text-slate-400">
                  <span className="text-[10px] font-bold uppercase">
                    Nenhum template deste tipo em alerta
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-[9px] text-slate-400 font-bold">
                Total:{" "}
                <span className="text-slate-700 font-black">
                  {templateRankingAlerts.length}
                </span>{" "}
                templates em alerta
              </div>
              <div className="flex gap-3 text-[8px] font-bold">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-red-500"></span> ≥2.5x
                  Crítico
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-red-200"></span> ≥2x Alto
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-orange-200"></span> ≥1.5x
                  Médio
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded bg-amber-200"></span> {"<"}
                  1.5x Baixo
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SEÇÃO CENTRAL ESTENDIDA: PREVISÕES, ATRASOS E SUGESTÕES */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 my-8">
        {/* 1. Números Recomendados (Destaque Principal) */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 xl:col-span-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-5">
            <Target size={150} />
          </div>
          <h4 className="text-sm font-black text-slate-800 uppercase italic tracking-widest mb-6 flex items-center gap-2 border-b pb-4 relative z-10">
            <Target size={18} className="text-emerald-500" /> Números
            Recomendados (Top 30) (Baseado nos 10 últimos)
          </h4>
          <div className="grid grid-cols-6 md:grid-cols-10 lg:grid-cols-15 gap-2 mb-4 relative z-10">
            {recommendations.top30.map((item: any) => (
              <div
                key={item.n}
                title={`Score: ${item.score.toFixed(1)} | ${
                  item.isInside ? "DENTRO" : "FORA"
                } | ${item.isMissing ? "Faltante no Ciclo" : ""}`}
                className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all hover:scale-110 cursor-help border ${
                  item.isInside
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 border-emerald-400"
                    : "bg-white text-slate-700 border-slate-200 hover:border-blue-400"
                } ${
                  item.isMissing ? "ring-2 ring-yellow-400 ring-offset-2" : ""
                }`}
              >
                <span className="text-sm font-black">
                  {String(item.n).padStart(2, "0")}
                </span>
                <span className="text-[8px] font-bold opacity-70">
                  {item.score.toFixed(0)}pts
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-4 text-[9px] font-bold uppercase justify-center relative z-10">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-emerald-500"></span> Dentro
              (Recente)
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-white border border-slate-300"></span>{" "}
              Fora (Frio)
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded bg-yellow-400 ring-1 ring-yellow-400 ring-offset-1"></span>{" "}
              Faltante no Ciclo
            </div>
          </div>
        </div>

        {/* 2. Atrasos Ranking Simples (Atomic) - NOVO */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
          <h4 className="text-xs font-black text-slate-800 uppercase italic tracking-widest mb-6 flex items-center gap-2 border-b pb-4">
            <Clock size={16} className="text-blue-500" /> Atrasos Ranking
            Simples
          </h4>
          <div className="overflow-y-auto max-h-[300px] custom-scrollbar space-y-2">
            {React.useMemo(() => {
              // Calcular on-the-fly se não vier no analysis
              const atomic =
                analysis.atomicStats ||
                StatsEngine.analyzeAtomicPatterns(draws);
              // Filtrar apenas os que estão atrasados (Current Delay > Average)
              return atomic
                .filter(
                  (s: any) => s.currentDelay > s.avgInterval && s.frequency < 20
                ) // Only frequent enough to matter
                .sort(
                  (a: any, b: any) =>
                    b.currentDelay / b.avgInterval -
                    a.currentDelay / a.avgInterval
                );
            }, [draws, analysis.atomicStats]).map((stat: any, i: number) => (
              <div
                key={i}
                className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100"
              >
                <div className="flex flex-col">
                  <span className="text-xs font-black text-slate-700">
                    {stat.key.replace(/_de_/g, " de ")}
                  </span>
                  <span className="text-[9px] text-slate-400">
                    Média: {stat.avgInterval.toFixed(1)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-black text-blue-600">
                    {stat.currentDelay}
                  </span>
                  <span className="text-[8px] block text-slate-400 uppercase">
                    atual
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Atraso Crítico Individual + Faltantes */}
        <div className="space-y-6">
          {/* Atraso Individual */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
            <h4 className="text-xs font-black text-slate-800 uppercase italic tracking-widest mb-4 flex items-center gap-2 border-b pb-4">
              <Clock size={16} className="text-orange-500" /> Atraso Individual
              (Top 10)
            </h4>
            <div className="grid grid-cols-5 gap-2">
              {numberDelays.slice(0, 10).map((item: any) => (
                <div
                  key={item.number}
                  className="flex flex-col items-center p-2 bg-slate-50 rounded-lg border border-slate-100"
                >
                  <span className="text-xs font-black text-slate-800">
                    {String(item.number).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] font-bold text-orange-600">
                    {item.delay}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Faltantes */}
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
            <h4 className="text-xs font-black text-emerald-600 uppercase mb-4 tracking-widest flex items-center gap-2 border-b pb-4">
              <Target size={16} /> Faltantes no Ciclo
            </h4>
            {missingInCycle.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {missingInCycle.map((n: number) => (
                  <div
                    key={n}
                    className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 border border-orange-200 flex items-center justify-center font-black text-xs shadow-sm"
                  >
                    {String(n).padStart(2, "0")}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-emerald-600 font-bold bg-emerald-50 p-2 rounded-lg text-center">
                Ciclo Fechado!
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 3. Recommendations & Filters */}
      <div className="grid grid-cols-1 gap-6">
        {/* Filtros de Segurança */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
          <h4 className="text-xs font-black text-slate-800 uppercase italic tracking-widest mb-4 flex items-center gap-2 border-b pb-4">
            <TrendingUp size={16} className="text-blue-500" /> Filtros de
            Segurança
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {analysis.patternData &&
              [
                "sum",
                "odds",
                "primes",
                "fibonacci",
                "mult3",
                "frame",
                "repeated",
                "zeros",
                "sameEnding",
                "sameEnding3",
                "consecutive",
                "insideOutside",
              ].map((key) => {
                const data = analysis.patternData[key];
                if (!data) return null;

                // Sort recommended and extra by distribution count (descending)
                const sortedRec = [...data.recommended].sort(
                  (a: any, b: any) =>
                    (data.distribution[b] || 0) - (data.distribution[a] || 0)
                );
                const sortedExtra = [...data.extra].sort(
                  (a: any, b: any) =>
                    (data.distribution[b] || 0) - (data.distribution[a] || 0)
                );

                // Calculate percentages
                const total =
                  key === "repeated"
                    ? draws.length - 1
                    : key === "insideOutside"
                    ? draws.length - 10
                    : draws.length;
                const recSum = data.recommended.reduce(
                  (acc: number, v: any) => acc + (data.distribution[v] || 0),
                  0
                );
                const extraSum = data.extra.reduce(
                  (acc: number, v: any) => acc + (data.distribution[v] || 0),
                  0
                );

                const recPct =
                  total > 0 ? ((recSum / total) * 100).toFixed(1) : "0";
                const extraPct =
                  total > 0 ? ((extraSum / total) * 100).toFixed(1) : "0";
                const totalPct =
                  total > 0
                    ? (((recSum + extraSum) / total) * 100).toFixed(1)
                    : "0";

                return (
                  <div
                    key={key}
                    className="bg-slate-50 p-3 rounded-xl hover:bg-blue-50 transition border border-slate-100"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-black text-slate-700 flex items-center gap-2">
                        <span className="text-xl">{data.emoji}</span>{" "}
                        {data.name}
                      </span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap mb-2">
                      {sortedRec.map((v: any) => (
                        <span
                          key={v}
                          className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded font-bold"
                        >
                          {v}
                        </span>
                      ))}
                      {sortedExtra.length > 0 && (
                        <span className="text-[9px] text-slate-300 self-center">
                          |
                        </span>
                      )}
                      {sortedExtra.map((v: any) => (
                        <span
                          key={v}
                          className="text-[10px] bg-violet-100 text-violet-700 px-1.5 py-0.5 rounded font-bold"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                    <div className="text-[9px] text-slate-400 font-bold">
                      <span className="text-emerald-600">{recPct}%</span> +{" "}
                      <span className="text-violet-600">{extraPct}%</span> ={" "}
                      <span className="text-blue-600">{totalPct}%</span>
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="mt-4 p-2 bg-slate-100 rounded-lg text-[9px] text-slate-500 font-medium text-center flex justify-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded bg-emerald-100"></span> Rec.
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded bg-violet-100"></span> Raros
            </span>
            <span className="text-blue-600 font-bold">
              Base: {draws.length} sorteios
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
