# Plano de Refinamento: Viabilidade e Alertas

> Documento criado em 15/Jan/2026 - Referência para implementações futuras

---

## 📋 TAREFAS PRIORIZADAS

### FASE 1: Refinar Critérios de Alertas (PRIORIDADE ALTA)

> Problema atual: Muitos alertas estão disparando

- [ ] **1.1** Analisar scripts existentes de alertas e ratios
- [ ] **1.2** Ajustar thresholds para Templates, Duplas/Trios, Atomics
- [ ] **1.3** Implementar critério "vizinho" onde aplicável
- [ ] **1.4** Testar novos ratios

---

### FASE 2: Atualizar Seção Visual na Aba Padrões

> Atomics e Templates na seção "📊 Validação de Cobertura de Padrões"

- [ ] **2.1** Adicionar card de Templates com:

  - Padrões distintos observados (1415)
  - Top 10 templates mais frequentes
  - Indicador visual de tier (se aplicável)

- [ ] **2.2** Adicionar card de Atomics com:
  - Comportamentos observados (79)
  - Ratio de alertas (10.2)
  - Status de viabilidade

---

### FASE 3: Adicionar Análise na Aba Frequências (Estilo Distribuição)

> Duplas, Trios, Quadras, Quinas, Sequências D2/D3

- [ ] **3.1** Criar componente `ClusterViabilityAnalysis`

- [ ] **3.2** Adicionar seção para:

  - Duplas (1770 - 100% saturação)
  - Trios (28095 - 82% saturação)
  - Quadras (análise pendente)
  - Quinas (análise pendente)

- [x] **3.3** Adicionar seção para Sequências:

  - D2 (consecutivos curtos) ✅ Tiers O+P+B implementados
  - D3 (consecutivos médios)

- [x] **3.4** Repetições do Anterior ✅ Tiers O+P+B implementados

---

### FASE 4: Refinar Distribuição de Classes (OPCIONAL)

> Avaliar se ~40%/~70%/~90% está ideal para cada ranking

- [ ] **4.1** Comparar cobertura atual vs sugerida
- [ ] **4.2** Ajustar cortes se necessário

---

## 📊 ORDEM DE EXECUÇÃO

1. ✅ Criar scripts de análise (CONCLUÍDO)
2. 🔄 **FASE 1**: Refinar alertas (evitar ruído)
3. 🔄 **FASE 2**: Atualizar visual Padrões Tab
4. 🔄 **FASE 3**: Adicionar viabilidade em Frequências Tab
5. 📋 **FASE 4**: Refinar classes (para o futuro)

---

## 🔍 RESULTADOS DA ANÁLISE (REFERÊNCIA)

| Tipo                       | Padrões | Saturação         | Decisão        |
| -------------------------- | ------- | ----------------- | -------------- |
| **Templates**              | 1415    | 4.2% concentração | ⚠️ Alertas     |
| **Duplas**                 | 1770    | 100%              | ⚠️ Alertas     |
| **Trios**                  | 28095   | 82%               | ⚠️ Alertas     |
| **Atomics**                | 79      | Ratio 10.2        | ⚠️ Alertas     |
| **Repetições do Anterior** | 60      | Poucos valores    | ✅ Tiers O+P+B |
| **Sequências D2**          | ~50     | Poucos valores    | ✅ Tiers O+P+B |

---

## ✅ O QUE JÁ FOI FEITO

1. **Scripts de análise criados e executados:**

   - `analyzeTemplateRanking.js`
   - `analyzeClusterSaturation.js`
   - `analyzeAtomicBehaviors.js`
   - `analyzeRepetitionsSequences.js`

2. **Tiers implementados no FrequencyTab:**

   - Repetições do Anterior → Classificação por terços (O+P+B)
   - Sequências D2 → Classificação por terços (O+P+B)

3. **FUNNEL_PLAN.md atualizado:**
   - Seção "Uso Prático de Alertas Complementares"
   - Recomendação de usar OURO+PRATA (~66%)

---

## 🔗 Referências

- **FUNNEL_PLAN.md**: Política de uso de alertas e filtros
- **FrequencyTab.tsx**: Implementação de tiers O+P+B
- **Scripts**: `src/scripts/analyze*.js`
