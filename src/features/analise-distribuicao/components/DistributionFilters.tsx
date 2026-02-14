import React from 'react';
import { Filter } from 'lucide-react';

interface DistributionFiltersProps {
    limit: number;
    setLimit: (v: number) => void;
    year: number;
    setYear: (v: number) => void;
    month: number;
    setMonth: (v: number) => void;
    day: number;
    setDay: (v: number) => void;
    years: number[];
}

export const DistributionFilters: React.FC<DistributionFiltersProps> = ({
    limit, setLimit, year, setYear, month, setMonth, day, setDay, years
}) => {
    return (
        <div className="flex flex-wrap gap-2 items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
            <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase mr-2">
                <Filter size={14} /> Filtros
            </div>
            <select value={limit} onChange={e => setLimit(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                <option value={0}>Todos Sorteios</option>
                <option value={10}>Últimos 10</option>
                <option value={25}>Últimos 25</option>
                <option value={50}>Últimos 50</option>
                <option value={100}>Últimos 100</option>
            </select>
            <select value={year} onChange={e => setYear(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                <option value={0}>Ano: Todos</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={month} onChange={e => setMonth(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                <option value={0}>Mês: Todos</option>
                {Array.from({length: 12}, (_, i) => i + 1).map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={day} onChange={e => setDay(Number(e.target.value))} className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500">
                <option value={0}>Dia: Todos</option>
                {Array.from({length: 31}, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
        </div>
    );
};
