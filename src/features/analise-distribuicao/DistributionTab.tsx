import React from 'react';
import { useDistributionAnalysis } from './hooks/useDistributionAnalysis';
import { DistributionFilters } from './components/DistributionFilters';
import { VolanteHeatmap } from './components/VolanteHeatmap';
import { QuadrantHeatmap } from './components/QuadrantHeatmap';
import { InsideOutsideStats } from './components/InsideOutsideStats';
import { ZoneAnalysis } from './components/ZoneAnalysis';
import { AdvancedZoneAnalysis } from './components/AdvancedZoneAnalysis';
import { ZonePatternsCard } from './components/ZonePatternsCard';
import { GabaritoAnalysis } from './components/GabaritoAnalysis';
import { Sparkles } from 'lucide-react';

interface DistributionTabProps {
    draws: any[];
    analysis: any;
}

export const DistributionTab: React.FC<DistributionTabProps> = ({ draws, analysis }) => {
    const { 
        state, 
        data, 
        helpers 
    } = useDistributionAnalysis(draws, analysis);

    return (
        <div className="space-y-6 animate-fadeIn pb-10">
            {/* Header / Filters Section */}
            <DistributionFilters
                limit={state.limit} setLimit={state.setLimit}
                year={state.year} setYear={state.setYear}
                month={state.month} setMonth={state.setMonth}
                day={state.day} setDay={state.setDay}
                years={data.years}
            />

            {/* Heatmap Section */}
            <VolanteHeatmap heatmap={data.heatmap} />

            {/* Quadrants Section */}
            <QuadrantHeatmap filteredDraws={data.filteredDraws} />

            {/* Inside/Outside Section */}
            <InsideOutsideStats 
                draws={draws} 
                filteredDraws={data.filteredDraws} 
                ioStats={data.ioStats} 
            />

            {/* Zone Analysis Section - Standard + Failures */}
            <ZoneAnalysis 
                zoneStats={data.zoneStats}
                filteredDraws={data.filteredDraws}
                zoneFailures={data.zoneFailures}
                draws={draws}
            />

            {/* Advanced Distribution Dashboards */}
            <div className="grid grid-cols-1 gap-8 mb-8">
                <AdvancedZoneAnalysis 
                    zoneTrends={data.zoneTrends}
                    zoneFailureStats={data.zoneFailureStats}
                />

                <ZonePatternsCard 
                    enhancedZonePatterns={data.enhancedZonePatterns}
                    zoneFilterStats={data.zoneFilterStats}
                    zonePatternFilter={state.zonePatternFilter}
                    setZonePatternFilter={state.setZonePatternFilter}
                />
            </div>

            {/* Gabarito Analysis Tables */}
            <GabaritoAnalysis 
                draws={draws}
                rowGabaritoFilter={state.rowGabaritoFilter}
                setRowGabaritoFilter={state.setRowGabaritoFilter}
                enhancedRowRankings={data.enhancedRowRankings}
                rowFilterStats={data.rowFilterStats}
                formatRowGabarito={helpers.formatRowGabarito}
                getFilteredRanking={helpers.getFilteredRanking}

                colGabaritoFilter={state.colGabaritoFilter}
                setColGabaritoFilter={state.setColGabaritoFilter}
                enhancedColRankings={data.enhancedColRankings}
                colFilterStats={data.colFilterStats}
                formatColGabarito={helpers.formatColGabarito}

                quadGabaritoFilter={state.quadGabaritoFilter}
                setQuadGabaritoFilter={state.setQuadGabaritoFilter}
                enhancedQuadRankings={data.enhancedQuadRankings}
                quadFilterStats={data.quadFilterStats}
                formatQuadGabarito={helpers.formatQuadGabarito}
            />

            {/* Viability Analysis Section (Summary) */}
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-lg font-black italic mb-4 text-slate-800 flex items-center gap-2 underline decoration-pink-500 decoration-4 underline-offset-4">
                    <Sparkles size={20} className="text-pink-500" /> ANÁLISE DE VIABILIDADE DE FILTROS
                </h3>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-xs text-slate-600 leading-relaxed">
                    <p>
                        A análise de zonas mostra que existem <span className="font-black text-slate-800">{data.enhancedZonePatterns.length}</span> padrões únicos de distribuição zonal registrados.
                    </p>
                    <p>
                        A combinação exata de "Zonas Presentes/Ausentes" já gerou <span className="font-black text-slate-800">{data.uniqueZoneCombinations}</span> variações binárias diferentes na história.
                    </p>
                    <p className="italic text-slate-400 mt-2">
                        * Use estas métricas para calibrar seus filtros de exclusão de zonas. Padrões com menos de 0.1% de ocorrência devem ser evitados em jogos conservadores.
                    </p>
                </div>
            </div>
        </div>
    );
};
