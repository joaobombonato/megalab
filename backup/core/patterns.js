// core/patterns.js — Memória de Padrões MegaLab
window.MegaLab = window.MegaLab || {};

MegaLab.patternMemory = {
  zonePatterns: {},
  finalPatterns: {},
  insidePatterns: {},
  sequentialPatterns: {}
};

// Memoriza padrões de zonas
MegaLab.buildZonePatternMemory = function(){
  MegaLab.patternMemory.zonePatterns = {};
  MegaLab.allResults.forEach((r,i)=>{
    if(i<10) return;
    const sig = MegaLab.zoneSignature(r.dezenas);
    if(!MegaLab.patternMemory.zonePatterns[sig]) {
      MegaLab.patternMemory.zonePatterns[sig] = { count:0, gaps:[] };
    }
    MegaLab.patternMemory.zonePatterns[sig].count++;
  });
};

// Memoriza padrões de finais
MegaLab.buildFinalPatternMemory = function(){
  MegaLab.patternMemory.finalPatterns = {};
  MegaLab.allResults.forEach(r=>{
    const finals = {};
    r.dezenas.forEach(n=>{
      const f = n%10;
      finals[f] = (finals[f]||0)+1;
    });
    Object.values(finals).forEach(v=>{
      if(v>=2){
        MegaLab.patternMemory.finalPatterns[v] = (MegaLab.patternMemory.finalPatterns[v]||0)+1;
      }
    });
  });
};

// Memoriza padrões inside
MegaLab.buildInsidePatternMemory = function(){
  MegaLab.patternMemory.insidePatterns = {};
  MegaLab.insideOutsideStats.history.forEach(h=>{
    MegaLab.patternMemory.insidePatterns[h.inside] = (MegaLab.patternMemory.insidePatterns[h.inside]||0)+1;
  });
};

// Sequenciais
MegaLab.buildSequentialPatternMemory = function(){
  MegaLab.patternMemory.sequentialPatterns = { count: MegaLab.sequentialStats.count };
};
