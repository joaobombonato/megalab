import { Draw } from '../../types';
import { StatsEngine } from '../stats';

// Validador de Gabaritos: Valida padrões de Linhas, Colunas e Quadrantes
export function validateGabaritoPatterns(numbers: number[]): { score: number; issues: string[] } {
    const issues: string[] = [];
    let score = 0;

    // 1. Validar Linhas (ideal: 1-2 linhas vazias)
    const rows = [0, 0, 0, 0, 0, 0];
    numbers.forEach(n => {
        const rowIndex = Math.floor((n - 1) / 10);
        if (rowIndex >= 0 && rowIndex < 6) rows[rowIndex]++;
    });
    const emptyRows = rows.filter(r => r === 0).length;
    
    if (emptyRows === 1 || emptyRows === 2) {
        score += 30; // Ouro - padrão ideal
    } else if (emptyRows === 0) {
        score += 15; // Prata - todas preenchidas
    } else if (emptyRows === 3) {
        score += 5; // Bronze
    } else {
        issues.push(`${emptyRows} linhas vazias (ideal: 1-2)`);
        score -= 20; // Raro/Raríssimo - penalidade
    }

    // 2. Validar Colunas (ideal: 4-5 colunas vazias)
    const cols = Array(10).fill(0);
    numbers.forEach(n => {
        const lastDigit = n % 10;
        cols[lastDigit === 0 ? 9 : lastDigit - 1]++;
    });
    const emptyCols = cols.filter(c => c === 0).length;
    
    if (emptyCols === 4 || emptyCols === 5) {
        score += 25; // Ouro
    } else if (emptyCols === 3 || emptyCols === 6) {
        score += 15; // Prata
    } else if (emptyCols === 2 || emptyCols === 7) {
        score += 5; // Bronze
    } else {
        issues.push(`${emptyCols} colunas vazias (ideal: 4-5)`);
        score -= 15;
    }

    // 3. Validar Quadrantes (verificar equilíbrio)
    const Q1 = [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25];
    const Q2 = [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30];
    const Q3 = [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55];
    const Q4 = [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60];
    
    const q = [0, 0, 0, 0];
    numbers.forEach(n => {
        if (Q1.includes(n)) q[0]++;
        else if (Q2.includes(n)) q[1]++;
        else if (Q3.includes(n)) q[2]++;
        else if (Q4.includes(n)) q[3]++;
    });
    
    const emptyQuads = q.filter(qv => qv === 0).length;
    const maxInQuad = Math.max(...q);
    
    // Penalizar jogos muito concentrados
    if (emptyQuads >= 2) {
        issues.push(`${emptyQuads} quadrantes vazios (muito concentrado)`);
        score -= 30;
    } else if (maxInQuad >= 4) {
        issues.push(`${maxInQuad} números no mesmo quadrante (desequilibrado)`);
        score -= 15;
    } else if (emptyQuads === 0) {
        score += 20; // Equilibrado - todos os quadrantes têm números
    } else {
        score += 10; // Normal
    }

    return { score, issues };
}

// Validador Atômico: Penaliza jogos com estruturas "alienígenas"
export function validateAtomicStructure(numbers: number[], draws: Draw[]): number {
    const atomicStats = StatsEngine.analyzeAtomicPatterns(draws);
    
    // Construir o perfil atômico deste jogo candidato
    // Ex: Quantos números tem atraso 1? Quantos tem atraso 2?
    const delayCounts: Record<number, number> = {};
    const last10 = draws.slice(-10).reverse();
    
    numbers.forEach(num => {
        const idx = last10.findIndex(d => d.dezenas.includes(num));
        const delay = idx === -1 ? 11 : idx + 1; // 11 represents "Outside Window"
        delayCounts[delay] = (delayCounts[delay] || 0) + 1;
    });

    let penalties = 0;
    let bonuses = 0;

    // Analisar cada "cluster" do jogo (ex: "tenho 3 números de atraso 2")
    Object.entries(delayCounts).forEach(([delay, count]) => {
        const key = `${count}_de_${delay}`; // "3_de_2"
        const stat = atomicStats.find(s => s.key === key);

        if (!stat) {
            // Padrão NUNCA visto ou muito raro -> Penalidade severa
            penalties += 50; 
        } else {
            // Se o padrão existe, quão frequente ele é?
            // stat.percentage diz a % histórica.
            // Se for muito comum (> 5%), bonifica. Se for raro (< 1%), penaliza levemente.
            if (stat.percentage > 5) bonuses += 10;
            else if (stat.percentage < 1) penalties += 5;
        }
    });

    return bonuses - penalties;
}

// Identifica o template de um jogo sugerido
export function identifyGameTemplate(numbers: number[], draws: Draw[]): string {
    const last10 = draws.slice(-10).reverse();
    const composition = numbers.map(num => {
        const idx = last10.findIndex(d => d.dezenas.includes(num));
        return idx === -1 ? 0 : idx + 1; // 0 for Outside, 1-10 for inside
    });
    return StatsEngine.identifyTemplate(composition);
}
