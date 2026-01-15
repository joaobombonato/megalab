/**
 * ANÁLISE DE EFETIVIDADE DE ALERTAS POR RANKING
 * 
 * Similar à análise de alertas raros para padrões numéricos,
 * mas para Zonas, Linhas, Colunas e Quadrantes.
 * 
 * Execução: node src/scripts/analyzeRankingAlerts.js
 */

const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];

async function fetchDraws() {
    const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena?qtd=3000');
    const data = await response.json();
    return data.map(d => ({ dezenas: d.dezenas.map(Number).sort((a, b) => a - b) }));
}

function analyzeAlertEffectiveness(name, draws, getPattern) {
    // Calcular padrões e frequências
    const patterns = {};
    const history = []; // Lista de padrões por sorteio
    
    draws.forEach((d, idx) => {
        const key = getPattern(d.dezenas);
        patterns[key] = (patterns[key] || 0) + 1;
        history.push(key);
    });

    const sorted = Object.entries(patterns).sort((a, b) => b[1] - a[1]);
    const total = draws.length;

    // Classificar em tiers por posição
    const tiers = {};
    let cumPct = 0;
    sorted.forEach(([key, count], idx) => {
        const pct = count / total * 100;
        cumPct += pct;
        if (cumPct <= 40) tiers[key] = 'OURO';
        else if (cumPct <= 70) tiers[key] = 'PRATA';
        else if (cumPct <= 90) tiers[key] = 'BRONZE';
        else if (cumPct <= 98) tiers[key] = 'RARO';
        else tiers[key] = 'RARISSIMO';
    });

    console.log('\n' + '='.repeat(100));
    console.log(name);
    console.log('='.repeat(100));

    // Para cada tier, analisar efetividade de alertas
    const tierList = ['OURO', 'PRATA', 'BRONZE', 'RARO', 'RARISSIMO'];
    
    for (const tierName of tierList) {
        const tierPatterns = Object.entries(tiers).filter(([k, t]) => t === tierName).map(([k]) => k);
        if (tierPatterns.length === 0) continue;

        console.log('\n--- ' + tierName + ' (' + tierPatterns.length + ' padrões) ---');
        
        // Calcular estatísticas de cada padrão neste tier
        let tierOcorrencias = 0;
        let tierAlertasAtivos = 0;
        let tierAcertos = 0;
        let tierMaxAtraso = 0;
        let tierPatternStats = [];

        for (const pattern of tierPatterns) {
            // Calcular intervalos
            const occurrences = [];
            for (let i = 0; i < history.length; i++) {
                if (history[i] === pattern) occurrences.push(i);
            }
            
            if (occurrences.length < 5) continue;

            const intervals = [];
            for (let i = 1; i < occurrences.length; i++) {
                intervals.push(occurrences[i] - occurrences[i-1]);
            }
            
            const media = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            const sorted = [...intervals].sort((a, b) => a - b);
            const mediana = sorted[Math.floor(sorted.length / 2)];
            const maxInterval = Math.max(...intervals);
            const count = occurrences.length;

            // Calcular atraso atual
            const lastOcc = occurrences[occurrences.length - 1];
            const currentDelay = history.length - 1 - lastOcc;

            // Simular alertas: quando atraso > média, alerta ativo
            let alertas = 0, acertos = 0;
            let delay = 0;
            for (let i = 100; i < history.length; i++) {
                const isMatch = history[i] === pattern;
                const alertActive = delay > media;
                
                if (alertActive) {
                    alertas++;
                    if (isMatch) acertos++;
                }
                
                if (isMatch) delay = 0;
                else delay++;
            }

            const precisao = alertas > 0 ? (acertos / alertas * 100) : 0;
            const ratio = acertos > 0 ? (alertas / acertos) : 999;

            tierOcorrencias += count;
            tierAlertasAtivos += alertas;
            tierAcertos += acertos;
            if (maxInterval > tierMaxAtraso) tierMaxAtraso = maxInterval;

            tierPatternStats.push({
                pattern,
                count,
                media: media.toFixed(1),
                mediana,
                maxInterval,
                currentDelay,
                alertas,
                acertos,
                precisao: precisao.toFixed(1),
                ratio: ratio.toFixed(1)
            });
        }

        // Ordenar por ratio (menor é melhor)
        tierPatternStats.sort((a, b) => parseFloat(a.ratio) - parseFloat(b.ratio));

        // Mostrar resumo do tier
        const tierRatio = tierAcertos > 0 ? (tierAlertasAtivos / tierAcertos).toFixed(1) : '-';
        const tierPrecisao = tierAlertasAtivos > 0 ? (tierAcertos / tierAlertasAtivos * 100).toFixed(1) : '0.0';
        console.log('Resumo: ' + tierPatternStats.length + ' padrões analisados | Max atraso: ' + tierMaxAtraso);
        console.log('Alertas totais: ' + tierAlertasAtivos + ' | Acertos: ' + tierAcertos + ' | Precisão: ' + tierPrecisao + '% | Ratio: ' + tierRatio);

        // Mostrar top 5 piores (ratio mais alto = pior)
        if (tierPatternStats.length > 0) {
            console.log('\nTop 5 MELHORES (menor ratio):');
            console.log('Padrão          | Ocorr | Media | Mediana | MaxAtr | Alertas | Acertos | Ratio');
            tierPatternStats.slice(0, 5).forEach(s => {
                console.log(
                    s.pattern.padEnd(15) + ' | ' +
                    String(s.count).padStart(5) + ' | ' +
                    s.media.padStart(5) + ' | ' +
                    String(s.mediana).padStart(7) + ' | ' +
                    String(s.maxInterval).padStart(6) + ' | ' +
                    String(s.alertas).padStart(7) + ' | ' +
                    String(s.acertos).padStart(7) + ' | ' +
                    s.ratio.padStart(5)
                );
            });

            if (tierPatternStats.length > 5) {
                console.log('\nTop 5 PIORES (maior ratio):');
                tierPatternStats.slice(-5).reverse().forEach(s => {
                    console.log(
                        s.pattern.padEnd(15) + ' | ' +
                        String(s.count).padStart(5) + ' | ' +
                        s.media.padStart(5) + ' | ' +
                        String(s.mediana).padStart(7) + ' | ' +
                        String(s.maxInterval).padStart(6) + ' | ' +
                        String(s.alertas).padStart(7) + ' | ' +
                        String(s.acertos).padStart(7) + ' | ' +
                        s.ratio.padStart(5)
                    );
                });
            }
        }
    }
}

async function run() {
    console.log('Carregando dados...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);

    // 1. ZONAS
    analyzeAlertEffectiveness('PADRÕES DE ZONAS', draws, (nums) => {
        const zones = [false,false,false,false,false,false];
        nums.forEach(n => zones[Math.floor((n-1)/10)] = true);
        return zones.map((z, i) => z ? `Z${i+1}` : '').filter(Boolean).join(',');
    });

    // 2. QUADRANTES (mais promissor segundo o usuário)
    analyzeAlertEffectiveness('GABARITOS DE QUADRANTES', draws, (nums) => {
        const q = [0,0,0,0];
        nums.forEach(n => {
            if (Q1.includes(n)) q[0]++;
            else if (Q2.includes(n)) q[1]++;
            else if (Q3.includes(n)) q[2]++;
            else if (Q4.includes(n)) q[3]++;
        });
        return q.join('-');
    });

    // 3. LINHAS
    analyzeAlertEffectiveness('GABARITOS DE LINHAS (G6)', draws, (nums) => {
        const rows = [0,0,0,0,0,0];
        nums.forEach(n => rows[Math.floor((n-1)/10)]++);
        return rows.join('');
    });

    // 4. COLUNAS (para manter padrão visual)
    analyzeAlertEffectiveness('GABARITOS DE COLUNAS', draws, (nums) => {
        const cols = Array(10).fill(0);
        nums.forEach(n => {
            const lastDigit = n % 10;
            cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
        });
        return cols.join('');
    });

    // Conclusão
    console.log('\n' + '='.repeat(100));
    console.log('CONCLUSÃO');
    console.log('='.repeat(100));
    console.log('Acima você pode ver a efetividade dos alertas para cada tier em cada ranking.');
    console.log('Ratio baixo = bom para alertas | Ratio alto = não vale alertar');
}

run().catch(console.error);
