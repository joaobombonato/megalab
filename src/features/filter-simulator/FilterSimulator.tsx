import React from 'react';
import { Draw } from '../../types';
import { useFilterSimulator, FILTER_CONFIGS } from './hooks/useFilterSimulator';
import { FilterConfiguration } from './components/FilterConfiguration';
import { SimulationResults } from './components/SimulationResults';

interface FilterSimulatorProps {
  draws: Draw[];
}

export const FilterSimulator: React.FC<FilterSimulatorProps> = ({ draws }) => {
  const {
      filters,
      toggleFilter,
      updateRange,
      resetFilters,
      useDelayAlerts,
      setUseDelayAlerts,
      results
  } = useFilterSimulator(draws);

  return (
    <div className="space-y-4">
        <FilterConfiguration 
            configs={FILTER_CONFIGS}
            filters={filters}
            toggleFilter={toggleFilter}
            updateRange={updateRange}
            resetFilters={resetFilters}
            useDelayAlerts={useDelayAlerts}
            setUseDelayAlerts={setUseDelayAlerts}
            enabledCount={results.enabledCount}
        />
        
        <SimulationResults 
            results={results}
            useDelayAlerts={useDelayAlerts}
        />
    </div>
  );
};
