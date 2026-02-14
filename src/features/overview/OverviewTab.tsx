import React from 'react';
import { Draw } from '../../types';
import { useOverview } from './hooks/useOverview';
import { OverviewHeader } from './components/OverviewHeader';
import { OverviewStatsGrid } from './components/OverviewStatsGrid';
import { OverviewDetailedStats } from './components/OverviewDetailedStats';
import { OverviewQuickStats } from './components/OverviewQuickStats';
import { GlobalFunnelStats } from '../../components/GlobalFunnelStats';
import { LabAnalysis } from '../../components/LabAnalysis';

interface OverviewTabProps {
  draws: Draw[];
  analysis: any;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ draws, analysis }) => {
  const { overviewStats, confirmedMessages, lastGameStats, lastDraw } = useOverview(draws, analysis);

  if (!lastDraw || !lastGameStats || !overviewStats) return null;

  return (
    <div className="space-y-6 animate-fadeIn pb-10">
      
      {/* Enhanced Last Game Card + Detail + Stats Grid */}
      <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
         <OverviewHeader 
            lastDraw={lastDraw} 
            lastGameStats={lastGameStats} 
            confirmedMessages={confirmedMessages} 
         />
         
         <div className="p-6 bg-slate-50">
            <OverviewStatsGrid statsList={lastGameStats.statsList} />
            <OverviewDetailedStats detailedStats={lastGameStats.detailedStats} />
         </div>
      </div>

      {/* Legacy Quick Stats Grid */}
      <OverviewQuickStats overviewStats={overviewStats} totalDraws={draws.length} />

      {/* Probability Funnel */}
      <div>
         <GlobalFunnelStats draws={draws} />
      </div>

      {/* Lab Analysis - Trade-off de todos os valores raros */}
      <div>
         <LabAnalysis draws={draws} />
      </div>

    </div>
  );
};
