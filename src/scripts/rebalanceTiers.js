/**
 * ANÁLISE E PROPOSTA DE NOVOS CRITÉRIOS DE TIERS
 * 
 * Objetivo: Rebalancear para:
 * - Ouro: ~35-40% cobertura
 * - Ouro+Prata: ~65-70% cobertura
 * - Ouro+Prata+Bronze: ~85-90% cobertura
 * 
 * Execução: node src/scripts/rebalanceTiers.js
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

function analyzeRanking(name, draws, getPattern) {
    const patterns = {};
    draws.forEach(d => {
        const key = getPattern(d.dezenas);
        patterns[key] = (patterns[key] || 0) + 1;
    });

    const sorted = Object.entries(patterns).sort((a, b) => b[1] - a[1]);
    const total = draws.length;
    const observed = Object.keys(patterns).length;

    // Calcular distribuição por posição no ranking
    console.log('\n' + '='.repeat(80));
    console.log(name);
    console.log('='.repeat(80));
    console.log('Observados: ' + observed + ' padrões\n');

    // Calcular cobertura acumulada
    let cumulative = 0;
    const distribution = [];
    sorted.forEach(([key, count], idx) => {
        cumulative += count;
        const pct = (count / total * 100);
        const cumPct = (cumulative / total * 100);
        distribution.push({ rank: idx + 1, key, count, pct, cumPct });
    });

    // Propor novos critérios baseados em posição
    console.log('PROPOSTA DE NOVOS CRITÉRIOS (baseado em posição no ranking):\n');
    
    // Encontrar cortes para ~40%, ~70%, ~90%
    let cut40 = 0, cut70 = 0, cut90 = 0;
    distribution.forEach((d, i) => {
        if (d.cumPct <= 40) cut40 = i + 1;
        if (d.cumPct <= 70) cut70 = i + 1;
        if (d.cumPct <= 90) cut90 = i + 1;
    });

    console.log('Cortes sugeridos:');
    console.log('  - OURO:   Top ' + cut40 + ' padrões -> ~' + distribution[cut40-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  - PRATA:  Top ' + cut70 + ' padrões -> ~' + distribution[cut70-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  - BRONZE: Top ' + cut90 + ' padrões -> ~' + distribution[cut90-1]?.cumPct.toFixed(1) + '% cobertura');
    console.log('  - RARO:   Restante (' + (observed - cut90) + ' padrões)');

    // Mostrar top 20 para referência
    console.log('\nTop 20 padrões:');
    console.log('Rank | Padrão         | Count | %     | Acumulado');
    console.log('-----|----------------|-------|-------|----------');
    distribution.slice(0, 20).forEach(d => {
        const tier = d.rank <= cut40 ? 'OURO' : d.rank <= cut70 ? 'PRATA' : d.rank <= cut90 ? 'BRONZE' : 'RARO';
        console.log(
            String(d.rank).padStart(4) + ' | ' +
            d.key.padEnd(14) + ' | ' +
            String(d.count).padStart(5) + ' | ' +
            d.pct.toFixed(1).padStart(5) + ' | ' +
            d.cumPct.toFixed(1).padStart(8) + '% [' + tier + ']'
        );
    });

    return { cut40, cut70, cut90, observed };
}

async function run() {
    console.log('Carregando dados...');
    const draws = await fetchDraws();
    console.log('Total de sorteios: ' + draws.length);

    // 1. ZONAS
    analyzeRanking('PADRÕES DE ZONAS', draws, (nums) => {
        const zones = [false,false,false,false,false,false];
        nums.forEach(n => zones[Math.floor((n-1)/10)] = true);
        return zones.map((z, i) => z ? `Z${i+1}` : '').filter(Boolean).join(',');
    });

    // 2. LINHAS
    analyzeRanking('GABARITOS DE LINHAS (G6)', draws, (nums) => {
        const rows = [0,0,0,0,0,0];
        nums.forEach(n => rows[Math.floor((n-1)/10)]++);
        return rows.join('');
    });

    // 3. COLUNAS
    analyzeRanking('GABARITOS DE COLUNAS', draws, (nums) => {
        const cols = Array(10).fill(0);
        nums.forEach(n => {
            const lastDigit = n % 10;
            cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
        });
        return cols.join('');
    });

    // 4. QUADRANTES
    analyzeRanking('GABARITOS DE QUADRANTES', draws, (nums) => {
        const q = [0,0,0,0];
        nums.forEach(n => {
            if (Q1.includes(n)) q[0]++;
            else if (Q2.includes(n)) q[1]++;
            else if (Q3.includes(n)) q[2]++;
            else if (Q4.includes(n)) q[3]++;
        });
        return q.join('-');
    });

    console.log('\n' + '='.repeat(80));
    console.log('RESUMO DAS PROPOSTAS');
    console.log('='.repeat(80));
    console.log('Cada ranking terá tiers baseados em POSIÇÃO no ranking de frequência:');
    console.log('- OURO: Padrões no top ~40% de cobertura');
    console.log('- PRATA: Padrões entre 40-70% de cobertura');
    console.log('- BRONZE: Padrões entre 70-90% de cobertura');
    console.log('- RARO: Padrões abaixo de 90% (menos frequentes)');
}

run().catch(console.error);
