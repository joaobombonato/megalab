import { useState, useMemo } from 'react';
import { Draw } from '../../../types';
import { MultiNumberStats } from '../../../core/clusters';

export const useFrequency = (draws: Draw[], analysis: any) => {
    const [selectedYear, setSelectedYear] = useState<number>(0);
    const [selectedMonth, setSelectedMonth] = useState<number>(0);
    const [selectedDay, setSelectedDay] = useState<number>(0);
    const [limit, setLimit] = useState<number>(0);

    const parseDate = (dateStr: string) => {
        if (!dateStr) return new Date();
        const parts = dateStr.split('/');
        return parts.length === 3
            ? new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
            : new Date(dateStr);
    };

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

    const avgFreq = Object.values(freqStats.freq).reduce((a, b) => a + b, 0) / 60;
    const monthNames = ['Todos', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

    const splitByAvg = (list: MultiNumberStats[], ascending = false) => {
        if (!list) return [];
        const avg = list.reduce((a, b) => a + b.count, 0) / (list.length || 1);
        if (ascending) {
            return list.filter(i => i.count <= avg).sort((a, b) => a.count - b.count);
        }
        return list.filter(i => i.count > avg).sort((a, b) => b.count - a.count);
    };

    const processedAnalysis = useMemo(() => {
        if (!analysis) return null;
        return {
            filteredSeq2: analysis.seq2.filter((s: any) => s.count >= 15),
            filteredQuadras: analysis.quadras.filter((q: any) => q.count >= 2),
            filteredQuinas: analysis.quinas.filter((q: any) => q.count >= 2),
            pairs: analysis.pairs,
            trios: analysis.trios,
            specificRepeats: analysis.specificRepeats,
            seq3: analysis.seq3
        };
    }, [analysis]);

    return {
        filters: {
            selectedYear, setSelectedYear,
            selectedMonth, setSelectedMonth,
            selectedDay, setSelectedDay,
            limit, setLimit
        },
        data: {
            freqStats,
            recentFreq,
            avgFreq,
            processedAnalysis
        },
        helpers: {
            getHeatColor,
            splitByAvg,
            monthNames
        }
    };
};
