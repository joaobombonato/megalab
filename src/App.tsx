import { useMegaSena } from './hooks/useMegaSena';
import { GameCard } from './components/GameCard';
import { OverviewTab } from './components/tabs/OverviewTab';
import { PredictionsTab } from './components/tabs/PredictionsTab';
import { CyclesTab } from './components/tabs/CyclesTab';
import { PatternsTab } from './components/tabs/PatternsTab';
import { DistributionTab } from './components/tabs/DistributionTab';
import { FrequencyTab } from './components/tabs/FrequencyTab';
import { HistoryTab } from './components/tabs/HistoryTab';
import {
  Brain, Calculator, RefreshCw, Zap,
  BarChart2, Target, History, Repeat, Database
} from 'lucide-react';
import { useState } from 'react';

function App() {
  const { loading, data, stats, games, lastDraw, analysis, generateNewGames } = useMegaSena();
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
              <p className="text-slate-400 mt-1">Sistema de Inteligência Artificial Preditiva</p>
            </div>
            
            {lastDraw && (
              <div className="text-right bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/10">
                <div className="text-xs text-slate-400 uppercase tracking-wider font-bold">Último Sorteio</div>
                <div className="text-2xl font-bold">#{lastDraw.concurso}</div>
                <div className="text-emerald-400 text-sm">{lastDraw.data}</div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 -mt-24 space-y-8">
        
        {/* IA Section - Always Top Priority */}
        <section className="bg-gradient-to-br from-emerald-900 to-slate-900 p-6 rounded-2xl shadow-2xl border border-emerald-500/30">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Zap className="text-yellow-400 fill-current animate-pulse" />
              Jogos da Inteligência Artificial
            </h2>
            <button 
              onClick={generateNewGames}
              className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-lg hover:bg-emerald-400 transition active:scale-95 shadow-lg font-bold"
            >
              <RefreshCw size={18} />
              Regenerar
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {games.map((game, i) => (
              <GameCard key={i} index={i} game={game} />
            ))}
          </div>
        </section>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-2 flex overflow-x-auto gap-2 no-scrollbar">
            {tabs.map(tab => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg font-bold transition whitespace-nowrap
                        ${activeTab === tab.id 
                            ? 'bg-slate-900 text-white shadow-md' 
                            : 'text-slate-600 hover:bg-slate-100'
                        }
                    `}
                >
                    <tab.icon size={18} />
                    {tab.label}
                </button>
            ))}
        </div>

        {/* Tab Content */}
        <div className="min-h-[500px]">
            {activeTab === 'overview' && <OverviewTab draws={data} stats={stats} analysis={analysis} />}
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
