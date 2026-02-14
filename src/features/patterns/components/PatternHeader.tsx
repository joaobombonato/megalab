import React from 'react';

interface PatternHeaderProps {
    totalDraws: number;
}

export const PatternHeader: React.FC<PatternHeaderProps> = ({ totalDraws }) => {
    return (
        <div className="bg-gradient-to-r from-purple-900 to-slate-900 p-6 rounded-2xl text-white shadow-xl border border-purple-500/20">
            <h2 className="text-2xl font-bold flex items-center gap-3">
                📊 Análise de Padrões Estruturais
            </h2>
            <p className="text-slate-400 text-sm mt-1">
                Distribuição detalhada, recorrência e alertas de atraso para {totalDraws} concursos.
            </p>
        </div>
    );
};
