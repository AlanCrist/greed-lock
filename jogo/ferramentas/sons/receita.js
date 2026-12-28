/** De onde vem cada som e o que se faz com ele. As variações terminam em número: o jogo sorteia uma e não repete a última. */
export const PACOTES = {
  objetos: { titulo: '100 CC0 SFX', autor: 'rubberduck', pagina: '100-cc0-sfx' },
  objetos2: { titulo: '100 CC0 SFX #2', autor: 'rubberduck', pagina: '100-cc0-sfx-2' },
  metal: { titulo: '100 CC0 metal and wood SFX', autor: 'rubberduck', pagina: '100-cc0-metal-and-wood-sfx' },
  criaturas: { titulo: '80 CC0 creature SFX', autor: 'rubberduck', pagina: '80-cc0-creature-sfx' },
  aventura: { titulo: '80 CC0 RPG SFX', autor: 'rubberduck', pagina: '80-cc0-rpg-sfx' },
  kenney: { titulo: '50 RPG sound effects', autor: 'Kenney (www.kenney.nl)', pagina: '50-rpg-sound-effects' },
  tela: { titulo: 'Interface Sounds', autor: 'Kenney (www.kenney.nl)', pagina: 'interface-sounds' },
  voz: { titulo: '15 vocal male strain/hurt/pain/jump sounds', autor: 'qubodup', pagina: '15-vocal-male-strainhurtpainjump-sounds' },
  portas: { titulo: 'Door Open, Door Close', autor: 'Iwan Gabovitch (qubodup)', pagina: 'door-open-door-close' },
  trancas: { titulo: 'Door Lock Sounds', autor: 'Cough-E', pagina: 'door-lock-sounds' },
  gemidos: { titulo: 'Grunts: male death and pain', autor: 'thebardofblasphemy', pagina: 'grunts-male-death-and-pain' },
  recarga: { titulo: 'Gun reload sound effects', autor: 'BMacZero', pagina: 'gun-reload-sound-effects' },
  broca: { titulo: 'Quick drill fix', autor: 'qubodup', pagina: 'quick-drill-fix' },
  artista: { titulo: 'RPG Sound Pack', autor: 'artisticdude', pagina: 'rpg-sound-pack' },
  folego: { titulo: 'Breathing', autor: 'Neostead', pagina: 'breathing' },
  tiros: { titulo: 'The Free Firearm Sound Library', autor: 'Ben Jaszczak e outros', pagina: 'the-free-firearm-sound-library' },
};

const varios = (nome, arquivos, o = {}) => Object.fromEntries(arquivos.map((de, i) => [`${nome}${i + 1}`, { de, ...o }]));
/** `grave`: tira o que está acima disto, em Hz; `vel`: velocidade, que também muda o tom; `laco`: segundos de emenda do que se repete; `dura`: encurta, com um fim suave. */
export const SONS = {
  // passos do jogador e de quem usa sapatos
  ...varios('tapete', ['objetos2/footstep_wood_01', 'objetos2/footstep_wood_04', 'kenney/footstep09', 'kenney/footstep04'], { grave: 750 }),
  ...varios('madeira', ['kenney/footstep00', 'kenney/footstep01', 'kenney/footstep03', 'kenney/footstep08'], { grave: 3500 }),
  ...varios('ladrilho', ['kenney/footstep05', 'kenney/footstep06', 'kenney/footstep07', 'kenney/footstep02']),
  ...varios('descalco', ['objetos2/footstep_wet_01', 'objetos2/footstep_wet_02', 'objetos2/footstep_wet_03'], { grave: 2600 }),
  // o corpo do jogador
  ofegante: { de: 'folego/breathing-ofegante', laco: 0.35 },
  respira: { de: 'folego/breathing-calmo', laco: 0.4 },
  ...varios('dor', ['voz/slightscream-01', 'voz/slightscream-03', 'voz/slightscream-08', 'voz/slightscream-14']),
  ...varios('esforco', ['voz/slightscream-11', 'voz/slightscream-02'], { vel: 0.92 }),
  morte: { de: 'gemidos/death_pain_grunts-12' },
  ...varios('pano', ['kenney/cloth1', 'kenney/cloth2', 'kenney/cloth3', 'artista/cloth']),
  mochilaAbre: { de: 'kenney/clothBelt' }, mochilaFecha: { de: 'kenney/clothBelt2' }, veste: { de: 'artista/armor-light' },
  curativo: { de: 'objetos/paper_02' }, comprimidos: { de: 'artista/beads' }, engole: { de: 'artista/bubble', grave: 1500 },
  // portas e trancas
  ...varios('portaAbre', ['portas/door-01', 'portas/door-04', 'portas/door-07']), ...varios('portaFecha', ['portas/door-02', 'portas/door-05', 'kenney/doorClose_4']),
  ...varios('portaRange', ['kenney/creak1', 'kenney/creak2']),
  trancada: { de: 'trancas/LockedDoorHandleJiggle' }, destranca: { de: 'trancas/UnlockDoor' }, molho: { de: 'metal/keys_03' }, ...varios('chaves', ['metal/keys_01', 'metal/keys_02']),
  portaDeFerro: { de: 'metal/metal_slam_01', vel: 0.75 }, ferrolho: { de: 'metal/lock_open_01' },
  // um jeito de abrir por família de móvel
  geladeiraAbre: { de: 'objetos/microwave_door_open' }, geladeiraFecha: { de: 'objetos/microwave_door_close' },
  armarioAbre: { de: 'metal/door_open_01' }, armarioFecha: { de: 'metal/wood_close_01' },
  gavetaAbre: { de: 'metal/wood_misc_09' }, gavetaFecha: { de: 'metal/wood_close_02' },
  ferroAbre: { de: 'metal/metal_open_01' }, ferroFecha: { de: 'metal/metal_close_01' },
  malaAbre: { de: 'kenney/metalLatch' }, malaFecha: { de: 'kenney/dropLeather' }, bauAbre: { de: 'objetos/wooded_box_open' },
  // o que se mexe enquanto se vasculha
  ...varios('papel', ['kenney/bookFlip1', 'kenney/bookFlip2', 'kenney/bookFlip3']), ...varios('louca', ['objetos/dishes_01', 'objetos/dishes_02', 'objetos/dishes_04']),
  ...varios('miudeza', ['objetos2/items_01', 'objetos2/items_02', 'aventura/item_misc_05']), ...varios('ferragem', ['metal/tools_02', 'metal/tools_05', 'metal/tools_08']), garrafa: { de: 'artista/bottle' },
  broca: { de: 'broca/roboticsqueeze', grave: 6000 }, livro: { de: 'kenney/bookOpen' }, cristal: { de: 'objetos2/glass_03' },
  // armas de perto: o golpe no ar e o acerto
  vento: { de: 'artista/swing', vel: 0.6 }, ventoRapido: { de: 'artista/swing3', vel: 0.85 }, ventoPesado: { de: 'artista/swing2', vel: 0.3 }, ventoLongo: { de: 'artista/swing', vel: 0.42 },
  ...varios('soco', ['objetos/hit_01', 'objetos2/hit_02', 'objetos2/hit_03']), ...varios('corte', ['kenney/knifeSlice', 'kenney/knifeSlice2']), marretada: { de: 'objetos/slam_03' }, estocada: { de: 'kenney/chop' }, paulada: { de: 'metal/wood_hit_07' }, naParede: { de: 'metal/wood_hit_04' },
  // armas de fogo
  tiro: { de: 'tiros/ak47-ultimo' }, prego: { de: 'metal/hammer_04' }, corda: { de: 'objetos/spring_03', dura: 0.3 }, virote: { de: 'metal/wood_hit_01' }, seco: { de: 'objetos/switch_02' },
  bala: { de: 'recarga/singlebullet1' }, tambor: { de: 'recarga/clipload1' }, pente: { de: 'recarga/clipload2' }, cartucho: { de: 'aventura/lock_02' }, estica: { de: 'metal/wood_squeak_02' },
  // inimigos: o que os move, como avisam, sofrem e caem
  roda: { de: 'metal/wood_squeak_01' }, instrumento: { de: 'metal/metal_hit_02' }, couro: { de: 'kenney/beltHandle2' }, ...varios('corpo', ['metal/wood_slam_03', 'objetos/slam_02'], { grave: 1800 }),
  malaBate: { de: 'metal/wood_misc_07' }, malasCaem: { de: 'metal/wood_falling_01' }, ferrosCaem: { de: 'metal/metal_falling_01' }, bandejaCai: { de: 'metal/metal_falling_02' },
  ...varios('mensageiroSofre', ['criaturas/grunt_04', 'criaturas/hurt_05']), ...varios('camareiraSofre', ['artista/giant2', 'artista/giant5']), ...varios('hospedeSofre', ['artista/shade4', 'artista/shade2']),
  ...varios('maqueiroSofre', ['artista/ogre1', 'artista/ogre5']), ...varios('cirurgiaoSofre', ['artista/giant1', 'artista/giant4'], { vel: 0.85 }), ...varios('internoSofre', ['artista/shade1', 'artista/shade5'], { grave: 1100 }),
  mensageiroPercebe: { de: 'criaturas/weird_03' }, camareiraPercebe: { de: 'criaturas/monster_07' }, hospedePercebe: { de: 'artista/shade13' }, maqueiroPercebe: { de: 'artista/ogre3' }, cirurgiaoPercebe: { de: 'criaturas/monster_04' }, internoPercebe: { de: 'artista/shade12', grave: 1100 },
  sussurro: { de: 'artista/shade8', grave: 900 },
  // lugar
  ...varios('estalo', ['metal/wood_cracking_01', 'metal/wood_cracking_03', 'kenney/creak3']), gota: { de: 'objetos/plop_01' }, ...varios('longe', ['metal/wood_falling_03', 'objetos2/door_03'], { grave: 500 }), relogio: { de: 'tela/tick_002', grave: 2600 },
  ar: { de: 'objetos2/loop_ambient_04', laco: 0.8 }, fundura: { de: 'objetos2/loop_ambient_03', vel: 0.7, laco: 0.5 }, motor: { de: 'objetos2/loop_machine_01', laco: 0.8 }, tambores: { de: 'objetos2/loop_machine_04', laco: 0.4, grave: 1400 }, salaVazia: { de: 'objetos2/loop_ambient_02', laco: 0.4, grave: 900 }, cano: { de: 'objetos2/loop_water_02', laco: 0.8 },
  gongo: { de: 'objetos/gong_02', vel: 0.55 },
  // interface
  ...varios('item', ['artista/cloth-heavy', 'kenney/handleSmallLeather', 'kenney/bookPlace1'], { dura: 0.18 }), clique: { de: 'tela/click_002' }, erro: { de: 'tela/error_004' }, ...varios('moedas', ['aventura/item_coins_01', 'artista/coin', 'aventura/item_coins_03']), caixa: { de: 'objetos/bell_02' }, compra: { de: 'tela/confirmation_001' },
};
