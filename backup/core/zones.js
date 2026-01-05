// core/zones.js — Motor de Zonas MegaLab
window.MegaLab = window.MegaLab || {};

// Zonas oficiais
MegaLab.ZONES = [
  { id:"Z1", min:1,  max:9 },
  { id:"Z2", min:10, max:19 },
  { id:"Z3", min:20, max:29 },
  { id:"Z4", min:30, max:39 },
  { id:"Z5", min:40, max:49 },
  { id:"Z6", min:50, max:59 },
  { id:"Z7", min:60, max:60 }
];

// Identifica a zona de um número
MegaLab.getZone = function(n){
  return MegaLab.ZONES.find(z=>n>=z.min && n<=z.max).id;
};

// Assinatura de zonas de um jogo (ex: Z1-Z3-Z5)
MegaLab.zoneSignature = function(dezenas){
  const sig = new Set(dezenas.map(MegaLab.getZone));
  return [...sig].sort().join("-");
};

// Falhas de zona no ciclo atual
MegaLab.zoneDelay = {};
MegaLab.zonePatternStats = {};

MegaLab.calculateZoneStats = function(){
  MegaLab.zoneDelay = {};
  MegaLab.zonePatternStats = {};

  MegaLab.ZONES.forEach(z=>MegaLab.zoneDelay[z.id]=0);

  // Falhas atuais
  for(let i=MegaLab.allResults.length-1;i>=0;i--){
    const used = new Set(MegaLab.allResults[i].dezenas.map(MegaLab.getZone));
    MegaLab.ZONES.forEach(z=>{
      if(!used.has(z.id)) MegaLab.zoneDelay[z.id]++;
    });
    if(used.size === MegaLab.ZONES.length) break;
  }

  // Padrões históricos de zonas
  MegaLab.allResults.forEach((r,i)=>{
    if(i<10) return;
    const sig = MegaLab.zoneSignature(r.dezenas);
    if(!MegaLab.zonePatternStats[sig]) {
      MegaLab.zonePatternStats[sig] = { count:0, gaps:[] };
    }
    MegaLab.zonePatternStats[sig].count++;
  });
};

// Zonas quentes (mais pressionadas)
MegaLab.getHotZones = function(limit=2){
  return Object.entries(MegaLab.zoneDelay)
    .sort((a,b)=>b[1]-a[1])
    .slice(0,limit)
    .map(z=>z[0]);
};
