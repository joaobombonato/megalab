import { runMonteCarlo } from './monte-carlo';
import { validateGabaritoPatterns, validateAtomicStructure, identifyGameTemplate } from './validation';
import { calculateNeuralScores, calculateRarityPenalty } from './scoring';
import { generateGames, generateBalancedGame, fillGame } from './generator';

export const NeuralEngine = {
    runMonteCarlo,
    calculateNeuralScores,
    validateGabaritoPatterns,
    validateAtomicStructure,
    identifyGameTemplate,
    generateGames,
    generateBalancedGame,
    fillGame,
    calculateRarityPenalty
};
