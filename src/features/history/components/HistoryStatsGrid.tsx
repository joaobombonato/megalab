import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface StatsStatus {
    confirmed: boolean;
    rare: boolean;
    rarissimo: boolean;
    pct: string;
    medal: string | null;
}

interface HistoryStatsGridProps {
    draw: any;
    statsStatus: Record<string, StatsStatus>;
    constants: any;
    prevNumbers: number[];
    draws: any[];
    actualIdx: number;
}

export const HistoryStatsGrid: React.FC<HistoryStatsGridProps> = ({ 
    draw, 
    statsStatus, 
    constants, 
    prevNumbers, 
    draws, 
    actualIdx 
}) => {
    // Calculos Locais
    const sum = draw.dezenas.reduce((a: number, b: number) => a + b, 0);
    const odds = draw.dezenas.filter((n: number) => n % 2 !== 0).length;
    const primes = draw.dezenas.filter((n: number) => constants.PRIMES.includes(n)).length;
    const fib = draw.dezenas.filter((n: number) => constants.FIBONACCI.includes(n)).length;
    const mult3 = draw.dezenas.filter((n: number) => constants.MULT3.includes(n)).length;
    const frame = draw.dezenas.filter((n: number) => constants.FRAME.includes(n)).length;
    const repeated = draw.dezenas.filter((n: number) => prevNumbers.includes(n)).length;
    
    const zeros = draw.dezenas.filter((n: number) => n % 10 === 0).length;
    const endings: Record<number, number> = {};
    draw.dezenas.forEach((n: number) => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
    const sameEnd = Object.values(endings).filter(c => c >= 2).length;
    
    let consec = 0;
    for (let i = 1; i < draw.dezenas.length; i++) {
        if (draw.dezenas[i] - draw.dezenas[i-1] === 1) consec++;
    }

    const usedLines = new Set(draw.dezenas.map((n: number) => Math.floor((n-1)/10)));
    const emptyLines = 6 - usedLines.size;
    
    const usedCols = new Set(draw.dezenas.map((n: number) => n % 10));
    const emptyCols = 10 - usedCols.size;
    
    const getQuadrant = (n: number) => {
        const row = Math.floor((n-1)/10);
        const col = (n-1) % 10;
        if (row < 3 && col < 5) return 0;
        if (row < 3 && col >= 5) return 1;
        if (row >= 3 && col < 5) return 2;
        return 3;
    };
    const usedQuads = new Set(draw.dezenas.map((n: number) => getQuadrant(n)));
    const emptyQuads = 4 - usedQuads.size;
    
    // Inside/Outside calculation (D10)
    let outside = 0;
    if (actualIdx >= 10) {
        const last10 = draws.slice(actualIdx - 10, actualIdx);
        const numbersInLast10 = new Set<number>();
        last10.forEach(d => d.dezenas.forEach((n: number) => numbersInLast10.add(n)));
        outside = draw.dezenas.filter((n: number) => !numbersInLast10.has(n)).length;
    } else {
         outside = 6;
    }

    // Helpers
    const getCardClass = (key: string) => {
        const status = statsStatus[key];
        if (!status) return "bg-slate-50 border-slate-100 text-slate-800";
        if (status.confirmed) return "bg-emerald-50 border-emerald-400 ring-2 ring-emerald-200 animate-pulse text-emerald-800 shadow-md";
        if (status.rare) return "bg-amber-50 border-amber-200 text-amber-700";
        if (status.rarissimo) return "bg-pink-50 border-pink-300 text-pink-700";
        return "bg-slate-50 border-slate-100 text-slate-800";
    };

    const getIcon = (key: string) => {
        const status = statsStatus[key];
        if (!status) return null;
        
        return (
          <>
              {status.confirmed && <AlertTriangle size={10} className="text-emerald-600 ml-1 inline-block" />}
              {status.medal && <span className="text-base ml-1 inline-block leading-none" title="Ranking">{status.medal}</span>}
          </>
        );
    }
    
    const getPct = (key: string) => {
        const status = statsStatus[key];
        if (!status || !status.pct) return null;
        let colorClass = 'text-emerald-600';
        if (status.rarissimo) colorClass = 'text-pink-600';
        else if (status.rare) colorClass = 'text-amber-500';
        else if (status.confirmed) colorClass = 'text-emerald-600';
        return <span className={`text-[10px] font-bold ${colorClass}`}>{status.pct}%</span>;
    };

    const StatusCard = ({ label, value, id }: { label: string, value: string | number, id: string }) => (
        <div className={`p-2 rounded-lg border text-center ${getCardClass(id)}`}>
            <div className="text-[9px] font-bold opacity-70 uppercase">{label}</div>
            <div className="text-sm font-black flex items-center justify-center gap-1">
                {value} {getIcon(id)}
            </div>
            {getPct(id)}
        </div>
    );

    return (
        <div className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-7 gap-3 mb-4">
                <StatusCard label="Soma" value={sum} id="sum" />
                <StatusCard label="Ímpares" value={odds} id="odds" />
                <StatusCard label="Primos" value={primes} id="primes" />
                <StatusCard label="Fibonacci" value={fib} id="fibonacci" />
                <StatusCard label="Múlt. 3" value={mult3} id="mult3" />
                <StatusCard label="Moldura" value={frame} id="frame" />
                <StatusCard label="Repetidos" value={repeated} id="repeated" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
                <StatusCard label="Finais Zero" value={zeros} id="zeros" />
                <StatusCard label="Finais Iguais" value={sameEnd} id="sameEnding" />
                <StatusCard label="Consecutivos" value={consec} id="consecutive" />
                <StatusCard label="Fora (D10)" value={outside} id="insideOutside" />
                <StatusCard label="Lin. Vazias" value={emptyLines} id="emptyLines" />
                <StatusCard label="Col. Vazias" value={emptyCols} id="emptyCols" />
                <StatusCard label="Quad. Vazios" value={emptyQuads} id="emptyQuads" />
            </div>
        </div>
    );
};
