
export const getMedal = (key: string, value: number | string, analysis: any) => {
    if (!analysis || !analysis.patternData || !analysis.patternData[key]) return null;

    const data = analysis.patternData[key];
    const distribution = data.distribution;

    // Normalize value for 'sum' similar to OverviewTab logic
    let normVal = String(value);
    if (key === 'sum') {
        const s = Number(value);
        if (s < 135) normVal = '66-134';
        else if (s < 163) normVal = '135-162';
        else if (s < 183) normVal = '163-182';
        else if (s < 203) normVal = '183-202';
        else if (s < 228) normVal = '203-227';
        else normVal = '228-331';
    }

    // Sort distribution keys by count (descending)
    const sortedKeys = Object.keys(distribution).sort((a, b) => {
        return distribution[b] - distribution[a];
    });

    const rankIndex = sortedKeys.indexOf(normVal);

    if (rankIndex === -1) return null;

    // Rank 1: Gold (Most Frequent)
    if (rankIndex === 0) return '🥇';
    // Rank 2: Silver (2nd Most Frequent)
    if (rankIndex === 1) return '🥈';
    // Rank 3: Bronze (3rd Most Frequent)
    if (rankIndex === 2) return '🥉';
    // Rank 4: Only for patterns with 4+ ranked values (like Soma)
    if (rankIndex === 3) return '4️⃣';

    return null;
};
