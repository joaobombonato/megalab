import React from 'react';
import { HistoryDrawHeader } from './HistoryDrawHeader';
import { HistoryStatsGrid } from './HistoryStatsGrid';
import { HistoryRankingsGrid } from './HistoryRankingsGrid';
import { CyclesEngine } from '../../../core/cycles/index';
import { StatsEngine } from '../../../core/stats/index';

interface HistoryDrawCardProps {
    draw: any;
    draws: any[];
    actualIdx: number;
    closedContests: Set<number>;
    rankingsCache: any;
    retroactiveStatus: any;
    CONSTANTS: any;
}

export const HistoryDrawCard: React.FC<HistoryDrawCardProps> = ({ 
    draw, 
    draws, 
    actualIdx, 
    closedContests, 
    rankingsCache, 
    retroactiveStatus,
    CONSTANTS
}) => {
    const prevResult = actualIdx > 0 ? draws[actualIdx - 1] : null;
    const prevNumbers = prevResult ? prevResult.dezenas : [];
    
    // Cycle Logic
    const isClosingDraw = closedContests.has(draw.concurso);
    const closedCyclesList = CyclesEngine.findClosedCycles(draws);
    const cycleIdx = closedCyclesList.findIndex((c: any) => c.contest === draw.concurso);

    // Retroactive Data
    const rowStatus = retroactiveStatus[draw.concurso];
    const statsStatus = rowStatus?.stats || {};
    const messages = rowStatus?.messages || [];
    const isTemplateConfirmed = rowStatus?.templateConfirmed || false;

    // Delay Calculation
    const composition = actualIdx > 0 ? draws.slice(Math.max(0, actualIdx - 10), actualIdx) : [];
    const getDelay = (num: number) => {
        for (let i = composition.length - 1; i >= 0; i--) {
            if (composition[i].dezenas.includes(num)) return composition.length - i;
        }
        return 'F'; // Return 'F' instead of string 'F' to match type? No, existing logic uses 'F'
    };

    const delayPattern = draw.dezenas.map((n: number) => getDelay(n));
    const templateName = StatsEngine.identifyTemplate(delayPattern);

    return (
        <React.Fragment>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden group hover:border-emerald-200 transition">
                <HistoryDrawHeader 
                    draw={draw} 
                    messages={messages} 
                    isTemplateConfirmed={isTemplateConfirmed} 
                    templateName={templateName}
                    isClosingDraw={isClosingDraw}
                    cycleIdx={cycleIdx}
                    getDelay={getDelay}
                />

                <div className="p-6">
                    <HistoryStatsGrid 
                        draw={draw}
                        statsStatus={statsStatus}
                        constants={CONSTANTS}
                        prevNumbers={prevNumbers}
                        draws={draws}
                        actualIdx={actualIdx}
                    />

                    <HistoryRankingsGrid 
                        draw={draw}
                        rankingsCache={rankingsCache}
                        templateName={templateName}
                        isTemplateConfirmed={isTemplateConfirmed}
                    />
                </div>
            </div>
        </React.Fragment>
    );
};
