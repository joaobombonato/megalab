// core/finals.js — Motor de Finais MegaLab
window.MegaLab = window.MegaLab || {};

// Estatísticas de repetição entre concursos
MegaLab.repetitionStats = { counts: [0,0,0,0,0,0,0] };

// Estatísticas de finais iguais
MegaLab.finalStats = {};

// Estatística de finais 0
MegaLab.zeroFinalStats = { count: 0 };

// Estatística de sequenciais (ex: 55-56)
MegaLab.sequentialStats = { count: 0 };

// Repetição entre concursos
MegaLab.calculateRepetition = function(){
  MegaLab.repetitionStats.counts = [0,0,0,0,0,0,0];
  for(let i=1;i<MegaLab.allResults.length;i++){
    const prev = MegaLab.allResults[i-1].dezenas;
    const curr = MegaLab.allResults[i].dezenas;
    const rep = curr.filter(n=>prev.includes(n)).length;
    MegaLab.repetitionStats.counts[rep]++;
  }
};

// Finais iguais
MegaLab.calculateFinalStats = function(){
  MegaLab.finalStats = {};
  MegaLab.allResults.forEach(r=>{
    const finals = {};
    r.dezenas.forEach(n=>{
      const f = n % 10;
      finals[f] = (finals[f]||0)+1;
    });
    Object.values(finals).forEach(v=>{
      if(v>=2) MegaLab.finalStats[v] = (MegaLab.finalStats[v]||0)+1;
    });
  });
};

// Finais 0
MegaLab.calculateZeroFinal = function(){
  MegaLab.zeroFinalStats.count = 0;
  MegaLab.allResults.forEach(r=>{
    if(r.dezenas.some(n=>n%10===0)) MegaLab.zeroFinalStats.count++;
  });
};

// Sequenciais
MegaLab.calculateSequentialStats = function(){
  MegaLab.sequentialStats.count = 0;
  MegaLab.allResults.forEach(r=>{
    const sorted = [...r.dezenas].sort((a,b)=>a-b);
    for(let i=1;i<sorted.length;i++){
      if(sorted[i] === sorted[i-1] + 1){
        MegaLab.sequentialStats.count++;
        break;
      }
    }
  });
};
