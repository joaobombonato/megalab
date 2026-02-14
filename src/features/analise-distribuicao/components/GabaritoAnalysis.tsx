import React from 'react';
import { GabaritoSection } from './GabaritoSection';
import { AlignJustify, Columns, LayoutGrid } from 'lucide-react';
import { Draw } from '../../../types';

interface GabaritoAnalysisProps {
    draws: Draw[];
    rowGabaritoFilter: string;
    setRowGabaritoFilter: (v: string) => void;
    enhancedRowRankings: any[];
    rowFilterStats: any;
    formatRowGabarito: (s: string) => string;
    getFilteredRanking: (list: any[], filter: string) => any[];

    colGabaritoFilter: string;
    setColGabaritoFilter: (v: string) => void;
    enhancedColRankings: any[];
    colFilterStats: any;
    formatColGabarito: (s: string) => string;

    quadGabaritoFilter: string;
    setQuadGabaritoFilter: (v: string) => void;
    enhancedQuadRankings: any[];
    quadFilterStats: any;
    formatQuadGabarito: (s: string) => string;
}

export const GabaritoAnalysis: React.FC<GabaritoAnalysisProps> = ({
    draws,
    rowGabaritoFilter, setRowGabaritoFilter, enhancedRowRankings, rowFilterStats, formatRowGabarito, getFilteredRanking,
    colGabaritoFilter, setColGabaritoFilter, enhancedColRankings, colFilterStats, formatColGabarito,
    quadGabaritoFilter, setQuadGabaritoFilter, enhancedQuadRankings, quadFilterStats, formatQuadGabarito
}) => {
    return (
        <div className="grid grid-cols-1 gap-8 mb-8"> {/* Changed to col-1 to stack them properly as they are large */}
            {/* 4a. Gabarito Linhas */}
            <GabaritoSection
                title="Gabarito de Linhas"
                icon={AlignJustify}
                color="indigo"
                filter={rowGabaritoFilter}
                setFilter={setRowGabaritoFilter}
                stats={rowFilterStats}
                data={getFilteredRanking(enhancedRowRankings, rowGabaritoFilter)}
                totalDraws={draws.length}
                formatPattern={formatRowGabarito}
                legendDefinition={
                    <p>
                        <strong>L1</strong> a <strong>L6</strong> = Linhas 01-10 até 51-60. O número após o hífen indica dezenas na linha.
                    </p>
                }
            />

            {/* 4b. Gabarito Colunas */}
            <GabaritoSection
                title="Gabarito de Colunas"
                icon={Columns}
                color="blue" // Assuming 'purple' in design? Original was purple for cols but reused blue in helper? Let's use purple to match.
                filter={colGabaritoFilter}
                setFilter={setColGabaritoFilter}
                stats={colFilterStats}
                data={getFilteredRanking(enhancedColRankings, colGabaritoFilter)}
                totalDraws={draws.length}
                formatPattern={formatColGabarito}
                legendDefinition={
                    <p>
                         <strong>C1</strong> a <strong>C10</strong> = Colunas (Finais 1 a 0). O número após o hífen indica dezenas na coluna.
                    </p>
                }
            />

            {/* 4c. Gabarito Quadrantes */}
            <GabaritoSection
                title="Gabarito de Quadrantes"
                icon={LayoutGrid}
                color="amber"
                filter={quadGabaritoFilter}
                setFilter={setQuadGabaritoFilter}
                stats={quadFilterStats}
                data={getFilteredRanking(enhancedQuadRankings, quadGabaritoFilter)}
                totalDraws={draws.length}
                formatPattern={formatQuadGabarito}
                legendDefinition={
                    <p>
                        <strong>Q1</strong> a <strong>Q4</strong> = Quadrantes SupEsq, SupDir, InfEsq, InfDir. O número indica dezenas no bloco.
                    </p>
                }
            />
        </div>
    );
};
