# Análise Geral do Projeto Megalab

Este relatório foi gerado para identificar gargalos de manutenção e sugerir melhorias na estrutura do projeto, facilitando o trabalho futuro com LLMs.

## 1. Arquivos com Maior Número de Linhas

Arquivos muito grandes (>300 linhas) tendem a misturar muitas responsabilidades, tornando difícil para a IA entender o contexto e realizar alterações seguras.

Aqui estão os 20 arquivos mais extensos do seu projeto:

| Arquivo                    | Linhas   | Localização           |
| :------------------------- | :------- | :-------------------- |
| **DistributionTab.tsx**    | **1515** | `src/components/tabs` |
| **PredictionsTab.tsx**     | **755**  | `src/components/tabs` |
| **HistoryTab.tsx**         | **750**  | `src/components/tabs` |
| **PatternsTab.tsx**        | **728**  | `src/components/tabs` |
| **alerts.ts**              | **575**  | `src/core`            |
| **OverviewTab.tsx**        | **564**  | `src/components/tabs` |
| **neural.ts**              | **528**  | `src/core`            |
| **FrequencyTab.tsx**       | **419**  | `src/components/tabs` |
| **FilterSimulator.tsx**    | **359**  | `src/components`      |
| **stats.ts**               | **331**  | `src/core`            |
| **LabAnalysis.tsx**        | **323**  | `src/components`      |
| **rankingViability.ts**    | **301**  | `src/core`            |
| **GlobalFunnelStats.tsx**  | **293**  | `src/components`      |
| **doubleConfirmation.js**  | **292**  | `src/scripts`         |
| **analyzeRelaxation.ts**   | **280**  | `src/scripts`         |
| **analyzeFilterRanges.ts** | **272**  | `src/scripts`         |
| **optimizeFilters.ts**     | **266**  | `src/scripts`         |
| **rareAlertAnalysis.js**   | **248**  | `src/scripts`         |
| **criteriosAvancados.js**  | **244**  | `src/scripts`         |
| **analyzeRareImpact.ts**   | **222**  | `src/scripts`         |

### ⚠️ Ponto de Atenção Crítico:

O arquivo `DistributionTab.tsx` com **1515 linhas** é um candidato urgente para refatoração. Ele provavelmente contém lógica de estado, efeitos (side-effects), e renderização de múltiplos sub-componentes, tudo misturado.

---

## 2. Análise da Estrutura de Pastas e Sugestões

A estrutura atual é funcional, mas apresenta sinais de que o projeto cresceu organicamente sem reorganização.

### Estrutura Atual (Simplificada):

- `src/components`: Mistura componentes genéricos com abas inteiras da aplicação.
- `src/hooks`: Contém apenas 1 arquivo (`useMegaSena.ts`). **Isso é um sinal de alerta.**
- `src/services`: Contém apenas 1 arquivo (`api.ts`).
- `src/scripts`: Contém mais de 50 arquivos "soltos", misturando JavaScript e TypeScript.

### Sugestões de Melhoria

#### A. Extração de Hooks (Custom Hooks)

A pasta `src/hooks` está subutilizada. Grande parte da lógica que hoje "incha" os componentes como `DistributionTab.tsx` (cálculos, chamadas de API, manipulação de estado complexo) deveria ser movida para hooks personalizados.

- **Sugestão:** Criar hooks como `useDistributionStats.ts`, `usePredictionModel.ts`, etc. Isso reduziria drasticamente o tamanho dos componentes visuais.

#### B. Componentização

Componentes grandes geralmente renderizam várias "seções" internamente.

- **Sugestão:** Quebrar `DistributionTab.tsx` em arquivos menores, ex:
  - `src/components/distribution/DistributionChart.tsx`
  - `src/components/distribution/DistributionTable.tsx`
  - `src/components/distribution/DistributionFilters.tsx`

#### C. Organização dos Scripts

A pasta `scripts` está muito poluída.

- **Sugestão:** Agrupar por funcionalidade:
  - `src/scripts/analysis/` (para scripts de análise de dados)
  - `src/scripts/optimization/` (para scripts de otimização)
  - `src/scripts/legacy/` (para scripts JS antigos que talvez precisem ser migrados para TS)

#### D. Feature-Based Structure (Opcional mas Recomendado)

Em vez de organizar por tipo (todos os componentes juntos, todos os hooks juntos), organizar por funcionalidade (Feature).
Exemplo:

```
src/
  features/
    analise-distribuicao/
      components/
      hooks/
      utils/
      DistributionTab.tsx
    historico/
      components/
      hooks/
      HistoryTab.tsx
```

Isso ajuda a IA (e humanos) a encontrar tudo relacionado a uma funcionalidade em um só lugar.

## Conclusão

Para facilitar sua manutenção via LLM:

1. Comece refatorando o `DistributionTab.tsx`, extraindo partes para componentes menores.
2. Mova a lógica complexa desses componentes grandes para novos Hooks em `src/hooks`.
3. Organize a pasta `scripts` para não perder o controle sobre as dezenas de utilitários criados.
