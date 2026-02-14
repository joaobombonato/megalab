import { AlertCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface GabaritoSectionProps {
    title: string;
    icon: LucideIcon;
    color: 'emerald' | 'blue' | 'purple' | 'amber' | 'indigo';
    filter: string;
    setFilter: (v: string) => void;
    stats: any;
    data: any[];
    totalDraws: number;
    formatPattern: (pattern: string) => string;
    legendDefinition: React.ReactNode;
}

export const GabaritoSection: React.FC<GabaritoSectionProps> = ({
    title, icon: Icon, color, filter, setFilter, stats, data, totalDraws, formatPattern, legendDefinition
}) => {
    // Map colors based on the passed color prop
    const colorMap = {
        emerald: {
            bg: 'bg-emerald-600', text: 'text-emerald-600', border: 'border-emerald-200', bgLight: 'bg-emerald-50', hoverBorder: 'hover:border-emerald-200',
            btnActive: 'bg-emerald-600', btnText: 'text-emerald-700', tierText: 'text-emerald-700',
            btnBorder: 'border-emerald-600', icon: 'text-emerald-600'
        },
        blue: {
            bg: 'bg-blue-600', text: 'text-blue-600', border: 'border-blue-200', bgLight: 'bg-blue-50', hoverBorder: 'hover:border-blue-200',
            btnActive: 'bg-blue-600', btnText: 'text-blue-700', tierText: 'text-blue-700',
            btnBorder: 'border-blue-600', icon: 'text-blue-600'
        },
        purple: {
            bg: 'bg-purple-600', text: 'text-purple-600', border: 'border-purple-200', bgLight: 'bg-purple-50', hoverBorder: 'hover:border-purple-200',
            btnActive: 'bg-purple-600', btnText: 'text-purple-700', tierText: 'text-purple-700',
            btnBorder: 'border-purple-600', icon: 'text-purple-600'
        },
        amber: {
            bg: 'bg-amber-600', text: 'text-amber-600', border: 'border-amber-200', bgLight: 'bg-amber-50', hoverBorder: 'hover:border-amber-200',
            btnActive: 'bg-amber-600', btnText: 'text-amber-700', tierText: 'text-amber-700',
            btnBorder: 'border-amber-600', icon: 'text-amber-600'
        },
        indigo: {
            bg: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-200', bgLight: 'bg-indigo-50', hoverBorder: 'hover:border-indigo-200',
            btnActive: 'bg-indigo-600', btnText: 'text-indigo-700', tierText: 'text-indigo-700',
            btnBorder: 'border-indigo-600', icon: 'text-indigo-600'
        }
    };

    const theme = colorMap[color];

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                <div>
                    <h3 className="text-xl font-black text-slate-800 uppercase italic tracking-widest flex items-center gap-3">
                        <Icon size={24} className={theme.icon} /> {title}
                    </h3>
                    {/* Subtitle could be passed as prop if needed, defaulting for now based on title or leaving generic */}
                </div>
                <div className="flex flex-col items-end gap-2">
                    <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 flex-wrap gap-1 justify-end">
                        {(['Ouro', 'Prata', 'Bronze', 'Raro', 'Raríssimo'] as const).map(tier => {
                            const tierKey = tier.toLowerCase().replace('í', 'i') as keyof typeof stats;
                            const tierStats = stats[tierKey];
                            return (
                                <button
                                    key={tier}
                                    onClick={() => setFilter(tier.toLowerCase())}
                                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition ${
                                        filter === tier.toLowerCase() ? `${theme.btnActive} text-white shadow-md` : 'text-slate-400 hover:bg-slate-200'
                                    }`}
                                >
                                    {tier} ({tierStats?.count || 0}) <span className="opacity-70">{tierStats?.pct || '0'}%</span>
                                </button>
                            );
                        })}
                    </div>
                    <button
                        onClick={() => setFilter('atrasados')}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition border ${
                            filter === 'atrasados' 
                                ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                                : 'text-amber-500 border-amber-200 hover:bg-amber-50'
                        }`}
                    >
                        Padrões Atrasados ({stats.atrasados?.count || 0})
                    </button>
                </div>
            </div>

            {/* Legenda */}
            <div className={`${theme.bgLight} border ${theme.border} p-3 rounded-xl mb-4`}>
                <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <div className={`w-2 h-2 rounded-full ${theme.bg.replace('bg-', 'bg-')}`}></div> {/* Tailwind dynamic class issue, sticking to simplistic approach */}
                            <span className={`text-xs font-black uppercase ${theme.tierText}`}>Legenda e Classificação</span>
                        </div>
                        <div className="text-[10px] text-slate-600 leading-relaxed mb-2">
                            {legendDefinition}
                        </div>
                        <p className={`text-[10px] font-bold uppercase tracking-tight mb-1 ${theme.tierText}`}>Tiers de Frequência (por posição):</p>
                        <p className="text-[10px] text-slate-500 leading-tight italic">
                            <span className="text-yellow-600 font-black">Ouro:</span> Top padrões (~40%) | 
                            <span className="text-slate-500 font-black mx-1">Prata:</span> Padrões médios (~70%) | 
                            <span className="text-orange-600 font-black">Bronze:</span> Padrões comuns (~90%)
                        </p>
                    </div>
                    <div className={`md:w-72 bg-white/50 p-2 rounded-lg border flex flex-col justify-center ${theme.border}`}>
                        <p className="text-[10px] text-amber-700 font-black uppercase mb-1 flex items-center gap-1">
                            <AlertCircle size={12} /> Alerta Pintado (Âmbar)
                        </p>
                        <p className="text-[9px] text-slate-500 leading-tight">
                            Quando o <strong>Atraso Atual</strong> supera a <strong>Média (1 a cada X)</strong>, o card fica destacado em âmbar indicando pressão de retorno.
                        </p>
                    </div>
                </div>
            </div>

            {/* Grid de Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {data.map((r, i) => {
                    const avgInterval = r.count > 0 ? Math.round(totalDraws / r.count) : 0;
                    // Logic from original: Gabarito alerts logic
                    const isLate = (r.classification === 'Ouro' || r.classification === 'Prata') && r.currentDelay > avgInterval;
                    
                    return (
                        <div key={i} className={`p-4 rounded-2xl group transition hover:shadow-md border flex flex-col justify-between ${
                            isLate ? 'bg-amber-50 border-amber-200' : `bg-slate-50 border-slate-100 ${theme.hoverBorder}`
                        }`}>
                            <div>
                                <div className="flex justify-between items-start mb-2">
                                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase ${
                                            r.classification === 'Ouro' ? 'bg-yellow-400 text-yellow-900' : 
                                            r.classification === 'Prata' ? 'bg-slate-300 text-slate-800' : 
                                            r.classification === 'Bronze' ? 'bg-orange-400 text-white' : 
                                            r.classification === 'Raro' ? 'bg-indigo-400 text-white' :
                                            'bg-slate-600 text-slate-200'
                                        }`}>
                                            {r.classification}
                                        </span>
                                        <span className="text-[9px] text-slate-400 font-bold uppercase">{r.count}x ocorrências</span>
                                </div>
                                
                                <div className="text-[10px] font-bold text-slate-700 font-mono mb-3 p-2 bg-white rounded-lg border border-slate-200 leading-relaxed shadow-sm">
                                    {formatPattern(r.pattern || r.name)}
                                </div>
                            </div>
                            
                            <div className={`flex justify-between items-end border-t pt-3 ${isLate ? 'border-amber-200' : 'border-slate-100'}`}>
                                <div className="flex flex-col">
                                    <div className={`text-xl font-black leading-none ${theme.text}`}>{r.freq}</div>
                                    <div className="flex gap-2 text-[8px] font-bold uppercase mt-1.5">
                                        <span className={isLate ? "text-amber-700" : "text-slate-500"}>Média: <span className={isLate ? "text-amber-900" : "text-slate-700"}>{avgInterval}</span></span>
                                        <span className={`${isLate ? "text-amber-600 flex items-center gap-1" : "text-slate-400"}`}>
                                            {isLate && <AlertCircle size={10} />}
                                            Atraso: <span className={isLate ? "text-amber-700 font-black italic" : "text-slate-600"}>{r.currentDelay}</span>
                                        </span>
                                    </div>
                                </div>
                                <div className="text-right flex flex-col items-end gap-1">
                                    {r.emptySpaces !== undefined && (
                                        <div className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${theme.bgLight} ${theme.tierText}`}>
                                            {r.emptySpaces} Vazios
                                        </div>
                                    )}
                                    <div className={`text-[8px] font-black uppercase tracking-tighter ${isLate ? "text-amber-600" : "text-slate-400"}`}>
                                        1x a cada {avgInterval} sorteios
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
