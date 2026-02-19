export const ZONES: Record<string, (n: number) => boolean> = {
    '01-09': (n: number) => n >= 1 && n <= 9,
    '10-19': (n: number) => n >= 10 && n <= 19,
    '20-29': (n: number) => n >= 20 && n <= 29,
    '30-39': (n: number) => n >= 30 && n <= 39,
    '40-49': (n: number) => n >= 40 && n <= 49,
    '50-59': (n: number) => n >= 50 && n <= 59,
    '60': (n: number) => n === 60
};

export const ZONE_ORDER = ['01-09', '10-19', '20-29', '30-39', '40-49', '50-59', '60'];
