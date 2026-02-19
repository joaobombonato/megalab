import { Draw } from '../../types';

/**
 * Gera o Gabarito de Linhas (6 dígitos).
 * Ex: "011211" para 19-28-36-37-48-52
 */
export function getRowGabarito(numbers: number[]): string {
    const rows = [0, 0, 0, 0, 0, 0];
    numbers.forEach(n => {
        const rowIndex = Math.floor((n - 1) / 10);
        if (rowIndex >= 0 && rowIndex < 6) rows[rowIndex]++;
    });
    return rows.join('');
}

/**
 * Gera o Gabarito de Quadrantes (4 dígitos).
 * Ex: "0-2-1-3"
 */
export function getQuadrantGabarito(numbers: number[]): string {
    const q = [0, 0, 0, 0];
    numbers.forEach(n => {
        if ([1, 2, 3, 4, 5, 11, 12, 13, 14, 15, 21, 22, 23, 24, 25].includes(n)) q[0]++;
        else if ([6, 7, 8, 9, 10, 16, 17, 18, 19, 20, 26, 27, 28, 29, 30].includes(n)) q[1]++;
        else if ([31, 32, 33, 34, 35, 41, 42, 43, 44, 45, 51, 52, 53, 54, 55].includes(n)) q[2]++;
        else q[3]++;
    });
    return q.join('-');
}

/**
 * Gera o Gabarito de Colunas/Finais (10 dígitos).
 * Ex: "0-1-0-0-0-1-1-2-1-0"
 */
export function getColumnGabarito(numbers: number[]): string {
    const cols = Array(10).fill(0);
    numbers.forEach(n => {
        const lastDigit = n % 10;
        // 1=>0, 2=>1, ..., 0=>9
        const index = lastDigit === 0 ? 9 : lastDigit - 1;
        cols[index]++;
    });
    return cols.join('-');
}

/**
 * Calcula o ranking de frequência de qualquer gabarito no histórico
 */
export function calculateGabaritoRanking(draws: Draw[], gabaritoExtractor: (nums: number[]) => string) {
    const counts: Record<string, number> = {};
    const lastIndices: Record<string, number> = {};

    draws.forEach((d, idx) => {
        const g = gabaritoExtractor(d.dezenas);
        counts[g] = (counts[g] || 0) + 1;
        lastIndices[g] = idx;
    });

    const totalDraws = draws.length;
    
    return Object.entries(counts).map(([name, count]) => {
        const freq = (count / totalDraws) * 100;
        const everyX = totalDraws / count;
        const currentDelay = (totalDraws - 1) - lastIndices[name];
        
        // Analisar se tem linhas vazias no caso de Row Gabarito (contagem de zeros na string)
        const emptySpaces = (name.match(/0/g) || []).length;

        return {
            name,
            count,
            freq: freq.toFixed(2) + '%',
            everyX: everyX.toFixed(1),
            currentDelay,
            emptySpaces // Informação de vácuo estratégico
        };
    }).sort((a, b) => b.count - a.count);
}
