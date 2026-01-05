// core/radar.js — Radar Neural MegaLab
window.MegaLab = window.MegaLab || {};

MegaLab.projectedStats = {
  probRepeat: 0,
  probZeroFinal: 0,
  hotZones: [],
  alerts: []
};

MegaLab.calculateRadar = function(){
  const total = MegaLab.allResults.length;

  // Repetição
  let repCount = 0;
  for(let i=1;i<total;i++){
    const prev = MegaLab.allResults[i-1].dezenas;
    const curr = MegaLab.allResults[i].dezenas;
    if(curr.some(n=>prev.includes(n))) repCount++;
  }
  MegaLab.projectedStats.probRepeat = (repCount / (total-1)) * 100;

  // Final 0
  let zeroCount = 0;
  MegaLab.allResults.forEach(r=>{
    if(r.dezenas.some(n=>n%10===0)) zeroCount++;
  });
  MegaLab.projectedStats.probZeroFinal = (zeroCount / total) * 100;

  // Zonas quentes
  MegaLab.projectedStats.hotZones = MegaLab.getHotZones(2);

  // Alertas
  MegaLab.projectedStats.alerts = [];
  if(MegaLab.projectedStats.probRepeat > 70) MegaLab.projectedStats.alerts.push("Alta chance de repetição");
  if(MegaLab.projectedStats.hotZones.length) MegaLab.projectedStats.alerts.push("Zonas em falha: " + MegaLab.projectedStats.hotZones.join(", "));
};
