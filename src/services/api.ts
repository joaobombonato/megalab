import { Draw } from '../types';

export const DataService = {
  async fetchResults(): Promise<Draw[]> {
    try {
      const response = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena');
      if (!response.ok) throw new Error('API Error');
      
      const data = await response.json();
      
      // Normalize data
      return data.map((d: any) => ({
        concurso: d.concurso,
        data: d.data,
        dezenas: d.dezenas.map((n: string) => parseInt(n)).sort((a: number, b: number) => a - b)
      })).sort((a: Draw, b: Draw) => a.concurso - b.concurso);
      
    } catch (error) {
      console.warn('Using fallback data due to API error');
      return this.getFallbackData();
    }
  },

  getFallbackData(): Draw[] {
    // Minimal fallback set just to not crash, in production we would have a larger JSON file
    return [
        { concurso: 2670, data: "16/01/2024", dezenas: [13, 14, 25, 32, 45, 59] },
        { concurso: 2669, data: "13/01/2024", dezenas: [4, 18, 23, 30, 48, 51] },
        { concurso: 2668, data: "11/01/2024", dezenas: [5, 12, 19, 33, 41, 56] },
        // ... user would normally expect more data here
    ];
  }
};
