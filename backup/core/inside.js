// core/inside.js — Motor de Reciclagem MegaLab
window.MegaLab = window.MegaLab || {};

// Estatísticas Inside / Outside
MegaLab.insideOutsideStats = {
  avgInside: 0,
  avgOutside: 0,
  history: []
};

// Gap histórico dos números (quantos concursos atrás apareceram)
MegaLab.gapStats = {};

// Cálculo de reciclagem (últimos 10)
MegaLab.calculateInsideOutside = function(){
  let insideTotal = 0;
  let outsideTotal = 0;
  let samples = 0;
  MegaLab.insideOutsideStats.history = [];

  for(let i=10;i<MegaLab.allResults.length;i++){
    const last10 = new Set(
      MegaLab.allResults.slice(i-10,i).flatMap(r=>r.dezenas)
    );

    const current = MegaLab.allResults[i].dezenas;
    let inside = 0;
    let outside = 0;

    current.forEach(n=>{
      if(last10.has(n)) inside++;
      else outside++;
    });

    insideTotal += inside;
    outsideTotal += outside;
    samples++;

    MegaLab.insideOutsideStats.history.push({inside, outside});
  }

  MegaLab.insideOutsideStats.avgInside = insideTotal / samples;
  MegaLab.insideOutsideStats.avgOutside = outsideTotal / samples;
};

// Distância histórica (gap real de cada número)
MegaLab.calculateGapStats = function(){
  MegaLab.gapStats = {};
  for(let i=0;i<MegaLab.allResults.length;i++){
    MegaLab.allResults[i].dezenas.forEach(n=>{
      if(!MegaLab.gapStats[n]) MegaLab.gapStats[n]=[];
      MegaLab.gapStats[n].push(MegaLab.allResults.length - i);
    });
  }
};
