import React from 'react';
import { useHistory } from './hooks/useHistory';
import { HistoryHeader } from './components/HistoryHeader';
import { HistoryDrawCard } from './components/HistoryDrawCard';
import { Draw } from '../../types';

interface HistoryTabProps {
  draws: Draw[];
  analysis?: any;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({ draws, analysis }) => {
  const { state, data } = useHistory(draws, analysis);

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      <HistoryHeader 
        draws={draws} 
        limit={state.limit} 
        setLimit={state.setLimit} 
        filterExpanded={state.filterExpanded} 
        setFilterExpanded={state.setFilterExpanded} 
      />

      <div className="space-y-6">
        {data.results.map((r: any) => {
             // Calculate actual index in the full array for context (previous results, etc.)
             const actualIdx = draws.findIndex(d => d.concurso === r.concurso);
             
             return (
                <HistoryDrawCard 
                    key={r.concurso}
                    draw={r}
                    draws={draws}
                    actualIdx={actualIdx}
                    closedContests={data.closedContests}
                    rankingsCache={data.rankingsCache}
                    retroactiveStatus={data.retroactiveStatus}
                    CONSTANTS={data.CONSTANTS}
                />
             );
        })}
      </div>
    </div>
  );
};
