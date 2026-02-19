import { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { StatsEngine } from '../../../core/stats/index';
import { ZonesEngine } from '../../../core/zones/index';
import { DistributionEngine } from '../../../core/distribution/index';
import { PATTERN_CONFIGS } from '../../../core/alerts/constants';

export const usePredictions = (draws: Draw[], analysis: any) => {
    const [typeFilter, setTypeFilter] = useState<string>("all");
    const [templateTypeFilter, setTemplateTypeFilter] = useState<string>("all");
    const [rankingFilter, setRankingFilter] = useState<string>("all");

    // Cores para UI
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

    // Alertas de Templates (Modelos de Composição)
    const templateRankingAlerts = useMemo(() => {
        if (!analysis?.templateRanking) return [];
        return analysis.templateRanking
            .filter((t: any) => t.currentDelay > t.everyX)
            .sort((a: any, b: any) => b.currentDelay / b.everyX - a.currentDelay / a.everyX);
    }, [analysis?.templateRanking]);

    const filteredTemplateAlerts = useMemo(() => {
        if (templateTypeFilter === "all") return templateRankingAlerts;
        return templateRankingAlerts.filter((t: any) => t.classification === templateTypeFilter);
    }, [templateRankingAlerts, templateTypeFilter]);

    // Alertas de Padrões Consolidados (Status + Atômicos)
    const consolidatedPatternsAlerts = useMemo(() => {
        if (!analysis) return [];
        const baseAlerts = (analysis.alerts || []).map((a: any) => ({
            ...a,
            badge: 'STATUS'
        }));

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
    }, [analysis, draws]);

    const highAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "high");
    const mediumAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "medium");
    const lowAlerts = consolidatedPatternsAlerts.filter((a: any) => a.severity === "low");

    // Alertas de Agrupamentos (Cluster Alerts)
    const allClusterAlerts = useMemo(() => {
        if (!analysis) return [];
        const { pairs, trios, quadras, specificRepeats, seq2, seq3 } = analysis;

        const pairsAvg = pairs ? pairs.reduce((a: number, b: any) => a + b.count, 0) / (pairs.length || 1) : 0;
        const triosAvg = trios ? trios.reduce((a: number, b: any) => a + b.count, 0) / (trios.length || 1) : 0;

        const pairsFiltered = (pairs || []).filter((p: any) => p.count > pairsAvg);
        const triosFiltered = (trios || []).filter((t: any) => t.count > triosAvg);

        const filterFn = (list: any[], type: string, icon: string, color: string) =>
            (list || [])
                .filter((item: any) =>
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
            ...filterFn((quadras || []).filter((q: any) => q.count >= 2), "Quadras", "target", "indigo"),
            ...filterFn(specificRepeats || [], "Repetições", "repeat", "emerald"),
            ...filterFn((seq2 || []).filter((s: any) => s.count >= 15), "Seq. D2", "clock", "orange"),
            ...filterFn(seq3 || [], "Seq. D3", "clock", "amber"),
        ];

        return all.sort((a, b) => b.pressure - a.pressure);
    }, [analysis]);

    const filteredAlerts = useMemo(() => {
        return typeFilter === "all" ? allClusterAlerts : allClusterAlerts.filter((a) => a.type === typeFilter);
    }, [typeFilter, allClusterAlerts]);

    const typeOrder = ["Duplas", "Trincas", "Quadras", "Repetições", "Seq. D2", "Seq. D3"];
    const availableTypes = useMemo(() => {
        const existing = new Set(allClusterAlerts.map((a) => a.type));
        return typeOrder.filter((t) => existing.has(t));
    }, [allClusterAlerts]);

    // Helpers de Formatação
    const formatZonePattern = (pattern: string) => {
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
        return pattern.split('-').map((count, idx) => `Q${idx + 1}-${count}`).join(', ');
    };

    // Alertas de Rankings (Zonas + Quadrantes)
    const rankingAlerts = useMemo(() => {
        const alerts: any[] = [];
        
        // Zonas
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
        
        // Quadrantes
        const quadRanking = DistributionEngine.calculateGabaritoRanking(draws, DistributionEngine.getQuadrantGabarito);
        if (quadRanking && quadRanking.length > 0) {
            let cumPct = 0;
            quadRanking.forEach((r, idx) => {
                const pct = parseFloat(r.freq);
                cumPct += pct;
                const tier = cumPct <= 40 ? 'Ouro' : cumPct <= 70 ? 'Prata' : 'Bronze';
                const everyX = draws.length / r.count;
                const pressure = r.currentDelay / everyX;
                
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

    // Recomendações e Scores
    const recommendations = useMemo(() => {
        if (!analysis) return { top30: [], numbersInLast10: new Set<number>() };
        const { missingInCycle, numberDelays, zoneFailures } = analysis;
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
    }, [draws, analysis]);

    return {
        // State
        state: {
            typeFilter, setTypeFilter,
            templateTypeFilter, setTemplateTypeFilter,
            rankingFilter, setRankingFilter
        },
        // Data & Alerts
        data: {
            templateRankingAlerts,
            filteredTemplateAlerts,
            highAlerts,
            mediumAlerts,
            lowAlerts,
            allClusterAlerts,
            filteredAlerts,
            availableTypes,
            rankingAlerts,
            totalAlertsCount,
            recommendations,
            colors,
            PATTERN_CONFIGS,
            numberDelays: analysis?.numberDelays || [],
            missingInCycle: analysis?.missingInCycle || [],
            patternData: analysis?.patternData || {}
        }
    };
};
