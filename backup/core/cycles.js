// core/cycles.js — Motor de Ciclos MegaLab
window.MegaLab = window.MegaLab || {};

// Dados do ciclo atual
MegaLab.cycle = {
  currentLength: 0,
  missingNumbers: [],
  historical: []
};

// Calcula o ciclo atual
MegaLab.calculateCurrentCycle = function(){
  const seen = new Set();
  let count = 0;

  for(let i=MegaLab.allResults.length-1;i>=0;i--){
    MegaLab.allResults[i].dezenas.forEach(n=>seen.add(n));
    count++;
    if(seen.size === 60) break;
  }

  MegaLab.cycle.currentLength = count;
  MegaLab.cycle.missingNumbers = [];
  for(let i=1;i<=60;i++){
    if(!seen.has(i)) MegaLab.cycle.missingNumbers.push(i);
  }
};

// Histórico de ciclos
MegaLab.calculateHistoricalCycles = function(){
  MegaLab.cycle.historical = [];
  let seen = new Set();
  let len = 0;

  for(let i=MegaLab.allResults.length-1;i>=0;i--){
    MegaLab.allResults[i].dezenas.forEach(n=>seen.add(n));
    len++;
    if(seen.size === 60){
      MegaLab.cycle.historical.push(len);
      seen.clear();
      len = 0;
    }
  }
};
