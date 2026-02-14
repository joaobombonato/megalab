import React from 'react';
import { Filter } from 'lucide-react';

interface FrequencyFiltersProps {
    filters: {
        limit: number;
        setLimit: (v: number) => void;
        selectedYear: number;
        setSelectedYear: (v: number) => void;
        selectedMonth: number;
        setSelectedMonth: (v: number) => void;
        selectedDay: number;
        setSelectedDay: (v: number) => void;
    };
    years: (number | null)[];
    monthNames: string[];
}

export const FrequencyFilters: React.FC<FrequencyFiltersProps> = ({ filters, years, monthNames }) => {
    return (
        <div className="flex flex-wrap gap-2 items-center bg-slate-800 p-2 rounded-lg border border-slate-700">
            <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
                <Filter size={14} /> Filtros
            </div>
            <select
                value={filters.limit}
                onChange={(e) => filters.setLimit(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
                <option value={0}>Todos Sorteios</option>
                <option value={10}>Últimos 10</option>
                <option value={25}>Últimos 25</option>
                <option value={50}>Últimos 50</option>
                <option value={100}>Últimos 100</option>
            </select>
            <select
                value={filters.selectedYear}
                onChange={(e) => filters.setSelectedYear(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
                <option value={0}>Ano: Todos</option>
                {years.map(y => <option key={y!} value={y!}>{y}</option>)}
            </select>
            <select
                value={filters.selectedMonth}
                onChange={(e) => filters.setSelectedMonth(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
                {monthNames.map((m, i) => <option key={i} value={i}>{i === 0 ? 'Mês: Todos' : m}</option>)}
            </select>
            <select
                value={filters.selectedDay}
                onChange={(e) => filters.setSelectedDay(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
                <option value={0}>Dia: Todos</option>
                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
        </div>
    );
};
