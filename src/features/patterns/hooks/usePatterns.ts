import { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { StatsEngine } from '../../../core/stats';
import { PATTERN_CONFIGS } from '../../../core/alerts/constants';

export const usePatterns = (draws: Draw[], analysis: any) => {
    const [templateFilter, setTemplateFilter] = useState('ouro');
    const [showFullList, setShowFullList] = useState(false);

    // Atomic Logic (Simple Patterns)
    const atomicStats = useMemo(() => {
        if (!draws.length) return [];
        return StatsEngine.analyzeAtomicPatterns(draws);
    }, [draws]);

    const { patternData, sumAnalysis, allPatternsAnalysis, templateRanking } = analysis || {};

    const filteredTemplates = useMemo(() => {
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

    const filterStats = useMemo(() => {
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
        const raríssimoCalc = { count: 0, sumFreq: 0 }; // Depreciado na nova lógica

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
    const enhancedPatternsAnalysis = useMemo(() => {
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

    const COLORS: Record<string, string> = {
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

    return {
        state: {
            templateFilter,
            setTemplateFilter,
            showFullList,
            setShowFullList
        },
        data: {
            atomicStats,
            patternData,
            sumAnalysis,
            allPatternsAnalysis: enhancedPatternsAnalysis, // Use the enhanced version
            templateRanking,
            filteredTemplates,
            filterStats
        },
        constants: {
            COLORS,
            PATTERN_CONFIGS
        }
    };
};
