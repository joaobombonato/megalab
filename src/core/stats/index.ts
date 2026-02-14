import { analyzeDraw } from './basics';
import { calculateSumStats } from './sums';
import { calculateFrequencies, analyzeAtomicPatterns } from './frequency';
import { calculateRecurrenceStats, calculateDelayComposition, identifyTemplate, analyzeConditionalComposition } from './recurrence';
import { calculateFunnelStats } from './funnel';

export const StatsEngine = {
    analyzeDraw,
    calculateSumStats,
    calculateFrequencies,
    calculateRecurrenceStats,
    calculateDelayComposition,
    identifyTemplate,
    analyzeConditionalComposition,
    analyzeAtomicPatterns,
    calculateFunnelStats
};
