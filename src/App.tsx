import { useMegaSena } from './hooks/useMegaSena';
import { OverviewTab } from './components/tabs/OverviewTab';
import { PredictionsTab } from './components/tabs/PredictionsTab';
import { CyclesTab } from './components/tabs/CyclesTab';
import { PatternsTab } from './components/tabs/PatternsTab';
import { DistributionTab } from './components/tabs/DistributionTab';
import { FrequencyTab } from './components/tabs/FrequencyTab';
import { HistoryTab } from './components/tabs/HistoryTab';
import { GamesTab } from './components/tabs/GamesTab';
import {
  Brain, Calculator, Zap,
  BarChart2, Target, History, Repeat, Database, Sparkles
} from 'lucide-react';
import { useState } from 'react';

function App() {
  const { loading, data, games, lastDraw, analysis, generateNewGames } = useMegaSena();
  const [activeTab, setActiveTab] = useState('overview');

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white">
        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="animate-pulse text-emerald-400">Carregando Rede Neural...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'games', label: 'Jogos IA', icon: Sparkles },
    { id: 'overview', label: 'Visão Geral', icon: BarChart2 },
    { id: 'predictions', label: 'Previsões', icon: Zap },
    { id: 'patterns', label: 'Padrões', icon: Target },
    { id: 'cycles', label: 'Ciclos', icon: Repeat },
    { id: 'frequency', label: 'Frequência', icon: Calculator },
    { id: 'distribution', label: 'Distribuição', icon: Database },
    { id: 'history', label: 'Histórico', icon: History },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      {/* Header */}
      <header className="bg-slate-900 text-white pt-8 pb-32 px-4 shadow-xl">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-3">
                <Brain className="text-emerald-400" size={40} />
                MegaLab <span className="text-emerald-400">Pro 2.0</span>
              </h1>
              <p className="text-slate-400 mt-1 uppercase text-[10px] font-black tracking-[0.2em]">SISTEMA PREDITIVO DE ALTA PRECISÃO</p>
            </div>
            
            {lastDraw && (
              <div className="text-right bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Último Concurso Analisado</div>
                <div className="text-2xl font-black">#{lastDraw.concurso}</div>
                <div className="text-emerald-400 text-[10px] font-black uppercase">{lastDraw.data}</div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 -mt-20 space-y-8">
        
        {/* Navigation Tabs */}
        <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 p-2 flex overflow-x-auto gap-2 no-scrollbar sticky top-4 z-50">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-3 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all duration-300 whitespace-nowrap
                        ${activeTab === tab.id 
                            ? 'bg-slate-900 text-white shadow-lg scale-105' 
                            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                        }
                    `}
                >
                    <tab.icon size={16} className={activeTab === tab.id ? 'text-emerald-400' : ''} />
                    {tab.label}
                </button>
            ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[500px]">
            {activeTab === 'games' && <GamesTab draws={data} games={games} analysis={analysis} generateNewGames={generateNewGames} />}
            {activeTab === 'overview' && <OverviewTab draws={data} analysis={analysis} />}
            {activeTab === 'predictions' && lastDraw && <PredictionsTab draws={data} lastDraw={lastDraw} analysis={analysis} generateNewGames={generateNewGames} />}
            {activeTab === 'cycles' && <CyclesTab draws={data} analysis={analysis} />}
            {activeTab === 'patterns' && <PatternsTab draws={data} analysis={analysis} />}
            {activeTab === 'distribution' && <DistributionTab draws={data} analysis={analysis} />}
            {activeTab === 'frequency' && <FrequencyTab draws={data} analysis={analysis} />}
            {activeTab === 'history' && <HistoryTab draws={data} analysis={analysis} />}
        </div>

      </main>
    </div>
  );
}

export default App;
