import { Draw } from '../../types';

export interface PatternConfig {
    name: string;
    emoji: string;
    color: string;
    recommended: (number | string)[];
    extra: (number | string)[];
    unit?: string;
    numbers?: string;
    getValue: (r: Draw, idx: number, results: Draw[]) => number | string;
    getDistrib: (results: Draw[]) => Record<string, number>;
}

export interface PatternData {
    name: string;
    emoji: string;
    distribution: Record<string, number>;
    recommended: (number | string)[];
    extra: (number | string)[];
    recCount: number;
    totalCount: number;
    recPercent: string;
    totalPercent: string;
    delays: Record<string, number>;
    avgIntervals: Record<string, string>;
    total: number;
    unit: string;
    minRec: number | string;
    maxRec: number | string;
}

export interface Alert {
    type: 'pattern' | 'zone' | 'cycle';
    category: string;
    message: string;
    severity: 'high' | 'medium' | 'low';
    value?: string | number;
    delay?: number;
    avg?: number;
}
