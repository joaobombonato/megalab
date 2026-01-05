import React from 'react';
import { GameCandidate } from '../types';
import { CheckCircle2, TrendingUp } from 'lucide-react';

interface GameCardProps {
  game: GameCandidate;
  index: number;
}

export const GameCard: React.FC<GameCardProps> = ({ game, index }) => {
  const gradient = [
    'from-emerald-500 to-teal-700',
    'from-blue-500 to-indigo-700',
    'from-purple-500 to-violet-700',
    'from-orange-500 to-red-700'
  ][index % 4];

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden flex flex-col h-full">
      <div className={`bg-gradient-to-r ${gradient} p-4 text-white`}>
        <div className="flex justify-between items-center mb-2">
          <span className="bg-white/20 px-2 py-1 rounded text-xs font-bold uppercase tracking-wider backdrop-blur-sm">
            Estratégia {index + 1}
          </span>
          {game.score >= 90 && <CheckCircle2 size={18} className="text-emerald-300" />}
        </div>
        <h3 className="font-bold text-lg leading-tight">{game.strategy}</h3>
      </div>
      
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex flex-wrap gap-2 justify-center mb-4">
          {game.numbers.map((num) => (
            <div 
              key={num} 
              className="w-10 h-10 rounded-full bg-slate-100 text-slate-800 font-bold flex items-center justify-center shadow-inner border border-slate-200"
            >
              {String(num).padStart(2, '0')}
            </div>
          ))}
        </div>
        
        <div className="mt-auto space-y-2">
          <p className="text-xs font-bold text-slate-400 uppercase">Racional da IA:</p>
          {game.rationale.map((reason, i) => (
            <div key={i} className="flex gap-2 items-start text-sm text-slate-600">
              <TrendingUp size={14} className="mt-1 text-slate-400 shrink-0" />
              <span>{reason}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
