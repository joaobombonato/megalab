import { PatternConfig } from './types';

export const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
export const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
export const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
export const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];
export const ZEROS = [10, 20, 30, 40, 50, 60];

export const PATTERN_CONFIGS: Record<string, PatternConfig> = {
    sum: {
        name: 'Somatória', emoji: '➕', color: 'amber',
        recommended: ['135-162', '163-182', '183-202', '203-227'],
        extra: ['66-134', '228-331'],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            ['66-134', '135-162', '163-182', '183-202', '203-227', '228-331'].forEach(r => d[r] = 0);
            results.forEach(r => {
                const s = r.dezenas.reduce((a, b) => a + b, 0);
                let key: string;
                if (s < 135) key = '66-134';
                else if (s < 163) key = '135-162';
                else if (s < 183) key = '163-182';
                else if (s < 203) key = '183-202';
                else if (s < 228) key = '203-227';
                else key = '228-331';
                if (d[key] !== undefined) d[key]++;
            });
            return d;
        },
        getValue: (r) => {
            const s = r.dezenas.reduce((a, b) => a + b, 0);
            if (s < 135) return '66-134';
            if (s < 163) return '135-162';
            if (s < 183) return '163-182';
            if (s < 203) return '183-202';
            if (s < 228) return '203-227';
            return '228-331';
        }
    },
    odds: {
        name: 'Ímpares', emoji: '🟢', color: 'blue',
        recommended: [2, 3, 4], extra: [1, 5],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => n % 2 !== 0).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => n % 2 !== 0).length
    },
    primes: {
        name: 'Primos', emoji: '🔢', color: 'green',
        recommended: [1, 2, 3], extra: [0, 4],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => PRIMES.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => PRIMES.includes(n)).length
    },
    fibonacci: {
        name: 'Fibonacci', emoji: '🌀', color: 'purple',
        recommended: [0, 1, 2], extra: [],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => FIBONACCI.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => FIBONACCI.includes(n)).length
    },
    mult3: {
        name: 'Múltiplos de 3', emoji: '➗', color: 'teal',
        recommended: [1, 2, 3], extra: [0, 4],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => MULT3.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => MULT3.includes(n)).length
    },
    frame: {
        name: 'Moldura', emoji: '🖼️', color: 'indigo',
        recommended: [2, 3, 4], extra: [1, 5],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => FRAME.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => FRAME.includes(n)).length
    },
    repeated: {
        name: 'Repetidos', emoji: '🔁', color: 'orange',
        recommended: [0, 1], extra: [2],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            for (let i = 1; i < results.length; i++) {
                const prev = results[i - 1].dezenas;
                const count = results[i].dezenas.filter(n => prev.includes(n)).length;
                d[count]++;
            }
            return d;
        },
        getValue: (r, idx, results) => {
            if (idx === 0) return 0;
            return r.dezenas.filter(n => results[idx - 1].dezenas.includes(n)).length;
        }
    },
    zeros: {
        name: 'Finais Zero', emoji: '0️⃣', color: 'rose',
        numbers: '10, 20, 30, 40, 50, 60',
        recommended: [0, 1], extra: [2],
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => { d[r.dezenas.filter(n => ZEROS.includes(n)).length]++; });
            return d;
        },
        getValue: (r) => r.dezenas.filter(n => ZEROS.includes(n)).length
    },
    sameEnding: {
        name: 'Finais Iguais', emoji: '🔚', color: 'pink',
        recommended: [0, 1, 2], extra: [],
        unit: 'pares',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => {
                const endings: Record<number, number> = {};
                r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
                const pairs = Object.values(endings).filter(c => c >= 2).length;
                d[Math.min(pairs, 6)]++;
            });
            return d;
        },
        getValue: (r) => {
            const endings: Record<number, number> = {};
            r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            return Object.values(endings).filter(c => c >= 2).length;
        }
    },
    consecutive: {
        name: 'Consecutivos', emoji: '📏', color: 'cyan',
        recommended: [0, 1], extra: [2],
        unit: 'pares',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 5; i++) d[i] = 0;
            results.forEach(r => {
                let pairs = 0;
                for (let i = 1; i < r.dezenas.length; i++) {
                    if (r.dezenas[i] - r.dezenas[i - 1] === 1) pairs++;
                }
                d[pairs]++;
            });
            return d;
        },
        getValue: (r) => {
            let pairs = 0;
            for (let i = 1; i < r.dezenas.length; i++) {
                if (r.dezenas[i] - r.dezenas[i - 1] === 1) pairs++;
            }
            return pairs;
        }
    },
    insideOutside: {
        name: 'Dentro/Fora', emoji: '🎯', color: 'violet',
        recommended: [1, 2, 3], extra: [0, 4],
        unit: 'fora',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            if (results.length < 11) return d;
            for (let i = 10; i < results.length; i++) {
                const last10 = results.slice(i - 10, i);
                const numbersIn10 = new Set<number>();
                last10.forEach(r => r.dezenas.forEach(n => numbersIn10.add(n)));
                const outside = results[i].dezenas.filter(n => !numbersIn10.has(n)).length;
                d[outside]++;
            }
            return d;
        },
        getValue: (r, idx, results) => {
            if (idx < 10) return 0;
            const last10 = results.slice(idx - 10, idx);
            const numbersIn10 = new Set<number>();
            last10.forEach(res => res.dezenas.forEach(n => numbersIn10.add(n)));
            return r.dezenas.filter(n => !numbersIn10.has(n)).length;
        }
    },
    sameEnding3: {
        name: 'Finais Triplos', emoji: '🔚', color: 'pink',
        recommended: [0], extra: [1],
        unit: 'trincas',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 2; i++) d[i] = 0;
            results.forEach(r => {
                const endings: Record<number, number> = {};
                r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
                const trios = Object.values(endings).filter(c => c >= 3).length;
                d[Math.min(trios, 2)]++;
            });
            return d;
        },
        getValue: (r) => {
            const endings: Record<number, number> = {};
            r.dezenas.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
            const trios = Object.values(endings).filter(c => c >= 3).length;
            return Math.min(trios, 2);
        }
    },
    emptyLines: {
        name: 'Linhas Vazias', emoji: '↔️', color: 'green',
        recommended: [1, 2, 3], extra: [],
        unit: 'vazias',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 6; i++) d[i] = 0;
            results.forEach(r => {
                const lines = new Set(r.dezenas.map(n => Math.floor((n - 1) / 10)));
                d[6 - lines.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const lines = new Set(r.dezenas.map(n => Math.floor((n - 1) / 10)));
            return 6 - lines.size;
        }
    },
    emptyCols: {
        name: 'Colunas Vazias', emoji: '↕️', color: 'purple',
        recommended: [4, 5, 6], extra: [7],
        unit: 'vazias',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 10; i++) d[i] = 0;
            results.forEach(r => {
                const cols = new Set(r.dezenas.map(n => (n - 1) % 10));
                d[10 - cols.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const cols = new Set(r.dezenas.map(n => (n - 1) % 10));
            return 10 - cols.size;
        }
    },
    emptyQuads: {
        name: 'Quadrantes Vazios', emoji: '🔳', color: 'blue',
        recommended: [0, 1], extra: [2],
        unit: 'vazios',
        getDistrib: (results) => {
            const d: Record<string, number> = {};
            for (let i = 0; i <= 4; i++) d[i] = 0;
            const getQuad = (n: number) => {
                const row = Math.floor((n - 1) / 10);
                const col = (n - 1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            results.forEach(r => {
                const quads = new Set(r.dezenas.map(n => getQuad(n)));
                d[4 - quads.size]++;
            });
            return d;
        },
        getValue: (r) => {
            const getQuad = (n: number) => {
                const row = Math.floor((n - 1) / 10);
                const col = (n - 1) % 10;
                if (row < 3) return col < 5 ? 1 : 2;
                return col < 5 ? 3 : 4;
            };
            const quads = new Set(r.dezenas.map(n => getQuad(n)));
            return 4 - quads.size;
        }
    }
};
