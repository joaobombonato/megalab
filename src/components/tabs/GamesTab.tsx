import React from 'react';
import { Draw, GameCandidate } from '../../types';
import { GameCard } from '../../features/recommendations/components/GameCard';
import { 
    Zap,
    RefreshCw, 
    ShieldCheck, 
    Layers,
    Brain,
    Target
} from 'lucide-react';
import { FunnelVisualizer } from '../FunnelVisualizer';

interface GamesTabProps {
  draws: Draw[];
  games: GameCandidate[];
  analysis: any;
  generateNewGames: () => void;
}

export const GamesTab: React.FC<GamesTabProps> = ({ draws, games, analysis, generateNewGames }) => {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Legend & Summary Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-6 py-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex-1">
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <Brain size={24} className="text-emerald-500" /> Inteligência Artificial Preditiva
            </h2>
            <p className="text-[11px] text-slate-400 mt-1 font-bold uppercase tracking-wider">
              Análise simultânea de 11 camadas estatísticas para geração de jogos inteligentes
            </p>
          </div>
          <button 
                onClick={generateNewGames}
                className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-2xl hover:bg-slate-800 transition active:scale-95 shadow-xl font-black text-xs uppercase tracking-widest"
              >
                <RefreshCw size={18} className="text-emerald-400" /> Regenerar Jogos
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-3">
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Target size={14} className="text-blue-500" /> Legenda das Dezenas
             </h3>
             <div className="space-y-2">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-[10px] text-white font-black shadow-lg">00</div>
                    <div>
                        <div className="text-[10px] font-black text-slate-700">Dentro (Top 10)</div>
                        <div className="text-[9px] text-slate-400 font-bold leading-none">Sorteados nos últimos 10 concursos</div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center text-[10px] text-white font-black shadow-lg">00</div>
                    <div>
                        <div className="text-[10px] font-black text-slate-700">Repetido (Last)</div>
                        <div className="text-[9px] text-slate-400 font-bold leading-none">Presentes no sorteio anterior</div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-[10px] text-white font-black shadow-lg">00</div>
                    <div>
                        <div className="text-[10px] font-black text-slate-700">Fora (Frio)</div>
                        <div className="text-[9px] text-slate-400 font-bold leading-none">Ausentes nos últimos 10 concursos</div>
                    </div>
                </div>
             </div>
          </div>

          <div className="lg:col-span-3 bg-slate-50 rounded-2xl p-4 border border-slate-100">
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <ShieldCheck size={14} className="text-emerald-500" /> Metodologia de 11 Camadas
             </h3>
             <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
                {[
                    'Frequência Histórica (35%)', 'Tendência Temporal (Heatmap)', 
                    'Atrasos Críticos (Gaps)', 'Simulação Monte Carlo',
                    'Análise Espacial (Quadras/Zonas)', 'Bônus de Combinatória (Templates)',
                    'Sinergia (Hot + Late)', 'Validação Atômica Estrutural',
                    'Status de Ciclo (Faltantes)', 'Tendência Recente/Curto Prazo',
                    'Filtro de Soma Mediana'
                ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-[10px] text-slate-600 font-bold">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {item}
                    </div>
                ))}
             </div>
          </div>
        </div>
      </div>

      {/* Funnel Visualization (if available in the first game) */}
      {games.length > 0 && games[0].funnelSteps && (
          <div className="animate-in slide-in-from-top-4 duration-700 delay-100">
             <FunnelVisualizer steps={games[0].funnelSteps} />
          </div>
      )}

      {/* Strategies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {games.map((game, i) => (
          <GameCard key={i} index={i} game={game} draws={draws} analysis={analysis} />
        ))}
      </div>


      {/* Info Card */}
      <div className="bg-emerald-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 p-8 opacity-10">
            <Zap size={120} />
        </div>
        <div className="relative z-10 max-w-2xl">
            <h3 className="text-2xl font-black mb-4 uppercase tracking-tighter">Observação Importante</h3>
            <p className="text-emerald-100 text-sm leading-relaxed font-bold">
                Os jogos gerados pela IA não são garantias de prêmio, mas sugestões matemáticas baseadas em padrões que se repetem em mais de 72% dos sorteios da história. 
                A estratégia de "Monte Carlo" simula desvios estatísticos, enquanto o "Neural Máximo" tenta equilibrar todas as leis juntas.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
                <div className="bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md border border-white/20 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck size={14} className="text-emerald-400" /> Atomic Validation Enabled
                </div>
                <div className="bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md border border-white/20 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                    <Layers size={14} className="text-emerald-400" /> 11-Layer Logic
                </div>
            </div>
        </div>
      </div>

    </div>
  );
};
