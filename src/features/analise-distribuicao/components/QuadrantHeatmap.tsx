import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { Draw } from '../../../types';

interface QuadrantHeatmapProps {
    filteredDraws: Draw[];
}

export const QuadrantHeatmap: React.FC<QuadrantHeatmapProps> = ({ filteredDraws }) => {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3 mb-6">
              <LayoutGrid size={24} className="text-amber-600" /> Mapa de Calor: Quadrantes do Volante
          </h3>
          <div className="grid grid-cols-2 gap-4">
              {/* Grid Visual 6x10 com Quadrantes */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <div className="grid grid-cols-10 gap-0.5" style={{ aspectRatio: '10/6' }}>
                      {Array.from({ length: 60 }, (_, i) => {
                          const num = i + 1;
                          const count = filteredDraws.reduce((acc, d) => acc + (d.dezenas.includes(num) ? 1 : 0), 0);
                          const maxCount = Math.max(...Array.from({ length: 60 }, (_, j) => 
                              filteredDraws.reduce((acc, d) => acc + (d.dezenas.includes(j + 1) ? 1 : 0), 0)
                          )) || 1;
                          const intensity = count / maxCount;
                          
                          // Determinar quadrante para borda
                          const row = Math.floor(i / 10);
                          const col = i % 10;
                          const borderRight = col === 4 && row < 6;
                          const borderBottom = row === 2;
                          
                          return (
                              <div 
                                  key={num}
                                  className={`flex items-center justify-center text-[8px] font-bold rounded-sm transition-all hover:scale-110 hover:z-10 ${
                                      borderRight ? 'border-r-2 border-amber-400' : ''
                                  } ${borderBottom ? 'border-b-2 border-amber-400' : ''}`}
                                  style={{
                                      backgroundColor: `rgba(245, 158, 11, ${0.1 + intensity * 0.8})`,
                                      color: intensity > 0.5 ? 'white' : 'rgb(71, 85, 105)'
                                  }}
                                  title={`${num}: ${count}x (${((count / (filteredDraws.length || 1)) * 100).toFixed(1)}%)`}
                              >
                                  {num.toString().padStart(2, '0')}
                              </div>
                          );
                      })}
                  </div>
                  <div className="flex justify-center gap-4 mt-4 text-[9px] font-bold text-slate-500">
                      <span className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: 'rgba(245, 158, 11, 0.2)' }}></div> Frio
                      </span>
                      <span className="flex items-center gap-1">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: 'rgba(245, 158, 11, 0.9)' }}></div> Quente
                      </span>
                  </div>
              </div>
              
              {/* Stats dos 4 Quadrantes */}
              <div className="grid grid-cols-2 gap-3">
                  {[
                      { name: 'Q1', label: 'Superior Esquerdo', nums: [1,2,3,4,5,11,12,13,14,15,21,22,23,24,25], color: 'emerald' },
                      { name: 'Q2', label: 'Superior Direito', nums: [6,7,8,9,10,16,17,18,19,20,26,27,28,29,30], color: 'blue' },
                      { name: 'Q3', label: 'Inferior Esquerdo', nums: [31,32,33,34,35,41,42,43,44,45,51,52,53,54,55], color: 'amber' },
                      { name: 'Q4', label: 'Inferior Direito', nums: [36,37,38,39,40,46,47,48,49,50,56,57,58,59,60], color: 'purple' }
                  ].map(quad => {
                      const count = filteredDraws.reduce((acc, d) => acc + d.dezenas.filter(n => quad.nums.includes(n)).length, 0);
                      const total = filteredDraws.length * 6;
                      const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
                      const avgPerDraw = filteredDraws.length > 0 ? (count / filteredDraws.length).toFixed(1) : '0';
                      
                      return (
                          <div key={quad.name} className={`bg-${quad.color}-50 border border-${quad.color}-100 p-4 rounded-xl`}>
                              <div className={`text-lg font-black text-${quad.color}-600`}>{quad.name}</div>
                              <div className="text-[10px] font-bold text-slate-500 mb-2">{quad.label}</div>
                              <div className="text-2xl font-black text-slate-800">{avgPerDraw}</div>
                              <div className="text-[10px] text-slate-500">dezenas/sorteio</div>
                              <div className={`text-sm font-bold text-${quad.color}-600 mt-1`}>{pct}%</div>
                          </div>
                      );
                  })}
              </div>
          </div>
      </div>
    );
};
