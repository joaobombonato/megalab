import { FunnelGenerator } from '../core/funnelGenerator';
import { Draw } from '../types';

async function test() {
    console.log("Fetching data...");
    
    // Create mock draws
    const mockDraws: Draw[] = Array.from({ length: 100 }, (_, i) => {
        // Generate 6 unique random numbers
        const numbers = new Set<number>();
        while(numbers.size < 6) {
            numbers.add(Math.floor(Math.random() * 60) + 1);
        }

        return {
            concurso: 2000 + i,
            data: '2024-01-01',
            dezenas: Array.from(numbers).sort((a,b) => a-b)
        };
    });

    console.log(`Loaded ${mockDraws.length} mock draws.`);

    console.log("Running Funnel Generator...");
    const result = FunnelGenerator.generate(mockDraws);

    if (result) {
        console.log("\n✅ Game Generated Successfully!");
        console.log("Numbers:", result.game.numbers.join(', '));
        console.log("Score:", result.game.score);
        console.log("\n--- Funnel Steps ---");
        result.steps.forEach(step => {
            console.log(`[${step.stage.toUpperCase()}] ${step.description}`);
            console.log(`   Input: ${step.inputSize} -> Output: ${step.outputSize}`);
            if (step.details) {
                step.details.forEach(d => console.log(`   - ${d}`));
            }
        });
    } else {
        console.error("❌ Failed to generate game.");
    }
}

test();
