# Gerador em Funil - Plano de Implementação

# ==================================================

# Este arquivo define a lógica do gerador de jogos e deve ser

# atualizado se percebermos mudanças no comportamento da loteria.

# ==================================================

## 📌 Visão Geral

O gerador **CONSTRÓI** jogos de forma inteligente usando um **FUNIL**:

```
60 números → Excluir zonas → Dentro/Fora → Seleção → Validação → Jogo
```

---

## 🎯 ETAPA 1: Eliminação de Zonas (60 → 30-50 números)

**Fontes de dados:**

1. **Análise Avançada de Zonas** (aba Distribuição)

   - NÃO depende do ciclo
   - Identifica zonas com menor frequência geral

2. **Análise de Falhas por Zonas** (Ciclo das Zonas)

   - Usar quando zona está ACIMA da média de atraso
   - Depende do ciclo atual

3. **Linhas/Colunas/Quadrantes Vazios** (aba Padrões)

   - Linhas Vazias: recomendado 1-3 vazias
   - Colunas Vazias: recomendado 4-6 vazias
   - Quadrantes Vazios: recomendado 0-1 vazios
   - (Considerar criar "Zonas Vazias" - testar se similar a linhas)

4. **Padrões de Zonas** (aba Distribuição)

5. **Gabaritos de Zonas/Linhas/Quadrantes** (aba Distribuição)

   - Usar rankings **Ouro+Prata+Bronze** como filtro obrigatório (~90% cobertura)
   - Colunas: Ignorar (saturação baixa)

6. **Finais Zero** (10, 20, 30, 40, 50, 60)
   - Recomendado 0-1 finais zero
   - Verificar atraso de TODOS os finais zero

**Lógica:** Identificar 1-3 zonas com menor probabilidade e excluir.

---

## 🎯 ETAPA 2: Separação Dentro/Fora

**Pool DENTRO:** Números que apareceram nos últimos 10 sorteios  
**Pool FORA:** Números que NÃO apareceram nos últimos 10

> Tamanho dos pools é dinâmico, depende do resultado da ETAPA 1.

---

## 🎯 ETAPA 3: Seleção de DENTRO (1-3 números)

**Quantidade:** Baseada no card Dentro/Fora (inverso do Fora)

> **TODO:** Criar análise "Dentro" separada e renomear atual para "Fora"

**Critérios de priorização:**

1. Frequência Recente (últimos 10)
2. Frequência Geral (histórico)
3. Faltantes do Ciclo Atual
4. Comportamentos Atômicos (padrões)
5. Alertas de Templates (Modelos de Composição)

---

## 🎯 ETAPA 4: Seleção de FORA (1-3 números)

**Quantidade:** Baseada no card Dentro/Fora (ou raro quando alertado)

**Critérios de priorização:**

1. Atrasos Individuais (Gap Study)
2. Frequência Geral
3. Faltantes do Ciclo Atual
4. Alertas de Templates (Modelos de Composição)

---

## 🎯 ETAPA 5: Validação Final

### Filtros Obrigatórios:

| Filtro                | Range   | Observações                                 |
| --------------------- | ------- | ------------------------------------------- |
| **Somatória**         | 135-227 | Raros quando alertados                      |
| **Ímpares**           | 2,3,4   | Raros quando alertados                      |
| **Primos**            | 1,2,3   | Raros quando alertados                      |
| **Fibonacci**         | 0,1,2   | (3 e 4 ignorados)                           |
| **Múlt. 3**           | 1,2,3   | Raros quando alertados                      |
| **Moldura**           | 2,3,4   | Raros quando alertados                      |
| **Repetidos**         | 0,1     | Raros quando alertados                      |
| **Finais Iguais**     | 0,1     | Frequência de 1 é alta (Raros alertados)    |
| **Consecutivos**      | 0,1     | Refinar com Sequências D2 (Raros alertados) |
| **Linhas Vazias**     | 1,2,3   | (0,4,5 ignorados)                           |
| **Colunas Vazias**    | 4,5,6   | Raros quando alertados                      |
| **Quadrantes Vazios** | 0,1     | Raros quando alertados                      |

### Filtros Opcionais:

- Finais Triplos (recomendados ou raros alertados)
- Agrupamentos (Alertas da aba Previsões)

### Uso Prático de Alertas Complementares:

Quando os alertas de **Repetidos** ou **Consecutivos** disparam, usar dados da aba Frequências:

| Alerta Ativo     | Consultar                                | Ação                                                                                              |
| ---------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Repetidos**    | Repetições do Anterior (aba Frequências) | Ver quais números do sorteio anterior têm maior histórico de repetição → Priorizar **OURO+PRATA** |
| **Consecutivos** | Sequências Curtas D2 (aba Frequências)   | Ver quais sequências específicas são mais frequentes → Usar **OURO+PRATA**                        |

> **Classificação por Terços:**
>
> - OURO: Top 1/3 (mais frequentes) → Sempre priorizar
> - PRATA: Meio 1/3 → Usar quando disponível
> - BRONZE: Bottom 1/3 → Fallback (ignorar na geração)

---

## 🔔 POLÍTICA DE ALERTAS RAROS

> **Análise realizada em 2959 sorteios históricos**
> Critérios otimizados para menor ratio Alertas/Acerto

### Critérios de Alerta:

| Padrão           | Valor | Critério        | Threshold   | Alertas/Acerto |
| ---------------- | ----- | --------------- | ----------- | -------------- |
| **Ímpares**      | 1     | Mediana+Vizinho | >8 + viz    | 9.9            |
| **Ímpares**      | 5     | Mediana+Vizinho | >7.5 + viz  | 12.0           |
| **Primos**       | 0     | Mediana+Vizinho | >6 + viz    | 8.3            |
| **Primos**       | 4     | Media 1x        | >21.2       | 18.8 ⚠️        |
| **Mult3**        | 0     | Mediana+Vizinho | >10 + viz   | 11.7           |
| **Mult3**        | 4     | Mediana+Vizinho | >12 + viz   | 16.7           |
| **Moldura**      | 1     | Mediana+Vizinho | >6 + viz    | 8.6            |
| **Moldura**      | 5     | Mediana+Vizinho | >13 + viz   | 15.5           |
| **FinaisZero**   | 2     | Media 1x        | >10.3       | 9.1            |
| **F.Triplos**    | 1     | Mediana+Vizinho | >6.5 + viz  | 10.1           |
| **Consecutivos** | 2     | Mediana+Vizinho | >10 + viz   | 14.5           |
| **ColVazias**    | 7     | Mediana+Vizinho | >15 + viz   | 18.5           |
| **QuadVazios**   | 2     | Media 1x        | >14.8       | 14.0           |
| **Repetidos**    | 2     | Media+Vizinho   | >12.2 + viz | 11.6           |

### Definição de "Vizinho":

O critério **Vizinho** verifica se o valor **+1 ou -1** apareceu nos **últimos 3 sorteios**.

**Exemplo para Ímpares 1**:

- Alerta só ativa se: `atraso > 8` **E** (Ímpares 0 ou Ímpares 2 apareceu nos últimos 3 sorteios)

### Padrões Questionáveis (ratio > 15):

| Padrão          | Ratio | Recomendação                               |
| --------------- | ----- | ------------------------------------------ |
| **Primos 4**    | 18.8  | Considerar remover ou usar threshold maior |
| **Mult3 4**     | 16.7  | Manter com cautela                         |
| **Moldura 5**   | 15.5  | OK (melhorou com Mediana+Viz)              |
| **ColVazias 7** | 18.5  | OK (melhorou de 21.3)                      |

### Melhorias na Aba Padrões:

1. **Mostrar Máximo de Atraso** nos cards de cada padrão (além da média)
2. **Mostrar Mediana** ao invés de Média nos cards dos raros que usam critério Mediana:
   - Ímpares 1 e 5
   - Primos 0
   - Mult3 0 e 4
   - Moldura 1 e 5
   - F.Triplos 1
   - Consecutivos 2
   - ColVazias 7
3. **Indicador de Vizinho**: Mostrar se valor vizinho apareceu recentemente

---

## 📊 POLÍTICA DE TIERS PARA RANKINGS

> **Implementado em Jan/2026** - Classificação por posição no ranking de frequência

### Definição dos Tiers (por cobertura acumulada):

| Tier          | Cobertura | Descrição                       |
| ------------- | --------- | ------------------------------- |
| **Ouro**      | ~40%      | Top padrões mais frequentes     |
| **Prata**     | ~70%      | Padrões de frequência média     |
| **Bronze**    | ~90%      | Padrões menos frequentes        |
| **Raro**      | ~98%      | Padrões raros                   |
| **Raríssimo** | 100%      | Padrões muito raros (ignorados) |

### Uso na Geração de Jogos:

| Ranking        | Filtro Obrigatório | Alertas (Força Extra)  | Observações                                     |
| -------------- | ------------------ | ---------------------- | ----------------------------------------------- |
| **Zonas**      | ✅ O+P+B (~90%)    | ✅ Ouro atrasado       | Filtro primário, alerta dá prioridade           |
| **Linhas**     | ✅ O+P+B (~90%)    | ❌ Sem alertas         | Filtro obrigatório, ratio de alertas muito alto |
| **Colunas**    | ❌ Ignorar         | ❌ Não usar            | Saturação baixa, não usar na geração            |
| **Quadrantes** | ✅ O+P+B (~90%)    | ✅ Ouro+Prata atrasado | Filtro primário, alerta dá prioridade           |

> **Nota:** Alertas NÃO bloqueiam a geração. Servem apenas para dar "força extra" na priorização
> de números quando um padrão atrasado está prestes a sair.

### Regras de Aceitação:

- **Ouro/Prata/Bronze**: ✅ Sempre aceitar (filtro obrigatório)
- **Raro**: ⚠️ Aceitar apenas se alerta de atraso ativo
- **Raríssimo**: ❌ Nunca aceitar (ignorar completamente)

### Fallback:

Se não conseguir validar ETAPA 5 → voltar para ETAPAS 3 e 4.

---

## 📋 Arquivos a Modificar

| Arquivo                                  | Ação    | Descrição                                |
| ---------------------------------------- | ------- | ---------------------------------------- |
| `src/core/funnelGenerator.ts`            | **NEW** | Motor de geração em funil                |
| `src/core/neural.ts`                     | MODIFY  | Integrar funil como estratégia principal |
| `src/components/tabs/PredictionsTab.tsx` | MODIFY  | Visualizar processo de funil             |
| `src/components/FunnelVisualizer.tsx`    | **NEW** | Componente visual do funil               |

---

## ✅ Verificação

1. Gerar 10 jogos e validar lógica de funil
2. Comparar cobertura histórica vs gerador atual
3. Validar visualmente na UI o processo de decisão
