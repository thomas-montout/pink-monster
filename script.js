const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const GROUND_TOP = 558; // Haut du sol (le joueur marche à cette hauteur)

// Plan du niveau : modifier ces tableaux pour changer le parcours
const LEVEL = {
  width: 4000,
  playerStart: { x: 100, y: 500 },
  // Plateformes fixes [x, y] (centre d'une plateforme 150x24)
  platforms: [
    [600, 450],
    [850, 360],
    [1500, 450],
    [2000, 440],
    [2200, 350],
    [2950, 330],
    [3250, 450],
    [3450, 370],
  ],
  // Plateformes mobiles : aller-retour horizontal entre minX et maxX
  movingPlatforms: [
    { x: 1100, y: 270, minX: 1050, maxX: 1350, speed: 80 },
    { x: 2550, y: 430, minX: 2500, maxX: 2800, speed: 100 },
  ],
  // Pièces [x, y]
  coins: [
    [300, 530], [340, 530], [380, 530],
    [570, 410], [630, 410],
    [820, 320], [880, 320],
    [1150, 234], [1250, 234],
    [1500, 410],
    [1750, 530], [1800, 530], [1850, 530],
    [2000, 400],
    [2200, 310], [2330, 240],
    [2600, 394], [2700, 394],
    [2950, 290],
    [3250, 410],
    [3450, 330],
    [3600, 530], [3650, 530], [3700, 530],
  ],
  finishX: 3850,
};

const config = {
  type: Phaser.AUTO,
  parent: "game", // conteneur <main id="game"> de index.html
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 750 },
      debug: false,
    },
  },
  scene: {
    preload,
    create,
    update,
  },
};

let player;
let cursors;
let ground;
let platforms;
let movingPlatforms;
let coins;
let bgLayers;
let isDashing = false;
let dashCooldown = false;
let dashKey;
let canDoubleJump = false;
let hasDoubleJumped = false;
let attackKey;
let throwKey;
let restartKey;
let rocks;
let isAttacking = false;
let wasInAir = false;
let coinCount = 0;
let totalCoins = 0;
let coinText;
let timerText;
let elapsedTime = 0;
let levelFinished = false;
let gameStarted = false; // reste vrai quand on relance le niveau

function preload() {
  // Chargement des assets
  console.log("=== PRELOAD START ===");

  // Log des erreurs de chargement pour diagnostiquer les assets manquants
  this.load.on("loaderror", (file) => {
    console.error("Erreur de chargement d'asset:", file);
  });

  this.load.on("complete", () => {
    console.log("=== TOUS LES ASSETS CHARGÉS ===");
  });

  // Background local : 6 calques (ciel + nuages) pour la parallaxe
  for (let i = 1; i <= 6; i++) {
    this.load.image(`bg1_${i}`, `assets/sprites/background1/${i}.png`);
  }
  this.load.spritesheet(
    "pm_idle",
    "assets/sprites/pink_monster/Pink_Monster_Idle_4.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_run",
    "assets/sprites/pink_monster/Pink_Monster_Run_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_walk",
    "assets/sprites/pink_monster/Pink_Monster_Walk_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_jump",
    "assets/sprites/pink_monster/Pink_Monster_Jump_8.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_attack1",
    "assets/sprites/pink_monster/Pink_Monster_Attack1_4.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_attack2",
    "assets/sprites/pink_monster/Pink_Monster_Attack2_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_death",
    "assets/sprites/pink_monster/Pink_Monster_Death_8.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_hurt",
    "assets/sprites/pink_monster/Pink_Monster_Hurt_4.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_climb",
    "assets/sprites/pink_monster/Pink_Monster_Climb_4.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_push",
    "assets/sprites/pink_monster/Pink_Monster_Push_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_throw",
    "assets/sprites/pink_monster/Pink_Monster_Throw_4.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_dash_dust",
    "assets/sprites/pink_monster/Walk_Run_Push_Dust_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_double_jump_dust",
    "assets/sprites/pink_monster/Double_Jump_Dust_5.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.spritesheet(
    "pm_walk_attack",
    "assets/sprites/pink_monster/Pink_Monster_Walk+Attack_6.png",
    { frameWidth: 32, frameHeight: 32 },
  );
  this.load.image("pm_single", "assets/sprites/pink_monster/Pink_Monster.png");
  this.load.image("rock1", "assets/sprites/pink_monster/Rock1.png");
  this.load.image("rock2", "assets/sprites/pink_monster/Rock2.png");
}

function create() {
  console.log("=== CREATE START ===");

  // Remise à zéro de l'état (create est rappelé quand on relance le niveau)
  isDashing = false;
  dashCooldown = false;
  canDoubleJump = false;
  hasDoubleJumped = false;
  isAttacking = false;
  wasInAir = false;
  coinCount = 0;
  elapsedTime = 0;
  levelFinished = false;

  // Le monde est plus large que l'écran
  this.physics.world.setBounds(0, 0, LEVEL.width, GAME_HEIGHT);

  // Fond en parallaxe : fixé à l'écran, chaque calque défile à sa vitesse
  const parallaxFactors = [0, 0.1, 0.2, 0.3, 0.45, 0.6];
  bgLayers = parallaxFactors.map((factor, i) => {
    const key = `bg1_${i + 1}`;
    this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    return this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, key)
      .setOrigin(0)
      .setScrollFactor(0)
      .setTileScale(2)
      .setDepth(-10 + i)
      .setData("factor", factor);
  });

  createTextures(this.textures);

  player = this.physics.add.sprite(
    LEVEL.playerStart.x,
    LEVEL.playerStart.y,
    "pm_idle",
  );
  player.setCollideWorldBounds(true);
  player.setScale(1);
  player.setDepth(10); // Mettre au premier plan
  console.log("Player créé:", player);
  console.log("Player visible:", player.visible);
  console.log("Player texture:", player.texture.key);
  console.log("Player position:", player.x, player.y);
  console.log("Player scale:", player.scale);

  // La caméra suit le joueur sans sortir du niveau
  this.cameras.main.setBounds(0, 0, LEVEL.width, GAME_HEIGHT);
  this.cameras.main.startFollow(player, true, 0.1, 0.1);

  // Groupe de roches pour le throw
  rocks = this.physics.add.group();

  // Pièces (fixes, avec un léger flottement)
  coins = this.physics.add.staticGroup();
  LEVEL.coins.forEach(([x, y], i) => {
    const coin = coins.create(x, y, "coin");
    this.tweens.add({
      targets: coin,
      y: y - 4,
      duration: 600,
      ease: "Sine.easeInOut",
      yoyo: true,
      repeat: -1,
      delay: i * 70,
    });
  });
  totalCoins = LEVEL.coins.length;

  // Sol principal sur toute la largeur du niveau
  ground = this.physics.add.staticGroup();
  for (let x = 200; x < LEVEL.width; x += 400) {
    ground.create(x, 590, "ground").setScale(2).refreshBody();
  }

  // Plateformes fixes
  platforms = this.physics.add.staticGroup();
  LEVEL.platforms.forEach(([x, y]) => platforms.create(x, y, "platform"));

  // Plateformes mobiles
  movingPlatforms = this.physics.add.group();
  LEVEL.movingPlatforms.forEach(({ x, y, minX, maxX, speed }) => {
    const mp = movingPlatforms.create(x, y, "ground").setScale(0.5);
    mp.setData({ minX, maxX, speed });
    mp.setVelocityX(speed);
    mp.setImmovable(true);
    mp.body.allowGravity = false;
    // Transporte le joueur posé dessus (un group met frictionX à 0 par défaut)
    mp.setFrictionX(1);
  });

  // Ligne d'arrivée : drapeau + zone invisible sur toute la hauteur
  this.add.image(LEVEL.finishX, GROUND_TOP, "flag").setOrigin(0, 1);
  const finishZone = this.add.zone(
    LEVEL.finishX,
    GAME_HEIGHT / 2,
    20,
    GAME_HEIGHT,
  );
  this.physics.add.existing(finishZone, true);

  // Collisions
  this.physics.add.collider(player, ground);
  this.physics.add.collider(player, platforms);
  this.physics.add.collider(player, movingPlatforms);
  this.physics.add.collider(rocks, ground);
  this.physics.add.collider(rocks, platforms);
  this.physics.add.collider(rocks, movingPlatforms);

  // Overlap
  this.physics.add.overlap(player, coins, (player, coin) => {
    coin.disableBody(true, true);
    coinCount++;
    coinText.setText(`${coinCount} / ${totalCoins}`);
  });
  this.physics.add.overlap(player, finishZone, finishLevel, null, this);

  // HUD fixé à l'écran : pièces à gauche, chrono à droite
  const hudStyle = {
    fontFamily: "monospace",
    fontSize: "20px",
    color: "#fff",
    stroke: "#000",
    strokeThickness: 4,
  };
  this.add.image(28, 28, "coin").setScale(1.5).setScrollFactor(0).setDepth(100);
  coinText = this.add
    .text(46, 16, `0 / ${totalCoins}`, hudStyle)
    .setScrollFactor(0)
    .setDepth(100);
  timerText = this.add
    .text(GAME_WIDTH - 16, 16, `Temps : ${formatTime(0)}`, hudStyle)
    .setOrigin(1, 0)
    .setScrollFactor(0)
    .setDepth(100);

  // Contrôles clavier
  cursors = this.input.keyboard.createCursorKeys();
  dashKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
  attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
  throwKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
  restartKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

  createAnimations(this.anims);

  // Écran de départ : tout est figé jusqu'au clic sur Start (ou Entrée)
  if (!gameStarted) {
    this.physics.pause();
    document.getElementById("start-button").onclick = () => startGame(this);
  }

  // Lancer l'animation idle par défaut
  console.log("Animation 'idle' existe:", this.anims.exists("idle"));
  player.anims.play("idle");
  console.log(
    "Animation en cours:",
    player.anims.currentAnim ? player.anims.currentAnim.key : "AUCUNE",
  );
}

// Textures dessinées à la main pour ground, platform, coin et flag.
// Les textures sont globales au jeu : on ne les crée qu'une fois,
// sinon relancer la scène plante ("Texture key already in use").
function createTextures(textures) {
  if (textures.exists("ground")) return;

  const groundTex = textures.createCanvas("ground", 200, 32);
  const gctx = groundTex.getContext();
  gctx.fillStyle = "#6b8e23"; // olive green
  gctx.fillRect(0, 0, 200, 32);
  groundTex.refresh();

  const platformTex = textures.createCanvas("platform", 150, 24);
  const pctx = platformTex.getContext();
  pctx.fillStyle = "#999";
  pctx.fillRect(0, 0, 150, 24);
  pctx.strokeStyle = "#666";
  pctx.lineWidth = 2;
  pctx.strokeRect(1, 1, 148, 22);
  platformTex.refresh();

  const coinTex = textures.createCanvas("coin", 16, 16);
  const cctx = coinTex.getContext();
  cctx.clearRect(0, 0, 16, 16);
  cctx.beginPath();
  cctx.arc(8, 8, 7, 0, Math.PI * 2);
  cctx.fillStyle = "#ffd700"; // or
  cctx.fill();
  cctx.strokeStyle = "#b8860b";
  cctx.lineWidth = 2;
  cctx.stroke();
  coinTex.refresh();

  const flagTex = textures.createCanvas("flag", 48, 96);
  const fctx = flagTex.getContext();
  fctx.fillStyle = "#eee"; // mât
  fctx.fillRect(0, 0, 4, 96);
  fctx.beginPath(); // fanion rose
  fctx.moveTo(4, 4);
  fctx.lineTo(46, 20);
  fctx.lineTo(4, 36);
  fctx.closePath();
  fctx.fillStyle = "#ff69b4";
  fctx.fill();
  fctx.strokeStyle = "#c71585";
  fctx.lineWidth = 2;
  fctx.stroke();
  flagTex.refresh();
}

// Animations Pink Monster (globales au jeu aussi : créées une seule fois)
function createAnimations(anims) {
  if (anims.exists("idle")) return;

  anims.create({
    key: "idle",
    frames: anims.generateFrameNumbers("pm_idle", { start: 0, end: 3 }),
    frameRate: 6,
    repeat: -1,
  });

  anims.create({
    key: "run",
    frames: anims.generateFrameNumbers("pm_run", { start: 0, end: 5 }),
    frameRate: 12,
    repeat: -1,
  });

  anims.create({
    key: "walk",
    frames: anims.generateFrameNumbers("pm_walk", { start: 0, end: 5 }),
    frameRate: 10,
    repeat: -1,
  });

  anims.create({
    key: "jump",
    frames: anims.generateFrameNumbers("pm_jump", { start: 0, end: 7 }),
    frameRate: 12,
    repeat: 0,
  });

  anims.create({
    key: "attack1",
    frames: anims.generateFrameNumbers("pm_attack1", { start: 0, end: 3 }),
    frameRate: 12,
    repeat: 0,
  });

  anims.create({
    key: "attack2",
    frames: anims.generateFrameNumbers("pm_attack2", { start: 0, end: 5 }),
    frameRate: 12,
    repeat: 0,
  });

  anims.create({
    key: "death",
    frames: anims.generateFrameNumbers("pm_death", { start: 0, end: 7 }),
    frameRate: 8,
    repeat: 0,
  });

  anims.create({
    key: "hurt",
    frames: anims.generateFrameNumbers("pm_hurt", { start: 0, end: 3 }),
    frameRate: 8,
    repeat: 0,
  });

  anims.create({
    key: "push",
    frames: anims.generateFrameNumbers("pm_push", { start: 0, end: 5 }),
    frameRate: 10,
    repeat: -1,
  });

  anims.create({
    key: "throw",
    frames: anims.generateFrameNumbers("pm_throw", { start: 0, end: 3 }),
    frameRate: 10,
    repeat: 0,
  });

  anims.create({
    key: "dash_dust",
    frames: anims.generateFrameNumbers("pm_dash_dust", {
      start: 0,
      end: 5,
    }),
    frameRate: 20,
    repeat: 0,
  });

  anims.create({
    key: "double_jump_dust",
    frames: anims.generateFrameNumbers("pm_double_jump_dust", {
      start: 0,
      end: 4,
    }),
    frameRate: 20,
    repeat: 0,
  });

  anims.create({
    key: "walk_attack",
    frames: anims.generateFrameNumbers("pm_walk_attack", {
      start: 0,
      end: 5,
    }),
    frameRate: 12,
    repeat: 0,
  });

  anims.create({
    key: "climb",
    frames: anims.generateFrameNumbers("pm_climb", { start: 0, end: 3 }),
    frameRate: 8,
    repeat: -1,
  });
}

// Chrono au format mm:ss.cc
function formatTime(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centis = Math.floor((ms % 1000) / 10);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(minutes)}:${pad(seconds)}.${pad(centis)}`;
}

// Masque l'écran de départ et lance la partie
function startGame(scene) {
  if (gameStarted) return;
  gameStarted = true;
  document.getElementById("start-screen").hidden = true;
  scene.physics.resume();
}

// Le joueur franchit la ligne d'arrivée
function finishLevel() {
  if (levelFinished) return;
  levelFinished = true;

  const lines = [
    "NIVEAU TERMINÉ !",
    "",
    `Temps  : ${formatTime(elapsedTime)}`,
    `Pièces : ${coinCount} / ${totalCoins}`,
    "",
    "Entrée pour rejouer",
  ];
  this.add
    .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 420, 240, 0x000000, 0.75)
    .setScrollFactor(0)
    .setDepth(200);
  this.add
    .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, lines, {
      fontFamily: "monospace",
      fontSize: "24px",
      color: "#fff",
      align: "center",
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(201);
}

function update(time, delta) {
  // Déplacement des plateformes mobiles
  movingPlatforms.children.iterate((plat) => {
    const speed = plat.getData("speed");
    if (plat.x >= plat.getData("maxX") && plat.body.velocity.x > 0) {
      plat.setVelocityX(-speed);
    }
    if (plat.x <= plat.getData("minX") && plat.body.velocity.x < 0) {
      plat.setVelocityX(speed);
    }
  });

  // Parallaxe : chaque calque suit la caméra à une fraction de sa vitesse
  const scrollX = this.cameras.main.scrollX;
  bgLayers.forEach((layer) => {
    layer.tilePositionX = (scrollX * layer.getData("factor")) / layer.tileScaleX;
  });

  // Avant le départ : on attend Start (bouton ou Entrée), le chrono ne tourne pas
  if (!gameStarted) {
    if (Phaser.Input.Keyboard.JustDown(restartKey)) startGame(this);
    return;
  }

  // Niveau terminé : le joueur ne bouge plus, Entrée relance le niveau
  if (levelFinished) {
    player.setVelocityX(0);
    if (player.body.touching.down) player.anims.play("idle", true);
    if (Phaser.Input.Keyboard.JustDown(restartKey)) this.scene.restart();
    return;
  }

  // Chrono
  elapsedTime += delta;
  timerText.setText(`Temps : ${formatTime(elapsedTime)}`);

  // Système de dash
  if (Phaser.Input.Keyboard.JustDown(dashKey) && !isDashing && !dashCooldown) {
    isDashing = true;
    dashCooldown = true;

    // Créer l'effet de poussière
    let dust = this.add.sprite(player.x, player.y, "pm_dash_dust");
    dust.setFlipX(player.flipX);
    dust.anims.play("dash_dust");
    dust.on("animationcomplete", () => {
      dust.destroy();
    });

    // Appliquer la vitesse du dash
    let dashSpeed = player.flipX ? -500 : 500;
    player.setVelocityX(dashSpeed);

    // Durée du dash
    this.time.delayedCall(200, () => {
      isDashing = false;
    });

    // Cooldown du dash
    this.time.delayedCall(1000, () => {
      dashCooldown = false;
    });
  }

  // Déplacements horizontaux et animations (désactivés pendant le dash)
  if (!isDashing && !isAttacking) {
    if (cursors.left.isDown) {
      player.setVelocityX(-200);
      player.setFlipX(true);
      if (player.body.touching.down) player.anims.play("run", true);
    } else if (cursors.right.isDown) {
      player.setVelocityX(200);
      player.setFlipX(false);
      if (player.body.touching.down) player.anims.play("run", true);
    } else {
      player.setVelocityX(0);
      if (player.body.touching.down) player.anims.play("idle", true);
    }
  }

  // Saut et double saut
  if (Phaser.Input.Keyboard.JustDown(cursors.up)) {
    // Premier saut (au sol)
    if (player.body.touching.down) {
      player.setVelocityY(-500);
      player.anims.play("jump");
      canDoubleJump = true;
      hasDoubleJumped = false;
    }
    // Double saut (en l'air)
    else if (canDoubleJump && !hasDoubleJumped) {
      player.setVelocityY(-450);
      hasDoubleJumped = true;

      // Effet de poussière du double saut
      let doubleJumpDust = this.add.sprite(
        player.x,
        player.y,
        "pm_double_jump_dust",
      );
      doubleJumpDust.setFlipX(player.flipX);
      doubleJumpDust.anims.play("double_jump_dust");
      doubleJumpDust.on("animationcomplete", () => {
        doubleJumpDust.destroy();
      });
    }
  }

  // Réinitialiser le double saut quand on atterrit
  if (player.body.touching.down && wasInAir) {
    canDoubleJump = false;
    hasDoubleJumped = false;
  }

  // Tracker si on était en l'air
  wasInAir = !player.body.touching.down;

  // Attaque en marchant (touche A)
  if (Phaser.Input.Keyboard.JustDown(attackKey) && !isDashing && !isAttacking) {
    isAttacking = true;
    player.anims.play("walk_attack");
    player.once("animationcomplete", () => {
      isAttacking = false;
    });
  }

  // Lancer de roche (touche S)
  if (Phaser.Input.Keyboard.JustDown(throwKey) && !isDashing && !isAttacking) {
    isAttacking = true;
    player.anims.play("throw");
    player.once("animationcomplete", () => {
      isAttacking = false;
    });

    // Créer une roche
    let rock = rocks.create(
      player.x,
      player.y - 10,
      Phaser.Math.Between(0, 1) === 0 ? "rock1" : "rock2",
    );
    rock.setScale(0.5);
    rock.setVelocityX(player.flipX ? -400 : 400);
    rock.setVelocityY(-200);
    rock.setBounce(0.3);
    rock.setCollideWorldBounds(true);

    // Détruire la roche après 3 secondes
    this.time.delayedCall(3000, () => {
      if (rock.active) rock.destroy();
    });
  }

  // Si en l'air, jouer l'animation de saut
  if (!player.body.touching.down && !isAttacking) {
    if (player.anims.currentAnim && player.anims.currentAnim.key !== "jump") {
      player.anims.play("jump");
    }
  }
}

new Phaser.Game(config);
