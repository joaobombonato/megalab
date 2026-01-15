/**
 * ANÁLISE DE DIVISÃO POR OCORRÊNCIAS ABSOLUTAS
 * 
 * Similar aos padrões (Ímpares, Primos, etc):
 * - Ouro: >= X ocorrências
 * - Prata: >= Y ocorrências
 * - etc
 * 
 * Execução: node src/scripts/analyzeOccurrences.js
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

function analyzeByOccurrences(name, draws, getPattern) {
    const patterns = {};
    draws.forEach(d => {
        const key = getPattern(d.dezenas);
        patterns[key] = (patterns[key] || 0) + 1;
    });

    const sorted = Object.entries(patterns).sort((a, b) => b[1] - a[1]);
    const total = draws.length;
    const observed = Object.keys(patterns).length;

    console.log('\n' + '='.repeat(100));
    console.log(name);
    console.log('='.repeat(100));
    console.log('Total sorteios: ' + total + ' | Padrões observados: ' + observed);

    // Distribuição por faixas de ocorrência
    const faixas = [
        { min: 100, label: '>=100' },
        { min: 50, max: 99, label: '50-99' },
        { min: 30, max: 49, label: '30-49' },
        { min: 20, max: 29, label: '20-29' },
        { min: 10, max: 19, label: '10-19' },
        { min: 5, max: 9, label: '5-9' },
        { min: 2, max: 4, label: '2-4' },
        { min: 1, max: 1, label: '1' },
    ];

    console.log('\nDISTRIBUIÇÃO POR FAIXAS DE OCORRÊNCIA:');
    console.log('Faixa      | Qtd Padrões | Ocorrências | Cobertura | Acumulado');
    console.log('-----------|-------------|-------------|-----------|----------');

    let cumOcc = 0;
    faixas.forEach(f => {
        const inFaixa = sorted.filter(([_, count]) => {
            if (f.max) return count >= f.min && count <= f.max;
            return count >= f.min;
        });
        const occ = inFaixa.reduce((sum, [_, c]) => sum + c, 0);
        cumOcc += occ;
        const cumPct = (cumOcc / total * 100).toFixed(1);
        console.log(
            f.label.padEnd(10) + ' | ' +
            String(inFaixa.length).padStart(11) + ' | ' +
            String(occ).padStart(11) + ' | ' +
            (occ/total*100).toFixed(1).padStart(8) + '% | ' +
            cumPct.padStart(8) + '%'
        );
    });

    // Propor critérios baseados em ocorrências
    console.log('\nPROPOSTA DE CRITÉRIOS (baseado em ocorrências):');
    
    // Para ter ~40% cobertura
    let cutOuro = 0, cutPrata = 0, cutBronze = 0, cutRaro = 0;
    let cumCheck = 0;
    for (const [key, count] of sorted) {
        cumCheck += count;
        const pct = cumCheck / total * 100;
        if (pct <= 40) cutOuro = count;
        if (pct <= 70) cutPrata = count;
        if (pct <= 90) cutBronze = count;
        if (pct <= 98) cutRaro = count;
    }

    console.log('  OURO:      >= ' + cutOuro + ' ocorrências (~40% cobertura)');
    console.log('  PRATA:     >= ' + cutPrata + ' ocorrências (~70% cobertura)');
    console.log('  BRONZE:    >= ' + cutBronze + ' ocorrências (~90% cobertura)');
    console.log('  RARO:      >= ' + cutRaro + ' ocorrências (~98% cobertura)');
    console.log('  RARISSIMO: < ' + cutRaro + ' ocorrências');

    // Calcular cobertura real com esses cortes
    let ouroOcc = 0, prataOcc = 0, bronzeOcc = 0, raroOcc = 0, rarOcc = 0;
    let ouroCount = 0, prataCount = 0, bronzeCount = 0, raroCount = 0, rarCount = 0;
    
    sorted.forEach(([_, count]) => {
        if (count >= cutOuro) { ouroOcc += count; ouroCount++; }
        else if (count >= cutPrata) { prataOcc += count; prataCount++; }
        else if (count >= cutBronze) { bronzeOcc += count; bronzeCount++; }
        else if (count >= cutRaro) { raroOcc += count; raroCount++; }
        else { rarOcc += count; rarCount++; }
    });

    console.log('\nRESULTADO COM ESSES CORTES:');
    console.log('Tier      | Padrões | Ocorrências | Cobertura');
    console.log('----------|---------|-------------|----------');
    console.log('OURO      | ' + String(ouroCount).padStart(7) + ' | ' + String(ouroOcc).padStart(11) + ' | ' + (ouroOcc/total*100).toFixed(1).padStart(8) + '%');
    console.log('PRATA     | ' + String(prataCount).padStart(7) + ' | ' + String(prataOcc).padStart(11) + ' | ' + (prataOcc/total*100).toFixed(1).padStart(8) + '%');
    console.log('BRONZE    | ' + String(bronzeCount).padStart(7) + ' | ' + String(bronzeOcc).padStart(11) + ' | ' + (bronzeOcc/total*100).toFixed(1).padStart(8) + '%');
    console.log('RARO      | ' + String(raroCount).padStart(7) + ' | ' + String(raroOcc).padStart(11) + ' | ' + (raroOcc/total*100).toFixed(1).padStart(8) + '%');
    console.log('RARISSIMO | ' + String(rarCount).padStart(7) + ' | ' + String(rarOcc).padStart(11) + ' | ' + (rarOcc/total*100).toFixed(1).padStart(8) + '%');
    
    const totalCob = ouroOcc + prataOcc + bronzeOcc;
    console.log('---');
    console.log('O+P+B     |         | ' + String(totalCob).padStart(11) + ' | ' + (totalCob/total*100).toFixed(1).padStart(8) + '%');
}

async function run() {
    console.log('Carregando dados...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);

    // 1. ZONAS
    analyzeByOccurrences('PADRÕES DE ZONAS', draws, (nums) => {
        const zones = [false,false,false,false,false,false];
        nums.forEach(n => zones[Math.floor((n-1)/10)] = true);
        return zones.map((z, i) => z ? `Z${i+1}` : '').filter(Boolean).join(',');
    });

    // 2. LINHAS
    analyzeByOccurrences('GABARITOS DE LINHAS (G6)', draws, (nums) => {
        const rows = [0,0,0,0,0,0];
        nums.forEach(n => rows[Math.floor((n-1)/10)]++);
        return rows.join('');
    });

    // 3. COLUNAS
    analyzeByOccurrences('GABARITOS DE COLUNAS', draws, (nums) => {
        const cols = Array(10).fill(0);
        nums.forEach(n => {
            const lastDigit = n % 10;
            cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
        });
        return cols.join('');
    });

    // 4. QUADRANTES
    analyzeByOccurrences('GABARITOS DE QUADRANTES', draws, (nums) => {
        const q = [0,0,0,0];
        nums.forEach(n => {
            if (Q1.includes(n)) q[0]++;
            else if (Q2.includes(n)) q[1]++;
            else if (Q3.includes(n)) q[2]++;
            else if (Q4.includes(n)) q[3]++;
        });
        return q.join('-');
    });
}

run().catch(console.error);
