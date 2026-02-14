import React from 'react';
import { Draw } from '../../types';
import { usePredictions } from './hooks/usePredictions';
import { PredictionHeader } from './components/PredictionHeader';
import { PredictionAlerts } from './components/PredictionAlerts';
import { PredictionClusterAlerts } from './components/PredictionClusterAlerts';
import { PredictionTemplateAlerts } from './components/PredictionTemplateAlerts';
import { PredictionRankingAlerts } from './components/PredictionRankingAlerts';
import { PredictionDelayStats } from './components/PredictionDelayStats';
import { PredictionCycleStats } from './components/PredictionCycleStats';
import { PredictionRecommendations } from './components/PredictionRecommendations';
import { PredictionSafetyFilters } from './components/PredictionSafetyFilters';

interface PredictionsTabProps {
  draws: Draw[];
  lastDraw: Draw;
  analysis: any;
  generateNewGames: () => void;
}

export const PredictionsTab: React.FC<PredictionsTabProps> = ({
  draws,
  lastDraw,
  analysis,
  generateNewGames: _generateNewGames,
}) => {
  
  if (!analysis) return null;

  const { state, data } = usePredictions(draws, analysis);

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      
      {/* 1. Dashboard Header */}
      <PredictionHeader 
        lastDrawNumber={lastDraw.concurso} 
        totalAlertsCount={data.totalAlertsCount} 
      />

      <div className="grid lg:grid-cols-3 gap-8">
        {/* LEFT COLUMN: System Alerts & Guide */}
        <PredictionAlerts 
          highAlerts={data.highAlerts} 
          mediumAlerts={data.mediumAlerts} 
          lowAlerts={data.lowAlerts} 
        />

        {/* RIGHT COLUMN: Agrupamentos & Templates */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Agrupamentos */}
          <PredictionClusterAlerts 
            allClusterAlerts={data.allClusterAlerts}
            typeFilter={state.typeFilter}
            setTypeFilter={state.setTypeFilter}
            availableTypes={data.availableTypes}
            filteredAlerts={data.filteredAlerts}
            colors={data.colors}
          />

          {/* Templates */}
          <PredictionTemplateAlerts 
            templateRankingAlerts={data.templateRankingAlerts}
            templateTypeFilter={state.templateTypeFilter}
            setTemplateTypeFilter={state.setTemplateTypeFilter}
            filteredTemplateAlerts={data.filteredTemplateAlerts}
          />

          {/* Alertas de Rankings (Zonas e Quadrantes) */}
          <PredictionRankingAlerts 
            rankingAlerts={data.rankingAlerts}
            rankingFilter={state.rankingFilter}
            setRankingFilter={state.setRankingFilter}
          />

          {/* Atraso Individual */}
          <PredictionDelayStats numberDelays={data.numberDelays} />

          {/* Faltantes no Ciclo */}
          <PredictionCycleStats missingInCycle={data.missingInCycle} />

          {/* Números Recomendados */}
          <PredictionRecommendations recommendations={data.recommendations} />
        </div>
      </div>

      {/* SEÇÃO: Filtros de Segurança */}
      <PredictionSafetyFilters 
        patternData={data.patternData}
        colors={data.colors}
        patternConfigs={data.PATTERN_CONFIGS}
        totalDraws={draws.length}
      />
    </div>
  );
};
