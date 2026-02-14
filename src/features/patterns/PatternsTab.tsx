import React from 'react';
import { usePatterns } from './hooks/usePatterns';
import { PatternHeader } from './components/PatternHeader';
import { PatternCardsGrid } from './components/PatternCardsGrid';
import { TemplateAnalysis } from './components/TemplateAnalysis';
import { AtomicHeatmap } from './components/AtomicHeatmap';
import { SumAnalysis } from './components/SumAnalysis';
import { CoverageTable } from './components/CoverageTable';
import { Draw } from '../../types';

interface PatternsTabProps {
  draws: Draw[];
  analysis: any;
}

export const PatternsTab: React.FC<PatternsTabProps> = ({ draws, analysis }) => {
  const { state, data, constants } = usePatterns(draws, analysis);

  if (!analysis) return null;

  const saturation = (data.templateRanking.length / 8008) * 100;

  return (
    <div className="space-y-8 animate-fadeIn">
      <PatternHeader totalDraws={draws.length} />

      <PatternCardsGrid 
        draws={draws} 
        patternData={data.patternData} 
        COLORS={constants.COLORS} 
      />

      <TemplateAnalysis 
        templateRanking={data.templateRanking}
        filteredTemplates={data.filteredTemplates}
        filterStats={data.filterStats}
        templateFilter={state.templateFilter}
        setTemplateFilter={state.setTemplateFilter}
        showFullList={state.showFullList}
        setShowFullList={state.setShowFullList}
        saturation={saturation}
      />

      <AtomicHeatmap atomicStats={data.atomicStats} />

      <SumAnalysis sumAnalysis={data.sumAnalysis} />

      <CoverageTable enhancedPatternsAnalysis={data.allPatternsAnalysis} />
    </div>
  );
};
