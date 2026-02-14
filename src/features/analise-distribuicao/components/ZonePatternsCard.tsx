import React from 'react';
import { Layers, AlertCircle } from 'lucide-react';

interface ZonePatternsCardProps {
    enhancedZonePatterns: any[];
    zoneFilterStats: any;
    zonePatternFilter: string;
    setZonePatternFilter: (v: string) => void;
}

export const ZonePatternsCard: React.FC<ZonePatternsCardProps> = ({
    enhancedZonePatterns, zoneFilterStats, zonePatternFilter, setZonePatternFilter
}) => {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mt-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
                <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                    <Layers size={24} className="text-indigo-600" /> Padrões de Zonas
                </h3>
                <p className="text-slate-400 text-xs mt-1">Combinações de zonas classificadas por temperatura e frequência histórica</p>
            </div>
            
            <div className="flex flex-col items-end gap-2">
                <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                    {[
                        { id: 'ouro', label: `Ouro ${zoneFilterStats.ouro.pct}% (${zoneFilterStats.ouro.count})` },
                        { id: 'prata', label: `Prata ${zoneFilterStats.prata.pct}% (${zoneFilterStats.prata.count})` },
                        { id: 'bronze', label: `Bronze ${zoneFilterStats.bronze.pct}% (${zoneFilterStats.bronze.count})` },
                        { id: 'raro', label: `Raro ${zoneFilterStats.raro.pct}% (${zoneFilterStats.raro.count})` },
                        { id: 'rarissimo', label: `Raríssimo ${zoneFilterStats.rarissimo.pct}% (${zoneFilterStats.rarissimo.count})` }
                    ].map(f => (
                        <button
                            key={f.id}
                            onClick={() => setZonePatternFilter(f.id)}
                            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition whitespace-nowrap ${
                                zonePatternFilter === f.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
                
                <button
                    onClick={() => setZonePatternFilter('atrasados')}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                        zonePatternFilter === 'atrasados' 
                            ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                            : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                    }`}
                >
                    Padrões Atrasados ({zoneFilterStats.atrasados.count})
                </button>
            </div>
        </div>
        
        {/* Legenda explicativa Zonas */}
        <div className="bg-indigo-50 border border-indigo-200 p-4 rounded-xl mb-8">
            <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                <span className="text-xs font-black text-indigo-700 uppercase">Legenda e Classificação de Zonas</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                    <p className="text-[10px] text-indigo-800 font-bold uppercase tracking-tight">Definição das Zonas:</p>
                    <p className="text-[10px] text-slate-600 leading-relaxed grid grid-cols-2 gap-x-2">
                        <span><strong>Z0:</strong> 01-09</span> <span><strong>Z1:</strong> 10-19</span>
                        <span><strong>Z2:</strong> 20-29</span> <span><strong>Z3:</strong> 30-39</span>
                        <span><strong>Z4:</strong> 40-49</span> <span><strong>Z5:</strong> 50-59</span>
                        <span className="col-span-2"><strong>Z6:</strong> 60</span>
                    </p>
                </div>
                <div className="space-y-2 border-l border-indigo-100 pl-4">
                    <p className="text-[10px] text-indigo-800 font-bold uppercase tracking-tight">Tiers de Frequência (por posição):</p>
                    <p className="text-[10px] text-slate-600 leading-relaxed">
                        <span className="text-yellow-600 font-black">Ouro:</span> Top padrões (cobertura ~40%) <br/>
                        <span className="text-slate-500 font-black">Prata:</span> Padrões médios (cobertura ~70%) <br/>
                        <span className="text-orange-600 font-black">Bronze:</span> Padrões comuns (cobertura ~90%)
                    </p>
                </div>
                <div className="bg-white/50 p-3 rounded-lg border border-indigo-100 flex flex-col justify-center">
                    <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                        <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                    </p>
                    <p className="text-[9px] text-slate-500 leading-tight">
                        Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                    </p>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {enhancedZonePatterns.map((p, i) => {
                const simplifiedName = p.pattern
                    .split(', ')
                    .map((z: string) => {
                        if (z === '01-09') return 'Z0';
                        if (z === '10-19') return 'Z1';
                        if (z === '20-29') return 'Z2';
                        if (z === '30-39') return 'Z3';
                        if (z === '40-49') return 'Z4';
                        if (z === '50-59') return 'Z5';
                        if (z === '60') return 'Z6';
                        return z;
                    })
                    .join(', ');

                // Alerta apenas para Ouro (nova política de tiers)
                const isLate = p.classification === 'Ouro' && p.currentDelay > p.everyX;
                
                return (
                    <div key={i} className={`border p-4 rounded-2xl transition group flex flex-col justify-between ${
                        isLate ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'
                    }`}>
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                    p.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                    p.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                    p.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                    p.classification === 'Raro' ? 'bg-indigo-400 text-white' : 'bg-slate-600 text-slate-300'
                                }`}>
                                    {p.classification}
                                </span>
                                <span className="text-[9px] text-slate-400 font-bold uppercase">{p.count}x ocorrências</span>
                            </div>
                            <div className="text-sm font-black text-slate-700 group-hover:text-indigo-600 transition mb-3 tracking-tighter">
                                {simplifiedName}
                            </div>
                        </div>
                        <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                            <div className="flex flex-col">
                                <div className="text-xl font-black text-indigo-600 leading-none">{p.pct}%</div>
                                <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                    <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{p.everyX}</span></span>
                                    <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                        {isLate && <AlertCircle size={10} />}
                                        Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{p.currentDelay}</span>
                                    </span>
                                </div>
                            </div>
                            <div className={`text-[8px] font-black text-right uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                1x a cada <br/> {p.everyX} sorteios
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
    );
};
