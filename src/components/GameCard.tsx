import { GameCandidate, Draw } from '../types';
import { CheckCircle2 } from 'lucide-react';
import { StatsEngine } from '../core/stats';

interface GameCardProps {
  game: GameCandidate;
  index: number;
  draws: Draw[];
  analysis: any;
}

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59];
const FIBONACCI = [1, 2, 3, 5, 8, 13, 21, 34, 55];
const MULT3 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60];
const FRAME = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 21, 30, 31, 40, 41, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

export const GameCard: React.FC<GameCardProps> = ({ game, index, draws, analysis }) => {
  const gradient = [
    'from-emerald-500 to-teal-700',
    'from-blue-500 to-indigo-700',
    'from-purple-500 to-violet-700',
    'from-orange-500 to-red-700'
  ][index % 4];

  const lastDraw = draws[draws.length - 1];
  const last10 = draws.slice(-10);
  const numbersInLast10 = new Set<number>();
  last10.forEach(d => d.dezenas.forEach(n => numbersInLast10.add(n)));

  const getBallStyle = (num: number) => {
    const isRepeated = lastDraw.dezenas.includes(num);
    const isInside = numbersInLast10.has(num);

    if (isRepeated) return 'bg-purple-500 text-white border-purple-600 shadow-purple-500/30';
    if (isInside) return 'bg-emerald-500 text-white border-emerald-600 shadow-emerald-500/30';
    return 'bg-red-500 text-white border-red-600 shadow-red-500/30';
  };

  // Calculate Stats for this specific game
  const nums = [...game.numbers].sort((a,b) => a-b);
  const sum = nums.reduce((a,b) => a+b, 0);
  const odds = nums.filter(n => n % 2 !== 0).length;
  const primes = nums.filter(n => PRIMES.includes(n)).length;
  const fib = nums.filter(n => FIBONACCI.includes(n)).length;
  const mult3 = nums.filter(n => MULT3.includes(n)).length;
  const frame = nums.filter(n => FRAME.includes(n)).length;
  const repeated = nums.filter(n => lastDraw.dezenas.includes(n)).length;
  const inside = nums.filter(n => numbersInLast10.has(n)).length;
  const outside = 6 - inside;
  
  const zeros = nums.filter(n => n % 10 === 0).length;
  const endings: Record<number, number> = {};
  nums.forEach(n => { const e = n % 10; endings[e] = (endings[e] || 0) + 1; });
  const sameEnd = Object.values(endings).filter(c => c >= 2).length;
  
  let consec = 0;
  for (let i = 1; i < nums.length; i++) {
      if (nums[i] - nums[i-1] === 1) consec++;
  }

  // Zone Analysis for 7 zones (Cycle of Zones logic)
  const zoneCountsArr = Array(7).fill(0);
  nums.forEach(n => {
    if (n >= 1 && n <= 9) zoneCountsArr[0]++;
    else if (n >= 10 && n <= 19) zoneCountsArr[1]++;
    else if (n >= 20 && n <= 29) zoneCountsArr[2]++;
    else if (n >= 30 && n <= 39) zoneCountsArr[3]++;
    else if (n >= 40 && n <= 49) zoneCountsArr[4]++;
    else if (n >= 50 && n <= 59) zoneCountsArr[5]++;
    else if (n === 60) zoneCountsArr[6]++;
  });
  const zonesStr = zoneCountsArr.join('-');

  // Check Alerts based on Pattern Data Engine (v3.1)
  const checkAlert = (patternId: string, value: number | string) => {
    if (!analysis?.patternData) return false;
    const data = analysis.patternData[patternId];
    if (!data) return false;

    // Normalização para categorias com faixas (Soma)
    let normalizedValue = value;
    if (patternId === 'sum') {
        const s = Number(value);
        if (s < 132) normalizedValue = '66-131';
        else if (s < 155) normalizedValue = '132-154';
        else if (s < 184) normalizedValue = '155-183';
        else if (s < 211) normalizedValue = '184-210';
        else if (s < 234) normalizedValue = '211-233';
        else normalizedValue = '234-331';
    }

    const delay = data.delays[normalizedValue];
    const avg = parseFloat(data.avgIntervals[normalizedValue]);

    return !isNaN(avg) && delay > avg;
  };

  const delayPattern = nums.map(n => {
      for (let i = draws.length - 1; i >= Math.max(0, draws.length - 10); i--) {
          if (draws[i].dezenas.includes(n)) return draws.length - 1 - i + 1; // +1 makes it 1-10 for inside
      }
      return 0; // 0 for Outside
  });

  const templateName = StatsEngine.identifyTemplate(delayPattern);

  const sameEnd3 = nums.reduce((acc, n) => {
      const e = n % 10;
      acc[e] = (acc[e] || 0) + 1;
      return acc;
  }, {} as Record<number, number>);
  const triosCount = Object.values(sameEnd3).filter(c => c >= 3).length;

  const statsBreakdown = [
    { label: 'Soma', value: sum, alert: checkAlert('sum', sum) },
    { label: 'Ímpares', value: odds, alert: checkAlert('odds', odds) },
    { label: 'Primos', value: primes, alert: checkAlert('primes', primes) },
    { label: 'Fibonacci', value: fib, alert: checkAlert('fibonacci', fib) },
    { label: 'Múlt.3', value: mult3, alert: checkAlert('mult3', mult3) },
    { label: 'Moldura', value: frame, alert: checkAlert('frame', frame) },
    { label: 'Repetidos', value: repeated, alert: checkAlert('repeated', repeated) },
    { label: 'Finais Zero', value: zeros, alert: checkAlert('zeros', zeros) },
    { label: 'Finais Iguais', value: sameEnd, alert: checkAlert('sameEnding', sameEnd) },
    { label: 'Fin. Triplos', value: triosCount, alert: checkAlert('sameEnding3', triosCount) },
    { label: 'Consecutivos', value: consec, alert: checkAlert('consecutive', consec) },
    { label: 'Dentro', value: inside, alert: false },
    { label: 'Fora', value: outside, alert: checkAlert('insideOutside', outside) },
    { label: 'Zonas', value: zonesStr, alert: checkAlert('Zona', '') }, // Zone check still uses general alerts
    { label: 'Template', value: templateName, alert: false }
  ];

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden flex flex-col h-full hover:shadow-xl transition-shadow">
      <div className={`bg-gradient-to-r ${gradient} p-4 text-white`}>
        <div className="flex justify-between items-center mb-2">
          <span className="bg-white/20 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
            Estratégia {index + 1}
          </span>
          {game.score >= 90 && <CheckCircle2 size={16} className="text-emerald-300" />}
        </div>
        <h3 className="font-bold text-base leading-tight">{game.strategy}</h3>
      </div>
      
      <div className="p-4 flex-1 flex flex-col">
        <div className="grid grid-cols-3 gap-3 justify-items-center mb-8 max-w-[220px] mx-auto">
          {game.numbers.map((num) => (
            <div 
              key={num} 
              className={`w-10 h-10 rounded-full text-sm font-black flex items-center justify-center shadow-lg border-2 transition-transform hover:scale-110 ${getBallStyle(num)}`}
            >
              {String(num).padStart(2, '0')}
            </div>
          ))}
        </div>

        {/* Detailed Stats Grid */}
        <div className="mb-6 bg-slate-50 rounded-xl p-3 border border-slate-100">
           <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Composição Técnica:</p>
           
           {/* Common Stats (Flexbox wrapping) */}
           <div className="flex flex-wrap gap-x-2 gap-y-1 mb-2">
              {statsBreakdown.filter(s => s.label !== 'Zonas' && s.label !== 'Template').map((s, i, arr) => (
                <div key={i} className="text-[10px] leading-relaxed flex items-center">
                   <span className="text-slate-500 font-bold">{s.label}:</span>
                   <span className={`ml-1 font-black ${s.alert ? 'text-amber-600' : 'text-slate-800'}`}>
                      {s.value}{s.alert ? ' (⚠️)' : ''}
                   </span>
                   {i < arr.length - 1 && <span className="ml-2 text-slate-300">|</span>}
                </div>
              ))}
           </div>

           {/* Large Stats (Isolated Lines) */}
           <div className="pt-1 border-t border-slate-100 flex flex-col gap-1">
              {statsBreakdown.filter(s => s.label === 'Zonas' || s.label === 'Template').map((s, i) => (
                <div key={i} className="text-[10px] leading-relaxed">
                   <span className="text-slate-500 font-bold">{s.label}:</span>
                   <span className={`ml-1 font-black ${s.alert ? 'text-amber-600' : 'text-slate-800'}`}>
                      {s.value}{s.alert ? ' (⚠️)' : ''}
                   </span>
                </div>
              ))}
           </div>
        </div>
        
        <div className="mt-auto space-y-4">
          <div className="space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-1 mb-2">Racional da IA:</p>
            <div className="space-y-1.5">
              {game.rationale.map((reason, i) => (
                <div key={i} className="flex gap-2 items-start text-[11px] text-slate-700 leading-tight">
                  <div className="w-1 h-1 rounded-full bg-slate-300 mt-1.5 shrink-0" />
                  <span>{reason}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50/50 rounded-lg p-3 border border-blue-100">
            <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-1.5">Alertas de Atrasos Utilizados:</p>
            <ul className="space-y-1">
                {(game.triggers && game.triggers.length > 0) ? (
                    game.triggers.map((trigger, i) => (
                        <li key={i} className="text-[10px] text-blue-900 font-bold leading-tight flex items-center gap-1">
                            <span className="text-amber-500 text-[8px]">⚠️</span> {trigger}
                        </li>
                    ))
                ) : (
                    <li className="text-[10px] text-blue-400 italic">Atrasos individuais e ciclo.</li>
                )}
            </ul>
          </div>

          {(game.patterns && game.patterns.length > 0) && (
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Padrões Identificados (Histórico):</p>
                <ul className="space-y-1">
                    {game.patterns.map((pattern, i) => (
                        <li key={i} className="text-[10px] text-slate-700 font-bold leading-tight flex items-center gap-1">
                            <div className="w-1 h-1 rounded-full bg-slate-300" /> {pattern}
                        </li>
                    ))}
                </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};



