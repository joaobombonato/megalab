// core/generator.js — Gerador Neural MegaLab
window.MegaLab = window.MegaLab || {};

// Gera o melhor jogo possível
MegaLab.generateBestGame = function(iter=8000){
  const pool = Object.keys(MegaLab.frequencyMap).map(Number);
  let bestGame = null;
  let bestScore = -99999;

  for(let i=0;i<iter;i++){
    let game = [];
    while(game.length<6){
      const n = pool[Math.floor(Math.random()*pool.length)];
      if(!game.includes(n)) game.push(n);
    }
    game.sort((a,b)=>a-b);

    const s = MegaLab.scoreGame(game);
    if(s > bestScore){
      bestScore = s;
      bestGame = game;
    }
  }

  return bestGame;
};

// Gera os 4 Super Jogos
MegaLab.generateSuperGames = function(){
  return [
    MegaLab.generateBestGame(9000),
    MegaLab.generateBestGame(9000),
    MegaLab.generateBestGame(9000),
    MegaLab.generateBestGame(9000)
  ];
};
