// core/data.js — Cérebro de dados do MegaLab

window.MegaLab = window.MegaLab || {};

MegaLab.allResults = [];
MegaLab.frequencyMap = {};
MegaLab.delays = {};

MegaLab.loadData = async function(){
  const res = await fetch('https://loteriascaixa-api.herokuapp.com/api/megasena');
  const json = await res.json();
  MegaLab.allResults = json.reverse().map(c => ({
    concurso: c.concurso,
    dezenas: c.dezenas.map(n=>parseInt(n))
  }));
};

MegaLab.buildFrequency = function(){
  MegaLab.frequencyMap = {};
  for(let i=1;i<=60;i++) MegaLab.frequencyMap[i]=0;
  MegaLab.allResults.forEach(r => r.dezenas.forEach(n => MegaLab.frequencyMap[n]++));
};

MegaLab.calculateDelays = function(){
  MegaLab.delays = {};
  for(let i=1;i<=60;i++){
    let d = 0;
    for(let j=MegaLab.allResults.length-1;j>=0;j--){
      if(MegaLab.allResults[j].dezenas.includes(i)) break;
      d++;
    }
    MegaLab.delays[i] = d;
  }
};
