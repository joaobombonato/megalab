export interface Draw {
  concurso: number;
  data: string;
  dezenas: number[];
}

export interface StatSummary {
  min: number;
  max: number;
  avg: number;
  median: number;
  q1: number;
  q3: number;
  stdDev: number;
}

export interface GapStats {
  [number: number]: {
    avg: number;
    max: number;
    current: number;
    history: number[];
    isCritical: boolean;
  };
}

export interface ClusterStats {
  duplas: Record<string, number>;
  quadras: Record<string, number>;
  quinas: Record<string, number>;
}

export interface TrioStats {
  [key: string]: number;
}

export interface HeatMap {
  [number: number]: number; // 0-100
}

export interface TransitionMatrix {
  [from: number]: Record<number, number>; // number -> prob %
}

export type FunnelStage = 'zones' | 'inside_out' | 'selection' | 'validation';

export interface FunnelStep {
    stage: FunnelStage;
    inputSize: number;
    outputSize: number;
    description: string;
    eliminated?: number[];
    selected?: number[];
    details?: string[];
}

export interface FunnelResult {
    game: GameCandidate;
    steps: FunnelStep[];
}

export interface GameCandidate {
  numbers: number[];
  score: number;
  strategy: string;
  rationale: string[];
  triggers?: string[];
  patterns?: string[];
  funnelSteps?: FunnelStep[];
}

export interface NeuralScore {
  [number: number]: {
    total: number;
    components: {
      frequency: number;
      heat: number;
      gap: number;
      monteCarlo: number;
      zone: number;
      template: number;
      cycle: number;
    };
  };
}

export interface CycleEvent {
    contest: number;
    startContest: number;
    lastNumber: number;
    duration: number;
}

export interface CycleStats {
    avgDuration: string;
    minDuration: number;
    maxDuration: number;
    cycles: number;
}

export interface MultiNumberStats {
    key: string;
    count: number;
    lastContest: number;
    minInterval: number;
    maxInterval: number;
    avgExpected: number;
    avgRealSpacing: number;
    currentDelay: number;
    confidence: number;
    saturation: number;
}

