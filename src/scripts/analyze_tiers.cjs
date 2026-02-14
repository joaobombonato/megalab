
const https = require('https');

function fetchData() {
    return new Promise((resolve, reject) => {
        const url = 'https://loteriascaixa-api.herokuapp.com/api/megasena';
        console.log(`Fetching data from ${url}...`);
        
        https.get(url, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        const parsed = JSON.parse(data);
                        console.log(`Fetched ${parsed.length} draws.`);
                        resolve(parsed);
                    } catch (e) {
                        reject(new Error('Failed to parse JSON'));
                    }
                } else {
                    reject(new Error(`API Error: ${res.statusCode}`));
                }
            });
            
        }).on('error', (err) => {
            reject(err);
        });
    });
}

function normalizeData(data) {
    return data.map((d) => ({
        concurso: d.concurso,
        data: d.data,
        dezenas: d.dezenas.map((n) => parseInt(n)).sort((a, b) => a - b)
    })).sort((a, b) => a.concurso - b.concurso);
}

function calculateDelayComposition(draws, index) {
    if (index === 0) return Array(6).fill("F");
    const currentDraw = draws[index];
    const WINDOW = 10;
    const start = Math.max(0, index - WINDOW);
    const previousDraws = draws.slice(start, index);
    return currentDraw.dezenas.map((num) => {
      for (let i = previousDraws.length - 1; i >= 0; i--) {
        if (previousDraws[i].dezenas.includes(num)) {
          return previousDraws.length - i;
        }
      }
      return "F";
    });
}

function identifyTemplate(composition) {
    const counts = {};
    composition.forEach((val) => {
      const delay = val === "F" || val === 0 ? 0 : Number(val);
      counts[delay] = (counts[delay] || 0) + 1;
    });
    const sortedDelays = Object.keys(counts).map(Number).sort((a, b) => a - b);
    const parts = sortedDelays.map((delay) => {
      const count = counts[delay];
      return `${count} de ${delay}`;
    });
    return parts.join(" + ");
}

async function runAnalysis() {
    try {
        const rawData = await fetchData();
        const draws = normalizeData(rawData);
        
        // Logic extracted from stats.ts
        const WINDOW = 10;
        const templateCounts = {};
        let analyzedCount = 0;

        for (let i = WINDOW; i < draws.length; i++) {
            const composition = calculateDelayComposition(draws, i);
            const template = identifyTemplate(composition);
            templateCounts[template] = (templateCounts[template] || 0) + 1;
            analyzedCount++;
        }

        // Group by Tier
        const tiers = {
            ouro: { min: 10, count: 0, sumFreq: 0 },
            prata: { min: 5, max: 10, count: 0, sumFreq: 0 },
            bronze: { min: 3, max: 5, count: 0, sumFreq: 0 },
            raro: { min: 2, max: 3, count: 0, sumFreq: 0 },
            rarissimo: { min: 1, max: 2, count: 0, sumFreq: 0 }
        };

        Object.entries(templateCounts).forEach(([name, count]) => {
            if (count >= 10) {
                tiers.ouro.count++;
                tiers.ouro.sumFreq += count;
            } else if (count >= 5) {
                tiers.prata.count++;
                tiers.prata.sumFreq += count;
            } else if (count >= 3) {
                tiers.bronze.count++;
                tiers.bronze.sumFreq += count;
            } else if (count >= 2) {
                tiers.raro.count++;
                tiers.raro.sumFreq += count;
            } else {
                tiers.rarissimo.count++;
                tiers.rarissimo.sumFreq += count;
            }
        });

        console.log(`Total Sorteios Analisados: ${analyzedCount}`);
        console.log(`Total Templates Únicos: ${Object.keys(templateCounts).length}`);
        console.log('-'.repeat(50));
        console.log('DISTRIBUIÇÃO DETALHADA POR CONTAGEM');
        console.log('-'.repeat(50));
        
        const countsFreq = {};
        Object.values(templateCounts).forEach(c => {
            countsFreq[c] = (countsFreq[c] || 0) + 1;
        });

        const sortedCounts = Object.keys(countsFreq).map(Number).sort((a, b) => b - a);
        let accumFreqDetailed = 0;

        sortedCounts.forEach(c => {
            const numTemplates = countsFreq[c];
            const occurrences = c * numTemplates;
            const pct = (occurrences / analyzedCount) * 100;
            accumFreqDetailed += pct;
            console.log(`Frequência ${c.toString().padEnd(3)}: ${numTemplates.toString().padEnd(4)} templates | Cobertura Add: ${pct.toFixed(2)}% | Acum: ${accumFreqDetailed.toFixed(2)}%`);
        });

    } catch (error) {
        console.error("Analysis failed:", error.message);
    }
}

runAnalysis();
