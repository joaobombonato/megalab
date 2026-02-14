import React from 'react';
import { Draw } from '../../types';
import { AlertTriangle } from 'lucide-react';
import { useFrequency } from './hooks/useFrequency';
import { FrequencyHeatmap } from './components/FrequencyHeatmap';
import { FrequencyListGroup } from './components/FrequencyListGroup';
import { ClusterStats } from './components/ClusterStats';

interface FrequencyTabProps {
  draws: Draw[];
  analysis: any;
}

export const FrequencyTab: React.FC<FrequencyTabProps> = ({ draws, analysis }) => {
  const { 
    filters,
    data,
    helpers
  } = useFrequency(draws, analysis);

  if (!analysis) return null;

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      
      {/* Info Banner */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 rounded-2xl text-white flex items-center gap-4">
        <AlertTriangle size={24} />
        <div>
            <div className="text-xs font-black uppercase tracking-wider">Nova Lógica de Alertas</div>
            <div className="text-[10px] opacity-80">
                Alertas só disparam quando: Atraso {'>'} Média Esperada E Atraso {'>'} Espaçamento Real E Confiança ≥ 50%
            </div>
        </div>
      </div>

      {/* 1. Heatmap Analysis */}
      <FrequencyHeatmap 
        freqStats={data.freqStats} 
        avgFreq={data.avgFreq} 
        filters={filters} 
        monthNames={helpers.monthNames} 
        getHeatColor={helpers.getHeatColor}
      />

      {/* 2. v6 Style Frequency Lists */}
      <FrequencyListGroup 
        freqStats={data.freqStats} 
        recentFreq={data.recentFreq} 
        analysis={analysis} 
        drawsCount={draws.length}
      />

       {/* 3. Cluster Stats */}
       {data.processedAnalysis && (
            <ClusterStats 
                analysis={data.processedAnalysis} 
                splitByAvg={helpers.splitByAvg} 
            />
       )}
      
    </div>
  );
};
