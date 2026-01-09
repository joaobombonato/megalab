
export const getMedal = (key: string, value: number | string, analysis: any) => {
    if (!analysis || !analysis.patternData || !analysis.patternData[key]) return null;

    const data = analysis.patternData[key];
    const distribution = data.distribution;

    // Normalize value for 'sum' similar to OverviewTab logic
    let normVal = String(value);
    if (key === 'sum') {
        const s = Number(value);
        if (s < 132) normVal = '66-131';
        else if (s < 155) normVal = '132-154';
        else if (s < 184) normVal = '155-183';
        else if (s < 211) normVal = '184-210';
        else if (s < 234) normVal = '211-233';
        else normVal = '234-331';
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

    return null;
};
