const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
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
let currentPlatform = null;
let isDashing = false;
let dashCooldown = false;
let dashKey;
let canDoubleJump = false;
let hasDoubleJumped = false;
let attackKey;
let throwKey;
let rocks;
let isAttacking = false;
let wasInAir = false;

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

  // Background local
  this.load.image("bg1", "assets/sprites/background1/orig_big.png");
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

  // Afficher le background
  const bg = this.add.image(0, 0, "bg1").setOrigin(0).setDepth(-1);
  bg.setDisplaySize(800, 600); // Adapter au canvas

  // Créer les textures locales pour ground, platform et coin
  const groundTex = this.textures.createCanvas("ground", 200, 32);
  const gctx = groundTex.getContext();
  gctx.fillStyle = "#6b8e23"; // olive green
  gctx.fillRect(0, 0, 200, 32);
  groundTex.refresh();

  const platformTex = this.textures.createCanvas("platform", 150, 24);
  const pctx = platformTex.getContext();
  pctx.fillStyle = "#999";
  pctx.fillRect(0, 0, 150, 24);
  pctx.strokeStyle = "#666";
  pctx.lineWidth = 2;
  pctx.strokeRect(1, 1, 148, 22);
  platformTex.refresh();

  const coinTex = this.textures.createCanvas("coin", 16, 16);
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

  player = this.physics.add.sprite(400, 300, "pm_idle");
  player.setCollideWorldBounds(true);
  player.setScale(1);
  player.setDepth(10); // Mettre au premier plan
  console.log("Player créé:", player);
  console.log("Player visible:", player.visible);
  console.log("Player texture:", player.texture.key);
  console.log("Player position:", player.x, player.y);
  console.log("Player scale:", player.scale);

  // Groupe de roches pour le throw
  rocks = this.physics.add.group();

  // Coins
  coins = this.physics.add.group({
    key: "coin",
    repeat: 5,
    setXY: { x: 100, y: 0, stepX: 120 },
  });

  // Petits rebonds pour l’animation
  coins.children.iterate((coin) => {
    coin.setBounceY(Phaser.Math.FloatBetween(0.4, 0.8));
    // Les pièces locales sont petites (16x16), pas besoin de réduire fortement
    coin.setScale(1);
  });

  // Sol principal
  ground = this.physics.add.staticGroup();
  ground.create(400, 590, "ground").setScale(2).refreshBody();

  // Plateformes fixes
  platforms = this.physics.add.staticGroup();
  platforms.create(150, 400, "platform");
  // Corrigé: plateforme hors écran, replacée dans le canvas
  platforms.create(650, 300, "platform");

  // Plateformes mobiles
  movingPlatforms = this.physics.add.group();

  let mp1 = movingPlatforms.create(150, 260, "ground").setScale(0.5);
  mp1.setVelocityX(80);
  mp1.setImmovable(true);
  mp1.body.allowGravity = false;

  let mp2 = movingPlatforms.create(600, 160, "ground").setScale(0.5);
  mp2.setVelocityX(-80);
  mp2.setImmovable(true);
  mp2.body.allowGravity = false;

  // Collisions
  this.physics.add.collider(player, ground);
  this.physics.add.collider(player, platforms);
  this.physics.add.collider(
    player,
    movingPlatforms,
    null,
    (player, platform) => {
      currentPlatform = platform;
    },
  );
  this.physics.add.collider(coins, ground);
  this.physics.add.collider(coins, platforms);
  this.physics.add.collider(rocks, ground);
  this.physics.add.collider(rocks, platforms);
  this.physics.add.collider(rocks, movingPlatforms);

  // Overlap
  this.physics.add.overlap(player, coins, (player, coin) => {
    coin.disableBody(true, true);
  });

  // Contrôles clavier
  cursors = this.input.keyboard.createCursorKeys();
  dashKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
  attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
  throwKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);

  // Animations Pink Monster

  this.anims.create({
    key: "idle",
    frames: this.anims.generateFrameNumbers("pm_idle", { start: 0, end: 3 }),
    frameRate: 6,
    repeat: -1,
  });

  this.anims.create({
    key: "run",
    frames: this.anims.generateFrameNumbers("pm_run", { start: 0, end: 5 }),
    frameRate: 12,
    repeat: -1,
  });

  this.anims.create({
    key: "walk",
    frames: this.anims.generateFrameNumbers("pm_walk", { start: 0, end: 5 }),
    frameRate: 10,
    repeat: -1,
  });

  this.anims.create({
    key: "jump",
    frames: this.anims.generateFrameNumbers("pm_jump", { start: 0, end: 7 }),
    frameRate: 12,
    repeat: 0,
  });

  this.anims.create({
    key: "attack1",
    frames: this.anims.generateFrameNumbers("pm_attack1", { start: 0, end: 3 }),
    frameRate: 12,
    repeat: 0,
  });

  this.anims.create({
    key: "attack2",
    frames: this.anims.generateFrameNumbers("pm_attack2", { start: 0, end: 5 }),
    frameRate: 12,
    repeat: 0,
  });

  this.anims.create({
    key: "death",
    frames: this.anims.generateFrameNumbers("pm_death", { start: 0, end: 7 }),
    frameRate: 8,
    repeat: 0,
  });

  this.anims.create({
    key: "hurt",
    frames: this.anims.generateFrameNumbers("pm_hurt", { start: 0, end: 3 }),
    frameRate: 8,
    repeat: 0,
  });

  this.anims.create({
    key: "push",
    frames: this.anims.generateFrameNumbers("pm_push", { start: 0, end: 5 }),
    frameRate: 10,
    repeat: -1,
  });

  this.anims.create({
    key: "throw",
    frames: this.anims.generateFrameNumbers("pm_throw", { start: 0, end: 3 }),
    frameRate: 10,
    repeat: 0,
  });

  this.anims.create({
    key: "dash_dust",
    frames: this.anims.generateFrameNumbers("pm_dash_dust", {
      start: 0,
      end: 5,
    }),
    frameRate: 20,
    repeat: 0,
  });

  this.anims.create({
    key: "double_jump_dust",
    frames: this.anims.generateFrameNumbers("pm_double_jump_dust", {
      start: 0,
      end: 4,
    }),
    frameRate: 20,
    repeat: 0,
  });

  this.anims.create({
    key: "walk_attack",
    frames: this.anims.generateFrameNumbers("pm_walk_attack", {
      start: 0,
      end: 5,
    }),
    frameRate: 12,
    repeat: 0,
  });

  this.anims.create({
    key: "climb",
    frames: this.anims.generateFrameNumbers("pm_climb", { start: 0, end: 3 }),
    frameRate: 8,
    repeat: -1,
  });

  // Lancer l'animation idle par défaut
  console.log("Animation 'idle' existe:", this.anims.exists("idle"));
  player.anims.play("idle");
  console.log(
    "Animation en cours:",
    player.anims.currentAnim ? player.anims.currentAnim.key : "AUCUNE",
  );
}

function update() {
  // Vérifier si le joueur est sur une plateforme mouvante
  if (player.body.touching.down && currentPlatform && currentPlatform.body) {
    // Faire suivre le joueur avec la plateforme
    player.x += currentPlatform.body.velocity.x * (0.5 / 60);
  }

  // Réinitialiser la plateforme actuelle
  if (!player.body.touching.down) {
    currentPlatform = null;
  }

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

  // Déplacement des plateformes mobiles
  movingPlatforms.children.iterate((plat) => {
    if (plat.x >= 300 && plat.body.velocity.x > 0) {
      plat.setVelocityX(-80);
    }
    if (plat.x <= 150 && plat.body.velocity.x < 0) {
      plat.setVelocityX(80);
    }
  });
}

new Phaser.Game(config);
