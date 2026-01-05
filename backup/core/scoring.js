// core/scoring.js — Score Neural MegaLab
window.MegaLab = window.MegaLab || {};

// Perfil estrutural médio do sorteio
MegaLab.structuralProfile = {
  avgSum: 0,
  avgEven: 0,
  avgRowCount: 0
};

// Calcula perfil estrutural histórico
MegaLab.calculateStructuralProfile = function(){
  let sum=0, evens=0, rows=0;

  MegaLab.allResults.forEach(r=>{
    sum += r.dezenas.reduce((a,b)=>a+b,0);
    evens += r.dezenas.filter(n=>n%2===0).length;
    rows += new Set(r.dezenas.map(n=>Math.floor((n-1)/10))).size;
  });

  MegaLab.structuralProfile.avgSum = sum / MegaLab.allResults.length;
  MegaLab.structuralProfile.avgEven = evens / MegaLab.allResults.length;
  MegaLab.structuralProfile.avgRowCount = rows / MegaLab.allResults.length;
};

// Função de score neural de um jogo
MegaLab.scoreGame = function(game){
  let score = 0;

  game.forEach(n=>{
    score += (MegaLab.frequencyMap[n] || 0) * 0.04;
    score += (MegaLab.zoneDelay[MegaLab.getZone(n)] || 0) * 0.8;
  });

  // reciclagem
  const last10 = new Set(MegaLab.allResults.slice(-10).flatMap(r=>r.dezenas));
  score += game.filter(n=>last10.has(n)).length * 4;

  // repetição
  const last = MegaLab.allResults[MegaLab.allResults.length-1].dezenas;
  score += game.filter(n=>last.includes(n)).length * 3;

  // finais 0
  if(game.some(n=>n%10===0)) score += 2;

  // finais iguais
  let finals = {};
  game.forEach(n=>{
    const f = n%10;
    finals[f] = (finals[f]||0)+1;
  });
  Object.values(finals).forEach(v=>{
    if(v>=2) score += v*2;
  });

  // perfil estrutural
  const sum = game.reduce((a,b)=>a+b,0);
  const even = game.filter(n=>n%2===0).length;
  const rowCount = new Set(game.map(n=>Math.floor((n-1)/10))).size;

  score -= Math.abs(sum - MegaLab.structuralProfile.avgSum) * 0.3;
  score -= Math.abs(even - MegaLab.structuralProfile.avgEven) * 4;
  score -= Math.abs(rowCount - MegaLab.structuralProfile.avgRowCount) * 3;

  return score;
};
