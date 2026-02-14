import React from 'react';
import { Layers } from 'lucide-react';
import { ClusterViabilityAnalysis } from '../../../components/analysis/ClusterViabilityAnalysis';
import { StatTable } from './StatTable';

interface ClusterStatsProps {
    analysis: any;
    splitByAvg: (list: any[], ascending?: boolean) => any[];
}

export const ClusterStats: React.FC<ClusterStatsProps> = ({ analysis, splitByAvg }) => {
    return (
        <>
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 italic uppercase px-2 tracking-tight mt-12 mb-6">
                <Layers size={22} className="text-emerald-500" /> Agrupamentos Estatísticos
            </h3>

            <ClusterViabilityAnalysis pairs={analysis.pairs} trios={analysis.trios} />

            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mt-6">
                <StatTable title="Duplas Mais Frequentes" data={splitByAvg(analysis.pairs)} description="Tendências recorrentes" />
                <StatTable title="Duplas Menos Frequentes" data={splitByAvg(analysis.pairs, true)} description="Combinações raras" />
                <StatTable title="Repetições do Anterior" data={analysis.specificRepeats.sort((a: any, b: any) => b.count - a.count)} description="Índice de retorno imediato" showTiers={true} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <StatTable title="Trincas Mais Frequentes" data={splitByAvg(analysis.trios)} description="Agrupamentos de 3" />
                <StatTable title="Trincas Menos Frequentes" data={splitByAvg(analysis.trios, true)} description="Trincas infrequentes" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <StatTable title="Quadras Frequentes (2x+)" data={analysis.filteredQuadras.sort((a: any, b: any) => b.count - a.count)} description="Padrões de 4 números" />
                <StatTable title="Quinas Frequentes (2x+)" data={analysis.filteredQuinas.sort((a: any, b: any) => b.count - a.count)} description="Padrões de 5 números" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <StatTable title="Sequências Curtas (D2)" data={analysis.filteredSeq2.sort((a: any, b: any) => b.count - a.count)} description="Viabilidade ≥ 15x" showTiers={true} />
                <StatTable title="Sequências Médias (D3)" data={analysis.seq3.sort((a: any, b: any) => b.count - a.count)} description="Três números seguidos" />
            </div>
        </>
    );
};
