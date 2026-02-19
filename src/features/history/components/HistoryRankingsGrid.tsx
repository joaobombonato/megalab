import React from 'react';
import { DistributionEngine } from '../../../core/distribution/index';

interface HistoryRankingsGridProps {
    draw: any;
    rankingsCache: any;
    templateName: string;
    isTemplateConfirmed: boolean;
}

export const HistoryRankingsGrid: React.FC<HistoryRankingsGridProps> = ({ 
    draw, 
    rankingsCache, 
    templateName, 
    isTemplateConfirmed 
}) => {
    
    // Zonas (Z1-Z6)
    const zoneCountsArr = Array(7).fill(0);
    draw.dezenas.forEach((n: number) => {
        if (n >= 1 && n <= 9) zoneCountsArr[0]++;
        else if (n >= 10 && n <= 19) zoneCountsArr[1]++;
        else if (n >= 20 && n <= 29) zoneCountsArr[2]++;
        else if (n >= 30 && n <= 39) zoneCountsArr[3]++;
        else if (n >= 40 && n <= 49) zoneCountsArr[4]++;
        else if (n >= 50 && n <= 59) zoneCountsArr[5]++;
        else if (n === 60) zoneCountsArr[6]++;
    });
    const zonePattern: string[] = [];
    if (zoneCountsArr[0] > 0) zonePattern.push('01-09');
    if (zoneCountsArr[1] > 0) zonePattern.push('10-19');
    if (zoneCountsArr[2] > 0) zonePattern.push('20-29');
    if (zoneCountsArr[3] > 0) zonePattern.push('30-39');
    if (zoneCountsArr[4] > 0) zonePattern.push('40-49');
    if (zoneCountsArr[5] > 0) zonePattern.push('50-59');
    if (zoneCountsArr[6] > 0) zonePattern.push('60');
    const zonePatternStr = zonePattern.join(', ');
    const zoneFmt = zoneCountsArr.map((cnt, i) => cnt > 0 ? `Z${i === 6 ? '60' : i + 1}-${cnt}` : null).filter(Boolean).join(', ');
    const zoneTierInfo = rankingsCache.zones.get(zonePatternStr);

    // Linhas (L1-L6)
    const rowPattern = DistributionEngine.getRowGabarito(draw.dezenas);
    const rowParts = rowPattern.includes('-') ? rowPattern.split('-') : rowPattern.split('');
    const rowFmt = rowParts.map((cnt: string, i: number) => `L${i + 1}-${cnt}`).join(', ');
    const rowTierInfo = rankingsCache.rows.get(rowPattern);

    // Colunas (C1-C10)
    const colPattern = DistributionEngine.getColumnGabarito(draw.dezenas);
    const colFmt = colPattern.split('-').map((cnt: string, i: number) => `C${i + 1}-${cnt}`).join(', ');
    const colTierInfo = rankingsCache.cols.get(colPattern);

    // Quadrantes (Q1-Q4)
    const quadPattern = DistributionEngine.getQuadrantGabarito(draw.dezenas);
    const quadFmt = quadPattern.split('-').map((cnt: string, i: number) => `Q${i + 1}-${cnt}`).join(', ');
    const quadTierInfo = rankingsCache.quads.get(quadPattern);

    const RankingCard = ({ title, fmt, tierInfo, colorClass }: any) => {
        const tier = tierInfo?.tier || 'Raro';
        const isRaro = tier === 'Raro';
        const isRarissimo = tier === 'Raríssimo';
        const finalClass = isRarissimo ? 'bg-pink-50 border-pink-300' : isRaro ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100';

        return (
            <div className={`p-3 rounded-xl border flex flex-col justify-center items-center text-center ${finalClass}`}>
                <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[9px] font-bold uppercase tracking-wider ${colorClass}`}>{title}</span>
                    {!isRaro && !isRarissimo && (
                        <span className={`text-[7px] font-black uppercase px-1 py-0.5 rounded ${tier === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : tier === 'Prata' ? 'bg-slate-300 text-slate-800' : 'bg-orange-400 text-white'}`}>{tier}</span>
                    )}
                </div>
                {title === 'Colunas' ? (
                   <div className="flex flex-col gap-0.5 w-full">
                       <div className="text-[9px] font-black text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis">{fmt.split(', ').slice(0, Math.ceil(fmt.split(', ').length / 2)).join(', ')},</div>
                       <div className="text-[9px] font-black text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis">{fmt.split(', ').slice(Math.ceil(fmt.split(', ').length / 2)).join(', ')}</div>
                   </div>
                ) : (
                    <div className="text-[10px] font-black text-slate-800 break-all">{fmt}</div>
                )}
            </div>
        );
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100">
            <RankingCard title="Zonas" fmt={zoneFmt} tierInfo={zoneTierInfo} colorClass="text-indigo-600" />
            <RankingCard title="Linhas" fmt={rowFmt} tierInfo={rowTierInfo} colorClass="text-emerald-600" />
            <RankingCard title="Colunas" fmt={colFmt} tierInfo={colTierInfo} colorClass="text-purple-600" />
            <RankingCard title="Quadrantes" fmt={quadFmt} tierInfo={quadTierInfo} colorClass="text-amber-600" />

            {/* Template Card */}
            <div className={`p-3 rounded-xl border flex flex-col justify-center items-center text-center bg-slate-50 border-slate-100`}>
                <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-bold text-slate-600 uppercase tracking-wider">Template</span>
                </div>
                <div className={`text-[9px] font-black uppercase ${isTemplateConfirmed ? 'text-emerald-600' : 'text-slate-800'} break-words leading-tight`}>
                    {templateName}
                </div>
            </div>
        </div>
    );
};
