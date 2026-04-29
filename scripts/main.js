const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const ui = {
    playerName: document.getElementById("player-name"),
    enemyName: document.getElementById("enemy-name"),
    playerHealth: document.getElementById("player-health-fill"),
    enemyHealth: document.getElementById("enemy-health-fill"),
    playerFocus: document.getElementById("player-focus-fill"),
    enemyFocus: document.getElementById("enemy-focus-fill"),
    playerFocusValue: document.getElementById("player-focus-value"),
    enemyFocusValue: document.getElementById("enemy-focus-value"),
    timer: document.getElementById("timer"),
    stageProgress: document.getElementById("stage-progress"),
    modifierChip: document.getElementById("modifier-chip"),
    stageName: document.getElementById("stage-name"),
    stageModifier: document.getElementById("stage-modifier"),
    stageDescription: document.getElementById("stage-description"),
    messageBox: document.getElementById("message-box"),
    startScreen: document.getElementById("start-screen"),
    endScreen: document.getElementById("end-screen"),
    endKicker: document.getElementById("end-kicker"),
    endTitle: document.getElementById("end-title"),
    endSubtitle: document.getElementById("end-subtitle"),
    startButton: document.getElementById("start-button"),
    continueButton: document.getElementById("continue-button")
};

const WORLD = {
    width: 1680,
    height: 720,
    floorY: 620
};

const VIEW = {
    width: 1280,
    height: 720
};

canvas.width = VIEW.width;
canvas.height = VIEW.height;

const art = {
    arena: loadImage("assets/map/eclipse-courtyard.png"),
    mapLayers: {
        sky: loadImage("assets/map/eclipse-courtyard-sky.png"),
        back: loadImage("assets/map/eclipse-courtyard-back.png"),
        mid: loadImage("assets/map/eclipse-courtyard-mid.png"),
        floor: loadImage("assets/map/eclipse-courtyard-floor.png"),
        front: loadImage("assets/map/eclipse-courtyard-front.png")
    },
    fighters: {
        player: [
            loadImage("assets/fighters/player-expanded/playerx-1.png"),
            loadImage("assets/fighters/player-expanded/playerx-2.png"),
            loadImage("assets/fighters/player-expanded/playerx-3.png"),
            loadImage("assets/fighters/player-expanded/playerx-4.png"),
            loadImage("assets/fighters/player-expanded/playerx-5.png"),
            loadImage("assets/fighters/player-expanded/playerx-6.png"),
            loadImage("assets/fighters/player-expanded/playerx-7.png"),
            loadImage("assets/fighters/player-expanded/playerx-8.png")
        ],
        playerLight: [
            loadImage("assets/fighters/player-light/light-1.png"),
            loadImage("assets/fighters/player-light/light-2.png"),
            loadImage("assets/fighters/player-light/light-3.png"),
            loadImage("assets/fighters/player-light/light-4.png")
        ],
        enemies: [
            [
                loadImage("assets/fighters/enemy/enemy-1.png"),
                loadImage("assets/fighters/enemy/enemy-2.png"),
                loadImage("assets/fighters/enemy/enemy-3.png"),
                loadImage("assets/fighters/enemy/enemy-4.png")
            ],
            [
                loadImage("assets/fighters/lantern-viper/lantern-1.png"),
                loadImage("assets/fighters/lantern-viper/lantern-2.png"),
                loadImage("assets/fighters/lantern-viper/lantern-3.png"),
                loadImage("assets/fighters/lantern-viper/lantern-4.png")
            ],
            [
                loadImage("assets/fighters/iron-monk/monk-1.png"),
                loadImage("assets/fighters/iron-monk/monk-2.png"),
                loadImage("assets/fighters/iron-monk/monk-3.png"),
                loadImage("assets/fighters/iron-monk/monk-4.png")
            ],
            [
                loadImage("assets/fighters/tempest-regent/tempest-1.png"),
                loadImage("assets/fighters/tempest-regent/tempest-2.png"),
                loadImage("assets/fighters/tempest-regent/tempest-3.png"),
                loadImage("assets/fighters/tempest-regent/tempest-4.png")
            ],
            [
                loadImage("assets/fighters/eclipse-sovereign/sovereign-1.png"),
                loadImage("assets/fighters/eclipse-sovereign/sovereign-2.png"),
                loadImage("assets/fighters/eclipse-sovereign/sovereign-3.png"),
                loadImage("assets/fighters/eclipse-sovereign/sovereign-4.png")
            ]
        ]
    },
    fx: {
        hit: [
            loadImage("assets/fx/hit-impact/hit-1.png"),
            loadImage("assets/fx/hit-impact/hit-2.png"),
            loadImage("assets/fx/hit-impact/hit-3.png"),
            loadImage("assets/fx/hit-impact/hit-4.png")
        ],
        block: [
            loadImage("assets/fx/block-shield/block-1.png"),
            loadImage("assets/fx/block-shield/block-2.png"),
            loadImage("assets/fx/block-shield/block-3.png"),
            loadImage("assets/fx/block-shield/block-4.png")
        ],
        burst: [
            loadImage("assets/fx/shadow-burst/burst-1.png"),
            loadImage("assets/fx/shadow-burst/burst-2.png"),
            loadImage("assets/fx/shadow-burst/burst-3.png"),
            loadImage("assets/fx/shadow-burst/burst-4.png")
        ]
    }
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (start, end, amount) => start + (end - start) * amount;
const random = (min, max) => Math.random() * (max - min) + min;
const chance = (probability, dt = 1) => Math.random() < probability * dt;
const asPercent = (value, max) => `${clamp((value / max) * 100, 0, 100)}%`;
const pulse = (speed, offset = 0) => (Math.sin(performance.now() / speed + offset) + 1) * 0.5;

function loadImage(src) {
    const image = new Image();
    image.src = src;
    return image;
}

function imageReady(image) {
    return image && image.complete && image.naturalWidth > 0;
}

function hexToRgba(hex, alpha) {
    const normalized = hex.replace("#", "");
    const safe = normalized.length === 3
        ? normalized.split("").map((chunk) => chunk + chunk).join("")
        : normalized;
    const value = Number.parseInt(safe, 16);
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const ATTACKS = {
    light: {
        key: "light",
        name: "Quick Cut",
        total: 18,
        activeStart: 6,
        activeEnd: 10,
        recovery: 8,
        range: 100,
        height: 72,
        offsetY: 34,
        damage: 10,
        blockDamage: 2,
        push: 10,
        launch: -3.6,
        stun: 13,
        lunge: 1.1,
        lungeFrames: 9,
        focusOnHit: 14,
        focusOnTaken: 7,
        focusOnBlock: 10,
        focusToAttackerOnBlock: 5,
        hitStop: 4,
        shake: 5,
        sparkColor: "#ffe29f"
    },
    heavy: {
        key: "heavy",
        name: "Shadow Burst",
        total: 32,
        activeStart: 12,
        activeEnd: 18,
        recovery: 14,
        range: 142,
        height: 84,
        offsetY: 22,
        damage: 19,
        blockDamage: 5,
        push: 15,
        launch: -6.8,
        stun: 21,
        lunge: 1.8,
        lungeFrames: 13,
        cost: 35,
        focusOnHit: 18,
        focusOnTaken: 10,
        focusOnBlock: 12,
        focusToAttackerOnBlock: 8,
        hitStop: 6,
        shake: 9,
        sparkColor: "#7ce8ff"
    }
};

const STAGES = [
    {
        arena: "Moon Gate",
        enemyName: "Goblin Cutthroat",
        descriptor: "Open Court",
        description: "A scrappy opener. Watch the goblin's low stance, then land quick cuts before the circuit escalates.",
        enemyTitle: "Small, wiry blade fighter with balanced pacing.",
        timeLimit: 90,
        effect: "standard",
        colors: {
            skyTop: "#18233d",
            skyBottom: "#081119",
            mist: "#9fd5ff",
            moon: "#f0f7ff",
            floor: "#2f3348",
            glow: "#5eb7ff",
            lantern: "#f7d28b"
        },
        enemyStats: {
            health: 100,
            speed: 4.6,
            jump: 16.5,
            focusRegen: 0.08,
            aggression: 0.65,
            blockChance: 0.14,
            jumpChance: 0.005,
            preferredRange: 122,
            heavyChance: 0.14
        }
    },
    {
        arena: "Lantern Court",
        enemyName: "Lantern Viper",
        descriptor: "Focus Surge",
        description: "Clean hits feed extra focus here, so the duel opens into faster bursts and heavier counterplay.",
        enemyTitle: "Fast slasher that snowballs momentum.",
        timeLimit: 88,
        effect: "surge",
        colors: {
            skyTop: "#2b1a33",
            skyBottom: "#120913",
            mist: "#ffd38b",
            moon: "#ffe7c5",
            floor: "#44263c",
            glow: "#ff8a5b",
            lantern: "#ffd37d"
        },
        enemyStats: {
            health: 104,
            speed: 5.1,
            jump: 16.8,
            focusRegen: 0.1,
            aggression: 0.78,
            blockChance: 0.18,
            jumpChance: 0.006,
            preferredRange: 110,
            heavyChance: 0.22
        }
    },
    {
        arena: "Storm Balcony",
        enemyName: "Iron Monk",
        descriptor: "Crosswind",
        description: "Periodic gusts slide both duelists off center. Guarding at the wrong moment leaves you stranded.",
        enemyTitle: "Disciplined brawler that presses through movement.",
        timeLimit: 84,
        effect: "gust",
        phase: {
            name: "Tempest Break",
            cue: "TEMPEST",
            description: "Crosswinds turn violent. Watch the floor and guard before the gale carries you out of range.",
            color: "#9ff1ff"
        },
        colors: {
            skyTop: "#0d2338",
            skyBottom: "#040b16",
            mist: "#9ff1ff",
            moon: "#dcefff",
            floor: "#26374d",
            glow: "#72cbff",
            lantern: "#d8f6ff"
        },
        enemyStats: {
            health: 112,
            speed: 4.9,
            jump: 17.8,
            focusRegen: 0.11,
            aggression: 0.8,
            blockChance: 0.22,
            jumpChance: 0.008,
            preferredRange: 132,
            heavyChance: 0.2
        }
    },
    {
        arena: "Eclipse Forge",
        enemyName: "Tempest Regent",
        descriptor: "Rage Break",
        description: "Once blood is drawn, the Regent accelerates hard. You need meter ready before the second phase starts.",
        enemyTitle: "Aerial hunter that surges when wounded.",
        timeLimit: 82,
        effect: "rage",
        phase: {
            name: "Forge Ignition",
            cue: "IGNITION",
            description: "The forge ignites under pressure. The Regent gains speed sooner and the floor starts to burn.",
            color: "#ff6b5f"
        },
        colors: {
            skyTop: "#290d17",
            skyBottom: "#090207",
            mist: "#ff8c72",
            moon: "#ffd0bf",
            floor: "#45242d",
            glow: "#ff5e68",
            lantern: "#ffc378"
        },
        enemyStats: {
            health: 118,
            speed: 5.2,
            jump: 18.4,
            focusRegen: 0.12,
            aggression: 0.86,
            blockChance: 0.26,
            jumpChance: 0.01,
            preferredRange: 118,
            heavyChance: 0.28
        }
    },
    {
        arena: "Night Throne",
        enemyName: "Eclipse Sovereign",
        descriptor: "Final Reserve",
        description: "Both fighters begin stocked with focus, and low health turns the arena feral. Spend meter with intent.",
        enemyTitle: "Final master with constant heavy threat.",
        timeLimit: 80,
        effect: "eclipse",
        phase: {
            name: "Totality",
            cue: "TOTALITY",
            description: "The eclipse closes. Both duelists regenerate focus faster while the arena pulses with shadow.",
            color: "#c1a8ff"
        },
        colors: {
            skyTop: "#190d33",
            skyBottom: "#05020d",
            mist: "#c1a8ff",
            moon: "#f7edff",
            floor: "#31254f",
            glow: "#a57eff",
            lantern: "#e6cbff"
        },
        enemyStats: {
            health: 126,
            speed: 5.4,
            jump: 18.5,
            focusRegen: 0.13,
            aggression: 0.92,
            blockChance: 0.28,
            jumpChance: 0.011,
            preferredRange: 126,
            heavyChance: 0.35
        }
    }
];

class Fighter {
    constructor(game, options) {
        this.game = game;
        this.role = options.role;
        this.baseColor = options.baseColor;
        this.accent = options.accent;
        this.width = 78;
        this.height = 150;
        this.gravity = 0.92;
        this.afterimageCooldown = 0;
        this.reset(options);
    }

    reset(options) {
        this.name = options.name;
        this.title = options.title;
        this.maxHealth = options.maxHealth;
        this.health = options.maxHealth;
        this.maxFocus = 100;
        this.focus = options.startFocus || 0;
        this.focusRegen = options.focusRegen;
        this.speed = options.speed;
        this.speedMultiplier = 1;
        this.jumpStrength = options.jump;
        this.maxAirJumps = options.airJumps || 0;
        this.airJumpsRemaining = this.maxAirJumps;
        this.x = options.x;
        this.y = WORLD.floorY - this.height;
        this.vx = 0;
        this.vy = 0;
        this.moveIntent = 0;
        this.blockingIntent = false;
        this.blocking = false;
        this.facing = this.role === "player" ? 1 : -1;
        this.attack = null;
        this.recovery = 0;
        this.hurtTimer = 0;
        this.hitFlash = 0;
        this.blockFlash = 0;
        this.afterimageCooldown = 0;
    }

    get centerX() {
        return this.x + this.width / 2;
    }

    get grounded() {
        return this.y >= WORLD.floorY - this.height - 0.5;
    }

    gainFocus(amount) {
        this.focus = clamp(this.focus + amount, 0, this.maxFocus);
    }

    setMove(direction) {
        this.moveIntent = clamp(direction, -1, 1);
    }

    setBlocking(active) {
        this.blockingIntent = active;
        if (!active) {
            this.blocking = false;
        }
    }

    jump() {
        if (this.hurtTimer > 0) {
            return false;
        }

        const canGroundJump = this.grounded;
        const canAirJump = !this.grounded && this.airJumpsRemaining > 0;
        if (!canGroundJump && !canAirJump) {
            return false;
        }

        if (canAirJump) {
            this.airJumpsRemaining -= 1;
            this.vy = -this.jumpStrength * 0.9;
            this.game.spawnSparkRing(this.centerX, this.y + this.height * 0.68, this.accent, 1.1);
            this.game.spawnDust(this.centerX, this.y + this.height - 8, 8, hexToRgba(this.accent, 0.72));
            return true;
        }

        this.vy = -this.jumpStrength;
        this.game.spawnDust(this.centerX, WORLD.floorY - 6, 12, this.accent);
        return true;
    }

    startAttack(kind) {
        const definition = ATTACKS[kind];
        if (!definition || this.attack || this.hurtTimer > 0 || this.recovery > 0) {
            return false;
        }
        if (definition.cost && this.focus < definition.cost) {
            this.game.flashMeter(this.role);
            this.game.showMessage("FOCUS LOW", "#7ce8ff", 30);
            return false;
        }

        this.focus = clamp(this.focus - (definition.cost || 0), 0, this.maxFocus);
        this.attack = {
            ...definition,
            timer: 0,
            connected: false
        };
        this.recovery = definition.total + definition.recovery;
        this.blocking = false;
        this.blockingIntent = false;
        this.afterimageCooldown = 0;
        return true;
    }

    canBlock(attacker) {
        const attackerDirection = attacker.centerX >= this.centerX ? 1 : -1;
        return this.blocking && this.grounded && this.hurtTimer <= 0 && this.facing === attackerDirection;
    }

    getHitbox() {
        if (!this.attack) {
            return null;
        }
        if (this.attack.timer < this.attack.activeStart || this.attack.timer > this.attack.activeEnd) {
            return null;
        }

        const hitboxX = this.facing === 1
            ? this.x + this.width - 8
            : this.x - this.attack.range + 8;

        return {
            x: hitboxX,
            y: this.y + this.attack.offsetY,
            width: this.attack.range,
            height: this.attack.height
        };
    }

    takeHit(attack, attacker) {
        const attackDirection = attacker.centerX >= this.centerX ? 1 : -1;
        if (this.canBlock(attacker)) {
            this.health = clamp(this.health - attack.blockDamage, 0, this.maxHealth);
            this.blockFlash = 10;
            this.vx += attackDirection * attack.push * 0.34;
            this.gainFocus(attack.focusOnBlock);
            attacker.gainFocus(attack.focusToAttackerOnBlock);
            this.game.spawnBlockBurst(this.centerX, this.y + 62, this.accent);
            this.game.shake = Math.max(this.game.shake, attack.shake * 0.45);
            return "blocked";
        }

        this.health = clamp(this.health - attack.damage, 0, this.maxHealth);
        this.hurtTimer = attack.stun;
        this.hitFlash = 12;
        this.vx = attackDirection * attack.push;
        this.vy = attack.launch;
        this.blocking = false;
        this.blockingIntent = false;
        this.gainFocus(attack.focusOnTaken);
        attacker.gainFocus(attack.focusOnHit);
        this.game.spawnHitBurst(this.centerX, this.y + 52, attack.sparkColor);
        this.game.hitStop = Math.max(this.game.hitStop, attack.hitStop);
        this.game.shake = Math.max(this.game.shake, attack.shake);
        return "hit";
    }

    update(dt, opponent) {
        this.facing = opponent.centerX >= this.centerX ? 1 : -1;

        this.hurtTimer = Math.max(0, this.hurtTimer - dt);
        this.hitFlash = Math.max(0, this.hitFlash - dt);
        this.blockFlash = Math.max(0, this.blockFlash - dt);
        this.recovery = Math.max(0, this.recovery - dt);

        if (this.attack) {
            this.attack.timer += dt;
            if (this.attack.timer < this.attack.lungeFrames) {
                this.vx += this.facing * this.attack.lunge * dt;
            }
            if (this.attack.timer >= this.attack.total) {
                this.attack = null;
            }
        }

        this.blocking = this.blockingIntent && !this.attack && this.hurtTimer <= 0 && this.grounded;

        const pace = this.speed * this.speedMultiplier * (this.blocking ? 0.42 : 1);
        const targetVelocity = this.moveIntent * pace;
        const blend = this.hurtTimer > 0 ? 0.12 : 0.2;
        this.vx = lerp(this.vx, targetVelocity, 1 - Math.pow(1 - blend, dt));
        if (Math.abs(this.moveIntent) < 0.05 && !this.attack) {
            this.vx *= Math.pow(0.76, dt);
        }

        this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.y >= WORLD.floorY - this.height) {
            if (this.vy > 1.8) {
                this.game.spawnDust(this.centerX, WORLD.floorY - 4, 10, this.accent);
            }
            this.y = WORLD.floorY - this.height;
            this.vy = 0;
            this.airJumpsRemaining = this.maxAirJumps;
        }

        if (Math.abs(this.vx) > 0.8 && this.grounded && this.game.frameCount % 6 === 0) {
            this.game.spawnDust(this.centerX - this.facing * 10, WORLD.floorY - 2, 2, hexToRgba(this.accent, 0.42));
        }

        this.x = clamp(this.x, 24, WORLD.width - this.width - 24);
        this.gainFocus(this.focusRegen * dt);

        this.afterimageCooldown -= dt;
        const shouldTrail = Math.abs(this.vx) > 6.4 || (this.attack && this.attack.key === "heavy");
        if (shouldTrail && this.afterimageCooldown <= 0) {
            this.game.spawnAfterimage(this);
            this.afterimageCooldown = 3;
        }
    }

    getSpriteFrameIndex() {
        if (this.role === "player") {
            if (this.attack) {
                return this.attack.key === "heavy" ? 7 : 6;
            }
            if (this.blocking || this.hurtTimer > 0) {
                return 5;
            }
            if (!this.grounded) {
                return 4;
            }
            if (Math.abs(this.vx) > 0.9) {
                return this.game.frameCount % 16 < 8 ? 2 : 3;
            }
            return this.game.frameCount % 44 < 22 ? 0 : 1;
        }

        if (this.attack) {
            return this.attack.timer >= this.attack.activeStart ? 2 : 1;
        }
        if (this.blocking || this.hurtTimer > 0) {
            return 3;
        }
        if (Math.abs(this.vx) > 0.9) {
            return 1;
        }
        return 0;
    }

    drawGeneratedSprite(ctx, centerX, feetY, idleBob) {
        const frames = this.role === "player" && this.attack?.key === "light"
            ? art.fighters.playerLight
            : this.role === "player"
            ? art.fighters.player
            : art.fighters.enemies[this.game.stageIndex] || art.fighters.enemies[0];
        const lightFrameIndex = this.attack?.key === "light"
            ? clamp(Math.floor((this.attack.timer / this.attack.total) * frames.length), 0, frames.length - 1)
            : null;
        const frame = frames && frames[lightFrameIndex ?? this.getSpriteFrameIndex()];
        if (!imageReady(frame)) {
            return false;
        }

        ctx.save();
        ctx.translate(centerX, feetY + idleBob);
        if (this.facing === -1) {
            ctx.scale(-1, 1);
        }

        ctx.fillStyle = hexToRgba("#000000", 0.4);
        ctx.beginPath();
        ctx.ellipse(0, 3, 58, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        const auraAlpha = this.blocking ? 0.34 : this.attack && this.attack.key === "heavy" ? 0.3 : 0.14;
        const aura = ctx.createRadialGradient(8, -78, 10, 8, -78, 82);
        aura.addColorStop(0, hexToRgba(this.accent, auraAlpha));
        aura.addColorStop(1, hexToRgba(this.accent, 0));
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(8, -76, 64, 88, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.attack && this.attack.key === "heavy" && this.attack.timer >= 8) {
            ctx.strokeStyle = hexToRgba(this.accent, 0.42);
            ctx.lineWidth = 18;
            ctx.beginPath();
            ctx.arc(32, -78, 72, -0.76, 0.78);
            ctx.stroke();
            ctx.strokeStyle = hexToRgba("#ffffff", 0.5);
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(38, -78, 78, -0.62, 0.52);
            ctx.stroke();
        }

        if (this.blocking) {
            ctx.fillStyle = hexToRgba("#dff4ff", 0.17);
            ctx.beginPath();
            ctx.ellipse(18, -76, 38, 62, 0, -1.05, 1.05);
            ctx.fill();
            ctx.strokeStyle = this.blockFlash > 0 ? "#ffffff" : hexToRgba(this.accent, 0.78);
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(22, -76, 48, -1.08, 1.08);
            ctx.stroke();
        }

        ctx.globalAlpha = this.hitFlash > 0 ? 0.86 : 1;
        const stageScale = this.role === "enemy" && this.game.stageIndex >= 2 ? 1.08 : 1;
        const drawWidth = (this.role === "enemy" ? 198 : 204) * stageScale;
        const drawHeight = (this.role === "enemy" ? 198 : 204) * stageScale;
        ctx.drawImage(frame, -drawWidth / 2, -drawHeight + 9, drawWidth, drawHeight);

        if (this.hitFlash > 0) {
            ctx.globalCompositeOperation = "source-atop";
            ctx.fillStyle = hexToRgba("#ffffff", 0.28);
            ctx.fillRect(-drawWidth / 2, -drawHeight + 9, drawWidth, drawHeight);
            ctx.globalCompositeOperation = "source-over";
        }

        ctx.restore();
        return true;
    }

    draw(ctx) {
        const centerX = this.x + this.width / 2;
        const feetY = this.y + this.height;
        const speedSwing = Math.sin(this.game.frameCount / 6 + this.x * 0.01);
        const armSwing = Math.sin(this.game.frameCount / 5 + this.y * 0.01);
        const movement = clamp(Math.abs(this.vx) / 6.2, 0, 1);
        const legOffset = movement * 18 * speedSwing;
        const idleBob = Math.sin(this.game.frameCount / 18 + centerX * 0.01) * 2.2;
        const isEnemy = this.role === "enemy";
        const hurtGlow = this.hitFlash > 0 ? "#ffffff" : this.baseColor;
        const auraAlpha = this.blocking ? 0.32 : this.attack && this.attack.key === "heavy" ? 0.28 : 0.14;

        if (this.drawGeneratedSprite(ctx, centerX, feetY, idleBob)) {
            return;
        }

        ctx.save();
        ctx.translate(centerX, feetY + idleBob);
        if (this.facing === -1) {
            ctx.scale(-1, 1);
        }

        ctx.fillStyle = hexToRgba("#000000", 0.38);
        ctx.beginPath();
        ctx.ellipse(0, 3, 52, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        const aura = ctx.createRadialGradient(10, -72, 10, 10, -72, 76);
        aura.addColorStop(0, hexToRgba(this.accent, auraAlpha));
        aura.addColorStop(1, hexToRgba(this.accent, 0));
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(8, -70, 54, 78, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.attack && this.attack.key === "heavy" && this.attack.timer >= 8) {
            ctx.strokeStyle = hexToRgba(this.accent, 0.42);
            ctx.lineWidth = 20;
            ctx.beginPath();
            ctx.arc(28, -68, 62, -0.78, 0.76);
            ctx.stroke();
            ctx.strokeStyle = hexToRgba("#ffffff", 0.45);
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(34, -68, 68, -0.62, 0.54);
            ctx.stroke();
        }

        if (this.blocking) {
            ctx.fillStyle = hexToRgba("#dff4ff", 0.18);
            ctx.beginPath();
            ctx.ellipse(18, -70, 34, 58, 0, -1.05, 1.05);
            ctx.fill();
            ctx.strokeStyle = this.blockFlash > 0 ? "#ffffff" : hexToRgba(this.accent, 0.78);
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(20, -70, 44, -1.08, 1.08);
            ctx.stroke();
        }

        ctx.fillStyle = hexToRgba("#02050b", 0.76);
        ctx.beginPath();
        ctx.moveTo(-14, -116);
        ctx.lineTo(20, -112);
        ctx.lineTo(34, -62);
        ctx.lineTo(14, -8);
        ctx.lineTo(-30, -7);
        ctx.lineTo(-26, -72);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = hexToRgba(this.baseColor, isEnemy ? 0.5 : 0.42);
        ctx.beginPath();
        ctx.moveTo(-8, -112);
        ctx.lineTo(18, -108);
        ctx.lineTo(24, -70);
        ctx.lineTo(4, -28);
        ctx.lineTo(-18, -30);
        ctx.lineTo(-18, -78);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = hurtGlow;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.fillStyle = hexToRgba("#060912", 0.94);
        ctx.beginPath();
        ctx.arc(0, -124, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, -124, 18, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -108);
        ctx.lineTo(0, -42);
        ctx.lineTo(18, -6);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -88);
        if (this.attack) {
            const reach = this.attack.key === "heavy" ? 64 : 52;
            ctx.lineTo(reach - 16, -68);
            ctx.lineTo(reach, -54);
        } else if (this.blocking) {
            ctx.lineTo(24, -108);
            ctx.lineTo(28, -52);
        } else {
            ctx.lineTo(-18 + armSwing * 4, -58);
            ctx.moveTo(0, -88);
            ctx.lineTo(22 + armSwing * 6, -48);
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -42);
        ctx.lineTo(-18 - legOffset, 0);
        ctx.moveTo(0, -42);
        ctx.lineTo(20 + legOffset, 0);
        ctx.stroke();

        ctx.strokeStyle = this.blockFlash > 0 ? "#e0f7ff" : this.accent;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-8, -110);
        ctx.lineTo(26, -104);
        ctx.lineTo(12, -94);
        ctx.stroke();

        ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.accent;
        ctx.beginPath();
        ctx.arc(8, -128, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hexToRgba(this.accent, 0.82);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-18, -94);
        ctx.lineTo(12, -88);
        ctx.stroke();

        if (this.hurtTimer > 0) {
            ctx.strokeStyle = hexToRgba("#ffffff", 0.5);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-30, -142);
            ctx.lineTo(-18, -132);
            ctx.moveTo(24, -142);
            ctx.lineTo(12, -132);
            ctx.stroke();
        }

        ctx.restore();
    }
}

class Game {
    constructor() {
        this.frameCount = 0;
        this.hitStop = 0;
        this.shake = 0;
        this.afterimages = [];
        this.particles = [];
        this.messages = [];
        this.stageIndex = 0;
        this.stage = STAGES[0];
        this.screen = "start";
        this.lastTimestamp = 0;
        this.roundFrames = 0;
        this.timeRemaining = this.stage.timeLimit;
        this.resultAction = "retry";
        this.windStrength = 0;
        this.flashMeters = { player: 0, enemy: 0 };
        this.cameraX = 200;
        this.targetCameraX = 200;
        this.phaseActive = false;
        this.phaseTriggered = false;
        this.phaseTimer = 0;
        this.phaseFlash = 0;

        this.input = {
            left: false,
            right: false,
            block: false
        };

        this.player = new Fighter(this, {
            role: "player",
            name: "You",
            title: "Circuit challenger",
            maxHealth: 108,
            baseColor: "#78e6ff",
            accent: "#f4bf56",
            focusRegen: 0.09,
            speed: 5.25,
            jump: 17.5,
            airJumps: 1,
            x: 300,
            startFocus: 0
        });

        this.enemy = new Fighter(this, {
            role: "enemy",
            name: this.stage.enemyName,
            title: this.stage.enemyTitle,
            maxHealth: this.stage.enemyStats.health,
            baseColor: "#ff7b7b",
            accent: this.stage.colors.glow,
            focusRegen: this.stage.enemyStats.focusRegen,
            speed: this.stage.enemyStats.speed,
            jump: this.stage.enemyStats.jump,
            x: 1260,
            startFocus: 0
        });

        this.bindEvents();
        this.refreshStaticText();
        this.loadStage(0, true);
        requestAnimationFrame((timestamp) => this.loop(timestamp));
    }

    bindEvents() {
        ui.startButton.addEventListener("click", () => this.startRun());
        ui.continueButton.addEventListener("click", () => this.advanceFromResult());

        window.addEventListener("keydown", (event) => {
            const key = event.key;
            if (["ArrowLeft", "ArrowRight", "ArrowUp", " ", "Shift", "Enter"].includes(key)) {
                event.preventDefault();
            }

            if (this.screen !== "fight") {
                if ((key === "Enter" || key === " ") && this.screen === "start") {
                    this.startRun();
                } else if ((key === "Enter" || key === " ") && this.screen === "result") {
                    this.advanceFromResult();
                }
                return;
            }

            if (key === "a" || key === "A" || key === "ArrowLeft") {
                this.input.left = true;
            }
            if (key === "d" || key === "D" || key === "ArrowRight") {
                this.input.right = true;
            }
            if (key === "Shift" || key === "s" || key === "S") {
                this.input.block = true;
            }
            if (key === "w" || key === "W" || key === "ArrowUp") {
                this.player.jump();
            }
            if (key === " " || key === "j" || key === "J") {
                this.player.startAttack("light");
            }
            if (key === "k" || key === "K" || key === "Enter") {
                this.player.startAttack("heavy");
            }
        });

        window.addEventListener("keyup", (event) => {
            const key = event.key;
            if (key === "a" || key === "A" || key === "ArrowLeft") {
                this.input.left = false;
            }
            if (key === "d" || key === "D" || key === "ArrowRight") {
                this.input.right = false;
            }
            if (key === "Shift" || key === "s" || key === "S") {
                this.input.block = false;
            }
        });

        const holdBinding = (id, onStart, onEnd) => {
            const element = document.getElementById(id);
            const start = (event) => {
                event.preventDefault();
                element.classList.add("active");
                onStart();
            };
            const end = (event) => {
                event.preventDefault();
                element.classList.remove("active");
                onEnd();
            };

            element.addEventListener("pointerdown", start);
            element.addEventListener("pointerup", end);
            element.addEventListener("pointercancel", end);
            element.addEventListener("pointerleave", end);
        };

        holdBinding("btn-left", () => { this.input.left = true; }, () => { this.input.left = false; });
        holdBinding("btn-right", () => { this.input.right = true; }, () => { this.input.right = false; });
        holdBinding("btn-block", () => { this.input.block = true; }, () => { this.input.block = false; });

        const tapBinding = (id, action) => {
            const element = document.getElementById(id);
            element.addEventListener("pointerdown", (event) => {
                event.preventDefault();
                element.classList.add("active");
                action();
            });
            const release = (event) => {
                event.preventDefault();
                element.classList.remove("active");
            };
            element.addEventListener("pointerup", release);
            element.addEventListener("pointercancel", release);
            element.addEventListener("pointerleave", release);
        };

        tapBinding("btn-jump", () => this.screen === "fight" && this.player.jump());
        tapBinding("btn-light", () => this.screen === "fight" && this.player.startAttack("light"));
        tapBinding("btn-heavy", () => this.screen === "fight" && this.player.startAttack("heavy"));
    }

    refreshStaticText() {
        ui.playerName.textContent = this.player.name;
    }

    startRun() {
        this.stageIndex = 0;
        this.loadStage(0, false);
        ui.startScreen.classList.add("hidden");
        ui.endScreen.classList.add("hidden");
        this.showMessage("FIGHT", "#f4bf56", 42);
    }

    loadStage(index, preview) {
        this.stageIndex = index;
        this.stage = STAGES[index];
        this.roundFrames = 0;
        this.timeRemaining = this.stage.timeLimit;
        this.hitStop = 0;
        this.shake = 0;
        this.windStrength = 0;
        this.phaseActive = false;
        this.phaseTriggered = false;
        this.phaseTimer = 0;
        this.phaseFlash = 0;
        this.afterimages.length = 0;
        this.particles.length = 0;
        this.messages.length = 0;
        this.flashMeters.player = 0;
        this.flashMeters.enemy = 0;
        this.input.left = false;
        this.input.right = false;
        this.input.block = false;

        const startingFocus = this.stage.effect === "eclipse" ? 40 : 0;

        this.player.reset({
            role: "player",
            name: "You",
            title: "Circuit challenger",
            maxHealth: 108,
            baseColor: "#78e6ff",
            accent: "#f4bf56",
            focusRegen: this.stage.effect === "surge" ? 0.11 : 0.09,
            speed: 5.25,
            jump: 17.5,
            airJumps: 1,
            x: 300,
            startFocus: startingFocus
        });

        this.enemy.reset({
            role: "enemy",
            name: this.stage.enemyName,
            title: this.stage.enemyTitle,
            maxHealth: this.stage.enemyStats.health,
            baseColor: "#ff7b7b",
            accent: this.stage.colors.glow,
            focusRegen: this.stage.enemyStats.focusRegen,
            speed: this.stage.enemyStats.speed,
            jump: this.stage.enemyStats.jump,
            x: 1260,
            startFocus: startingFocus
        });

        this.targetCameraX = this.getTargetCameraX();
        this.cameraX = this.targetCameraX;

        ui.enemyName.textContent = this.enemy.name;
        ui.stageProgress.textContent = `Round ${this.stageIndex + 1} / ${STAGES.length}`;
        ui.modifierChip.textContent = this.stage.descriptor;
        ui.stageName.textContent = this.stage.arena;
        ui.stageModifier.textContent = this.stage.descriptor;
        ui.stageDescription.textContent = this.stage.description;

        this.screen = preview ? "start" : "fight";
        this.resultAction = "retry";
        this.updateHud();
        if (!preview) {
            this.showMessage(`ROUND ${this.stageIndex + 1}`, "#f4bf56", 36);
        }
    }

    advanceFromResult() {
        if (this.resultAction === "next") {
            this.loadStage(this.stageIndex + 1, false);
            ui.endScreen.classList.add("hidden");
            this.showMessage(`ROUND ${this.stageIndex + 1}`, "#f4bf56", 32);
            return;
        }

        if (this.resultAction === "restart") {
            this.startRun();
            return;
        }

        this.loadStage(this.stageIndex, false);
        ui.endScreen.classList.add("hidden");
        this.showMessage("REMATCH", "#f4bf56", 32);
    }

    flashMeter(role) {
        this.flashMeters[role] = 18;
    }

    getTargetCameraX() {
        const midpoint = (this.player.centerX + this.enemy.centerX) / 2;
        return clamp(midpoint - VIEW.width / 2, 0, WORLD.width - VIEW.width);
    }

    updateCamera(dt) {
        this.targetCameraX = this.getTargetCameraX();
        this.cameraX = lerp(this.cameraX, this.targetCameraX, 1 - Math.pow(0.88, dt));
    }

    loop(timestamp) {
        if (!this.lastTimestamp) {
            this.lastTimestamp = timestamp;
        }

        const dt = clamp((timestamp - this.lastTimestamp) / 16.6667, 0.4, 2.2);
        this.lastTimestamp = timestamp;
        this.frameCount += 1;

        if (this.screen === "fight") {
            if (this.hitStop > 0) {
                this.hitStop = Math.max(0, this.hitStop - dt);
            } else {
                this.update(dt);
            }
        }

        this.updateCamera(dt);
        this.updateParticles(dt);
        this.updateMessages(dt);
        this.draw();
        requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
    }

    update(dt) {
        this.roundFrames += dt;
        this.timeRemaining = clamp(this.stage.timeLimit - this.roundFrames / 60, 0, this.stage.timeLimit);

        this.updatePhaseShift(dt);
        this.applyStageEffects(dt);
        this.updatePlayerInput();
        this.updateEnemyAI(dt);

        this.player.update(dt, this.enemy);
        this.enemy.update(dt, this.player);

        this.player.vx += this.windStrength * dt;
        this.enemy.vx += this.windStrength * dt * 0.75;

        this.resolveOverlap();
        this.resolveAttacks(this.player, this.enemy);
        this.resolveAttacks(this.enemy, this.player);
        this.updateHud();

        if (this.player.health <= 0 || this.enemy.health <= 0 || this.timeRemaining <= 0) {
            this.finishRound();
        }
    }

    updatePhaseShift(dt) {
        if (!this.stage.phase) {
            return;
        }

        if (this.phaseActive) {
            this.phaseTimer += dt;
            this.phaseFlash = Math.max(0, this.phaseFlash - dt);
            return;
        }

        if (this.phaseTriggered) {
            return;
        }

        const timeRatio = this.timeRemaining / this.stage.timeLimit;
        const enemyRatio = this.enemy.health / this.enemy.maxHealth;
        const shouldShift = timeRatio <= 0.52 || enemyRatio <= 0.58;
        if (!shouldShift) {
            return;
        }

        this.phaseTriggered = true;
        this.phaseActive = true;
        this.phaseTimer = 0;
        this.phaseFlash = 72;
        this.shake = Math.max(this.shake, 14);
        this.hitStop = Math.max(this.hitStop, 5);
        this.showMessage(this.stage.phase.cue, this.stage.phase.color, 54);
        ui.modifierChip.textContent = this.stage.phase.name;
        ui.stageModifier.textContent = this.stage.phase.name;
        ui.stageDescription.textContent = this.stage.phase.description;
        this.spawnPhaseBurst();
    }

    spawnPhaseBurst() {
        if (!this.stage.phase) {
            return;
        }

        const color = this.stage.phase.color;
        this.spawnSparkRing(WORLD.width / 2, WORLD.floorY - 38, color, 2.4);
        this.spawnSparkRing(this.player.centerX, this.player.y + 62, this.player.accent, 1.5);
        this.spawnSparkRing(this.enemy.centerX, this.enemy.y + 62, this.enemy.accent, 1.5);
        for (let i = 0; i < 18; i += 1) {
            this.spawnParticle({
                x: random(120, WORLD.width - 120),
                y: random(80, WORLD.floorY - 40),
                vx: random(-1.4, 1.4),
                vy: random(-0.8, 1.2),
                size: random(3, 8),
                color: hexToRgba(color, 0.72),
                life: random(24, 44),
                ribbon: false
            });
        }
    }

    applyStageEffects(dt) {
        this.player.speedMultiplier = 1;
        this.enemy.speedMultiplier = 1;
        this.player.focusRegen = this.stage.effect === "surge" ? 0.11 : 0.09;
        this.enemy.focusRegen = this.stage.enemyStats.focusRegen;
        this.windStrength = 0;
        const phaseBoost = this.phaseActive ? 1 : 0;

        if (this.phaseActive) {
            this.player.focusRegen += 0.025;
            this.enemy.focusRegen += 0.03;
        }

        if (this.stage.effect === "gust") {
            const wave = Math.sin(this.roundFrames / 28);
            const threshold = this.phaseActive ? 0.52 : 0.72;
            const force = this.phaseActive ? 0.14 : 0.08;
            if (Math.abs(wave) > threshold) {
                this.windStrength = wave * force;
                if (this.frameCount % (this.phaseActive ? 3 : 5) === 0) {
                    this.spawnWindRibbon(random(160, WORLD.width - 160), random(120, 360), this.stage.colors.mist);
                }
            }
        }

        if (this.stage.effect === "rage" && (this.enemy.health <= this.enemy.maxHealth * 0.5 || this.phaseActive)) {
            this.enemy.speedMultiplier = this.phaseActive ? 1.26 : 1.18;
            this.enemy.focusRegen = this.phaseActive ? 0.18 : 0.16;
            if (this.frameCount % (this.phaseActive ? 6 : 9) === 0) {
                this.spawnSparkRing(this.enemy.centerX, this.enemy.y + 54, this.stage.colors.glow, 1.5);
            }
        }

        if (this.stage.effect === "eclipse" && (this.player.health < 34 || this.enemy.health < 34 || this.phaseActive)) {
            this.player.speedMultiplier = this.phaseActive ? 1.12 : 1.08;
            this.enemy.speedMultiplier = this.phaseActive ? 1.12 : 1.08;
            this.player.focusRegen = this.phaseActive ? 0.17 : 0.14;
            this.enemy.focusRegen = this.phaseActive ? 0.18 : 0.16;
            if (this.frameCount % (this.phaseActive ? 5 : 8) === 0) {
                this.spawnSparkRing(random(120, WORLD.width - 120), random(80, 320), this.stage.colors.glow, 1.2);
            }
        }

        if (this.phaseActive && this.stage.effect === "standard") {
            this.player.focusRegen += 0.035;
            this.enemy.focusRegen += 0.035;
            if (this.frameCount % 18 === 0) {
                this.spawnSparkRing(WORLD.width / 2 + random(-280, 280), WORLD.floorY - 12, this.stage.phase.color, 0.9);
            }
        }

        if (this.phaseActive && this.stage.effect === "surge") {
            this.player.focusRegen += 0.02;
            this.enemy.speedMultiplier = Math.max(this.enemy.speedMultiplier, 1.1);
            if (this.frameCount % 14 === 0) {
                const target = chance(0.5) ? this.player : this.enemy;
                this.spawnSparkRing(target.centerX, target.y + 46, this.stage.colors.lantern, 1);
            }
        }

        this.shake *= Math.pow(0.8, dt);
        this.shake = Math.max(this.shake, phaseBoost * Math.max(0, this.phaseFlash / 72) * 5);
        this.flashMeters.player = Math.max(0, this.flashMeters.player - dt);
        this.flashMeters.enemy = Math.max(0, this.flashMeters.enemy - dt);
    }

    updatePlayerInput() {
        const move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
        this.player.setMove(move);
        this.player.setBlocking(this.input.block);
    }

    updateEnemyAI(dt) {
        const stats = this.stage.enemyStats;
        const phasePressure = this.phaseActive ? 1.18 : 1;
        const dx = this.player.centerX - this.enemy.centerX;
        const distance = Math.abs(dx);
        const direction = Math.sign(dx) || 1;
        let move = 0;

        if (distance > stats.preferredRange + 18) {
            move = direction;
        } else if (distance < stats.preferredRange - 48) {
            move = -direction * 0.55;
        }

        if (this.player.attack && distance < 136 && chance(stats.blockChance * 0.05 * phasePressure, dt)) {
            this.enemy.setBlocking(true);
        } else {
            this.enemy.setBlocking(false);
        }

        this.enemy.setMove(move);

        if (!this.enemy.attack && this.enemy.recovery <= 0 && this.enemy.hurtTimer <= 0) {
            if (chance(stats.jumpChance * phasePressure, dt) && this.enemy.grounded) {
                this.enemy.jump();
            }

            if (distance < stats.preferredRange + 24 && chance(stats.aggression * 0.045 * phasePressure, dt)) {
                const heavyAllowed = this.enemy.focus >= (ATTACKS.heavy.cost || 0) && distance < stats.preferredRange + 10;
                const heavyChosen = heavyAllowed && chance(stats.heavyChance * phasePressure, dt);
                this.enemy.startAttack(heavyChosen ? "heavy" : "light");
            }
        }
    }

    resolveOverlap() {
        const overlap = (this.player.x + this.player.width) - this.enemy.x;
        if (overlap > 0) {
            const push = overlap / 2;
            this.player.x -= push;
            this.enemy.x += push;
            this.player.x = clamp(this.player.x, 24, WORLD.width - this.player.width - 24);
            this.enemy.x = clamp(this.enemy.x, 24, WORLD.width - this.enemy.width - 24);
        }
    }

    resolveAttacks(attacker, defender) {
        if (!attacker.attack || attacker.attack.connected) {
            return;
        }

        const hitbox = attacker.getHitbox();
        if (!hitbox) {
            return;
        }

        const intersects = (
            hitbox.x < defender.x + defender.width &&
            hitbox.x + hitbox.width > defender.x &&
            hitbox.y < defender.y + defender.height &&
            hitbox.y + hitbox.height > defender.y
        );

        if (!intersects) {
            return;
        }

        attacker.attack.connected = true;
        const outcome = defender.takeHit(attacker.attack, attacker);

        if (outcome === "hit") {
            if (this.stage.effect === "surge") {
                attacker.gainFocus(8);
                this.spawnSparkRing(defender.centerX, defender.y + 46, this.stage.colors.lantern, 1.2);
            }
            if (attacker.attack.key === "heavy") {
                this.showMessage("BURST", attacker.accent, 18);
                this.spawnSpriteEffect("burst", defender.centerX, defender.y + 72, attacker.facing, 1.35);
            }
        } else {
            this.showMessage("GUARD", "#d9f2ff", 12);
        }
    }

    finishRound() {
        if (this.screen !== "fight") {
            return;
        }

        this.screen = "result";
        ui.endScreen.classList.remove("hidden");

        const playerWon = this.enemy.health <= 0 || (this.timeRemaining <= 0 && this.player.health > this.enemy.health);
        const tie = this.timeRemaining <= 0 && this.player.health === this.enemy.health;

        if (tie) {
            ui.endKicker.textContent = "Deadlock";
            ui.endTitle.textContent = "Tie";
            ui.endSubtitle.textContent = "Neither duelist broke the other. Run it back with cleaner meter use.";
            ui.continueButton.textContent = "Retry Fight";
            this.resultAction = "retry";
            return;
        }

        if (playerWon) {
            const finalFight = this.stageIndex === STAGES.length - 1;
            ui.endKicker.textContent = finalFight ? "Circuit Cleared" : "Victory";
            ui.endTitle.textContent = finalFight ? "You Reign" : "Advance";
            ui.endSubtitle.textContent = finalFight
                ? "The Night Throne falls. You ruled the circuit by controlling pace, meter, and the final eclipse."
                : `Next up: ${STAGES[this.stageIndex + 1].enemyName}. Spend heavy bursts sooner when the modifier favors momentum.`;
            ui.continueButton.textContent = finalFight ? "Run Again" : "Next Rival";
            this.resultAction = finalFight ? "restart" : "next";
            return;
        }

        ui.endKicker.textContent = "Defeat";
        ui.endTitle.textContent = "Fallen";
        ui.endSubtitle.textContent = `${this.enemy.name} held control of the pace. Use block to build focus, then cash it into Shadow Burst.`;
        ui.continueButton.textContent = "Retry Fight";
        this.resultAction = "retry";
    }

    updateHud() {
        ui.playerHealth.style.width = asPercent(this.player.health, this.player.maxHealth);
        ui.enemyHealth.style.width = asPercent(this.enemy.health, this.enemy.maxHealth);
        ui.playerFocus.style.width = asPercent(this.player.focus, this.player.maxFocus);
        ui.enemyFocus.style.width = asPercent(this.enemy.focus, this.enemy.maxFocus);
        ui.playerFocusValue.textContent = `${Math.round(this.player.focus)}%`;
        ui.enemyFocusValue.textContent = `${Math.round(this.enemy.focus)}%`;
        ui.timer.textContent = `${Math.ceil(this.timeRemaining)}`;

        ui.playerHealth.style.boxShadow = this.flashMeters.player > 0 ? "0 0 22px rgba(124, 232, 255, 0.45)" : "";
        ui.playerFocus.style.boxShadow = this.flashMeters.player > 0 ? "0 0 18px rgba(124, 232, 255, 0.6)" : "";
        ui.enemyHealth.style.boxShadow = this.flashMeters.enemy > 0 ? "0 0 22px rgba(255, 122, 122, 0.45)" : "";
        ui.enemyFocus.style.boxShadow = this.flashMeters.enemy > 0 ? "0 0 18px rgba(255, 122, 122, 0.6)" : "";
    }

    showMessage(text, color = "#f4bf56", frames = 24) {
        this.messages.push({ text, color, frames });
        const active = this.messages[0];
        if (!active) {
            return;
        }
        ui.messageBox.textContent = active.text;
        ui.messageBox.style.color = active.color;
        ui.messageBox.classList.add("active");
    }

    updateMessages(dt) {
        if (this.messages.length === 0) {
            ui.messageBox.classList.remove("active");
            return;
        }

        this.messages[0].frames -= dt;
        if (this.messages[0].frames <= 0) {
            this.messages.shift();
            if (this.messages[0]) {
                ui.messageBox.textContent = this.messages[0].text;
                ui.messageBox.style.color = this.messages[0].color;
            } else {
                ui.messageBox.classList.remove("active");
            }
        } else {
            ui.messageBox.textContent = this.messages[0].text;
            ui.messageBox.style.color = this.messages[0].color;
            ui.messageBox.classList.add("active");
        }
    }

    spawnAfterimage(fighter) {
        this.afterimages.push({
            x: fighter.x,
            y: fighter.y,
            width: fighter.width,
            height: fighter.height,
            facing: fighter.facing,
            color: fighter.baseColor,
            alpha: 0.22
        });
    }

    spawnParticle(particle) {
        this.particles.push(particle);
    }

    spawnSpriteEffect(kind, x, y, facing = 1, scale = 1) {
        const frames = art.fx[kind];
        if (!frames || !frames.some(imageReady)) {
            return;
        }

        const life = kind === "burst" ? 22 : 18;
        this.spawnParticle({
            x,
            y,
            vx: 0,
            vy: 0,
            size: kind === "burst" ? 160 * scale : 96 * scale,
            color: "#ffffff",
            life,
            maxLife: life,
            ribbon: false,
            spriteFrames: frames,
            facing
        });
    }

    spawnDust(x, y, count, color) {
        for (let i = 0; i < count; i += 1) {
            this.spawnParticle({
                x,
                y,
                vx: random(-2.4, 2.4),
                vy: random(-1.7, -0.2),
                size: random(5, 11),
                color,
                life: random(18, 28),
                ribbon: false
            });
        }
    }

    spawnHitBurst(x, y, color) {
        this.spawnSpriteEffect("hit", x, y, 1, 1.05);
        for (let i = 0; i < 16; i += 1) {
            this.spawnParticle({
                x,
                y,
                vx: random(-6, 6),
                vy: random(-4, 3),
                size: random(3, 7),
                color,
                life: random(16, 26),
                ribbon: false
            });
        }
    }

    spawnBlockBurst(x, y, color) {
        this.spawnSpriteEffect("block", x, y, 1, 1);
        for (let i = 0; i < 12; i += 1) {
            this.spawnParticle({
                x,
                y,
                vx: random(-4.2, 4.2),
                vy: random(-3.2, 1.6),
                size: random(4, 8),
                color: hexToRgba(color, 0.8),
                life: random(16, 22),
                ribbon: false
            });
        }
    }

    spawnSparkRing(x, y, color, spread = 1) {
        for (let i = 0; i < 10; i += 1) {
            const angle = (Math.PI * 2 * i) / 10;
            this.spawnParticle({
                x,
                y,
                vx: Math.cos(angle) * random(1.2, 3.4) * spread,
                vy: Math.sin(angle) * random(1.2, 3.4) * spread,
                size: random(2, 5),
                color,
                life: random(14, 24),
                ribbon: false
            });
        }
    }

    spawnWindRibbon(x, y, color) {
        this.spawnParticle({
            x,
            y,
            vx: this.windStrength > 0 ? 6 : -6,
            vy: random(-0.4, 0.4),
            size: random(28, 42),
            color: hexToRgba(color, 0.28),
            life: random(10, 18),
            ribbon: true
        });
    }

    updateParticles(dt) {
        for (const ghost of this.afterimages) {
            ghost.alpha -= 0.018 * dt;
        }
        this.afterimages = this.afterimages.filter((ghost) => ghost.alpha > 0.02);

        for (const particle of this.particles) {
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
            particle.life -= dt;
            if (particle.spriteFrames) {
                continue;
            }
            particle.vx *= particle.ribbon ? 1 : 0.96;
            particle.vy = particle.ribbon ? particle.vy : particle.vy + 0.08 * dt;
        }

        this.particles = this.particles.filter((particle) => particle.life > 0);
    }

    drawMapLayer(image, parallax = 1) {
        if (!imageReady(image)) {
            return false;
        }

        const maxSourceX = Math.max(0, image.naturalWidth - VIEW.width);
        const sourceX = clamp(this.cameraX * parallax, 0, maxSourceX);
        ctx.drawImage(image, sourceX, 0, VIEW.width, VIEW.height, 0, 0, VIEW.width, VIEW.height);
        return true;
    }

    drawParallaxArena() {
        const colors = this.stage.colors;
        const layers = art.mapLayers;
        if (!imageReady(layers.sky) || !imageReady(layers.floor)) {
            return false;
        }

        this.drawMapLayer(layers.sky, 0.16);
        this.drawMapLayer(layers.back, 0.32);
        this.drawMapLayer(layers.mid, 0.58);
        this.drawMapLayer(layers.floor, 1);

        const stageTint = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
        stageTint.addColorStop(0, hexToRgba(colors.glow, 0.08));
        stageTint.addColorStop(0.52, hexToRgba(colors.skyBottom, 0.08));
        stageTint.addColorStop(1, hexToRgba(colors.lantern, 0.08));
        ctx.fillStyle = stageTint;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);

        const ringScreenX = WORLD.width / 2 - this.cameraX;
        const floorGlow = ctx.createRadialGradient(ringScreenX, WORLD.floorY + 40, 20, ringScreenX, WORLD.floorY + 40, 360);
        floorGlow.addColorStop(0, hexToRgba(colors.glow, 0.2));
        floorGlow.addColorStop(1, hexToRgba(colors.glow, 0));
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, WORLD.floorY - 130, VIEW.width, VIEW.height - WORLD.floorY + 130);

        for (let i = 0; i < 4; i += 1) {
            const y = 232 + i * 48;
            const drift = (this.frameCount * (0.14 + i * 0.045)) % 320;
            ctx.fillStyle = hexToRgba(colors.mist, 0.045 - i * 0.006);
            ctx.fillRect(-280 + drift - this.cameraX * 0.08, y, 560, 18);
            ctx.fillRect(470 + drift * 0.52 - this.cameraX * 0.05, y + 20, 430, 14);
            ctx.fillRect(1040 - drift * 0.35 - this.cameraX * 0.03, y + 8, 380, 13);
        }

        ctx.strokeStyle = hexToRgba(colors.glow, 0.34);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(ringScreenX, WORLD.floorY + 28, 230, 38, 0, 0, Math.PI * 2);
        ctx.stroke();

        this.drawPhaseArenaOverlay(ringScreenX);
        return true;
    }

    drawPhaseArenaOverlay(ringScreenX) {
        if (!this.stage.phase || (!this.phaseActive && this.phaseFlash <= 0)) {
            return;
        }

        const colors = this.stage.colors;
        const phaseColor = this.stage.phase.color;
        const flash = clamp(this.phaseFlash / 72, 0, 1);
        const pulseWave = pulse(520, this.stageIndex);
        const activeAlpha = this.phaseActive ? 0.12 + pulseWave * 0.08 : 0;

        ctx.save();
        ctx.globalCompositeOperation = "screen";

        const skyFlare = ctx.createRadialGradient(VIEW.width * 0.72, 130, 24, VIEW.width * 0.72, 130, 420);
        skyFlare.addColorStop(0, hexToRgba(phaseColor, 0.22 + flash * 0.28));
        skyFlare.addColorStop(0.48, hexToRgba(colors.glow, activeAlpha + flash * 0.12));
        skyFlare.addColorStop(1, hexToRgba(phaseColor, 0));
        ctx.fillStyle = skyFlare;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);

        const floorWave = ctx.createRadialGradient(ringScreenX, WORLD.floorY + 24, 40, ringScreenX, WORLD.floorY + 24, 520);
        floorWave.addColorStop(0, hexToRgba(phaseColor, 0.18 + flash * 0.2));
        floorWave.addColorStop(0.55, hexToRgba(colors.lantern, activeAlpha * 0.8));
        floorWave.addColorStop(1, hexToRgba(phaseColor, 0));
        ctx.fillStyle = floorWave;
        ctx.fillRect(0, WORLD.floorY - 190, VIEW.width, VIEW.height - WORLD.floorY + 190);

        ctx.lineWidth = 2 + flash * 4;
        ctx.strokeStyle = hexToRgba(phaseColor, 0.26 + flash * 0.38);
        for (let i = 0; i < 3; i += 1) {
            const radiusX = 250 + i * 80 + pulseWave * 26;
            const radiusY = 42 + i * 12;
            ctx.beginPath();
            ctx.ellipse(ringScreenX, WORLD.floorY + 30, radiusX, radiusY, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.stage.effect === "gust") {
            ctx.strokeStyle = hexToRgba(colors.mist, 0.22 + flash * 0.22);
            ctx.lineWidth = 8;
            for (let i = -2; i < 7; i += 1) {
                const y = 138 + i * 72 + ((this.frameCount * 3.4) % 72);
                ctx.beginPath();
                ctx.moveTo(-160, y);
                ctx.lineTo(VIEW.width + 120, y - 118);
                ctx.stroke();
            }
        } else if (this.stage.effect === "rage") {
            ctx.fillStyle = hexToRgba("#ff6b40", 0.18 + flash * 0.18);
            for (let i = 0; i < 28; i += 1) {
                const x = (i * 89 + this.frameCount * 1.8) % VIEW.width;
                const y = 130 + ((i * 47 + this.frameCount * 2.3) % 440);
                ctx.fillRect(x, y, 3 + (i % 3), 10 + (i % 5) * 3);
            }
        } else if (this.stage.effect === "eclipse") {
            ctx.strokeStyle = hexToRgba("#d7b8ff", 0.16 + flash * 0.2);
            ctx.lineWidth = 18;
            for (let i = 0; i < 4; i += 1) {
                const x = ((this.frameCount * 2.2) + i * 340) % (VIEW.width + 260) - 130;
                ctx.beginPath();
                ctx.arc(x, 250 + i * 42, 170, 0.18, Math.PI - 0.18);
                ctx.stroke();
            }
        } else if (this.stage.effect === "surge") {
            ctx.fillStyle = hexToRgba(colors.lantern, 0.09 + flash * 0.16);
            for (let i = 0; i < 5; i += 1) {
                const x = (i * 280 + this.frameCount * 0.9) % (VIEW.width + 180) - 90;
                ctx.fillRect(x, WORLD.floorY - 18, 110, 4);
                ctx.fillRect(x + 26, WORLD.floorY + 25, 150, 3);
            }
        }

        ctx.restore();

        if (flash > 0) {
            ctx.fillStyle = hexToRgba("#ffffff", flash * 0.16);
            ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        }
    }

    drawBackground() {
        const colors = this.stage.colors;
        if (this.drawParallaxArena()) {
            return;
        }

        if (imageReady(art.arena)) {
            ctx.drawImage(art.arena, 0, 0, VIEW.width, VIEW.height);

            const stageTint = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
            stageTint.addColorStop(0, hexToRgba(colors.glow, 0.08));
            stageTint.addColorStop(0.52, hexToRgba(colors.skyBottom, 0.08));
            stageTint.addColorStop(1, hexToRgba(colors.lantern, 0.08));
            ctx.fillStyle = stageTint;
            ctx.fillRect(0, 0, VIEW.width, VIEW.height);

            const floorGlow = ctx.createRadialGradient(WORLD.width / 2, WORLD.floorY + 40, 20, WORLD.width / 2, WORLD.floorY + 40, 360);
            floorGlow.addColorStop(0, hexToRgba(colors.glow, 0.2));
            floorGlow.addColorStop(1, hexToRgba(colors.glow, 0));
            ctx.fillStyle = floorGlow;
            ctx.fillRect(0, WORLD.floorY - 130, VIEW.width, VIEW.height - WORLD.floorY + 130);

            for (let i = 0; i < 3; i += 1) {
                const y = 240 + i * 52;
                const drift = (this.frameCount * (0.14 + i * 0.04)) % 260;
                ctx.fillStyle = hexToRgba(colors.mist, 0.04 - i * 0.006);
                ctx.fillRect(-240 + drift, y, 520, 18);
                ctx.fillRect(480 + drift * 0.52, y + 20, 410, 14);
                ctx.fillRect(990 - drift * 0.35, y + 8, 350, 13);
            }

            ctx.strokeStyle = hexToRgba(colors.glow, 0.34);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(WORLD.width / 2, WORLD.floorY + 28, 230, 38, 0, 0, Math.PI * 2);
            ctx.stroke();

            const vignette = ctx.createRadialGradient(VIEW.width / 2, 360, 280, VIEW.width / 2, 360, 820);
            vignette.addColorStop(0, hexToRgba("#000000", 0));
            vignette.addColorStop(1, hexToRgba("#000000", 0.36));
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, VIEW.width, VIEW.height);
            return;
        }

        const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
        sky.addColorStop(0, colors.skyTop);
        sky.addColorStop(0.58, colors.skyBottom);
        sky.addColorStop(1, "#05060b");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, WORLD.width, WORLD.height);

        for (let i = 0; i < 44; i += 1) {
            const x = (i * 97 + this.stageIndex * 43) % WORLD.width;
            const y = 34 + ((i * 53) % 210);
            const twinkle = 0.2 + pulse(900 + i * 11, i) * 0.38;
            ctx.fillStyle = hexToRgba(colors.mist, twinkle);
            ctx.fillRect(x, y, i % 5 === 0 ? 3 : 2, 2);
        }

        ctx.fillStyle = hexToRgba(colors.moon, 0.12);
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.76, 124, 126, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(colors.moon, 0.18);
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.76, 124, 104, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.moon;
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.76, 124, 88, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(colors.skyBottom, 0.2);
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.79, 96, 76, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(colors.mist, 0.08);
        ctx.fillRect(0, 256, WORLD.width, 160);

        for (let i = 0; i < 4; i += 1) {
            const y = 205 + i * 48;
            const drift = (this.frameCount * (0.18 + i * 0.05)) % 260;
            ctx.fillStyle = hexToRgba(colors.mist, 0.045 - i * 0.006);
            ctx.fillRect(-220 + drift, y, 520, 20);
            ctx.fillRect(420 + drift * 0.55, y + 22, 460, 16);
            ctx.fillRect(930 - drift * 0.4, y + 8, 390, 14);
        }

        for (let i = 0; i < 6; i += 1) {
            const baseX = 90 + i * 210;
            const peakY = 300 + (i % 2) * 36;
            ctx.fillStyle = hexToRgba("#0b101d", 0.82);
            ctx.beginPath();
            ctx.moveTo(baseX - 130, WORLD.floorY);
            ctx.lineTo(baseX, peakY);
            ctx.lineTo(baseX + 130, WORLD.floorY);
            ctx.closePath();
            ctx.fill();
        }

        ctx.strokeStyle = hexToRgba(colors.glow, 0.22);
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(WORLD.width / 2, 334, 212, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();
        ctx.strokeStyle = hexToRgba("#000000", 0.32);
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.arc(WORLD.width / 2, 334, 226, Math.PI * 1.03, Math.PI * 1.97);
        ctx.stroke();

        for (let i = 0; i < 5; i += 1) {
            const pillarX = 120 + i * 250;
            ctx.fillStyle = hexToRgba("#111726", 0.9);
            ctx.fillRect(pillarX, 220, 24, WORLD.floorY - 220);
            ctx.fillStyle = hexToRgba("#ffffff", 0.05);
            ctx.fillRect(pillarX + 4, 224, 4, WORLD.floorY - 230);
            ctx.fillStyle = hexToRgba(colors.lantern, 0.26);
            ctx.fillRect(pillarX - 14, 252, 52, 12);
            ctx.fillStyle = colors.lantern;
            ctx.beginPath();
            ctx.arc(pillarX + 12, 268, 10, 0, Math.PI * 2);
            ctx.fill();
            const lamp = ctx.createRadialGradient(pillarX + 12, 268, 4, pillarX + 12, 268, 74);
            lamp.addColorStop(0, hexToRgba(colors.lantern, 0.22));
            lamp.addColorStop(1, hexToRgba(colors.lantern, 0));
            ctx.fillStyle = lamp;
            ctx.beginPath();
            ctx.arc(pillarX + 12, 268, 74, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = colors.floor;
        ctx.fillRect(0, WORLD.floorY, WORLD.width, WORLD.height - WORLD.floorY);
        ctx.fillStyle = hexToRgba("#ffffff", 0.05);
        ctx.fillRect(0, WORLD.floorY, WORLD.width, 8);

        ctx.strokeStyle = hexToRgba("#000000", 0.22);
        ctx.lineWidth = 2;
        for (let i = -4; i < 14; i += 1) {
            const x = i * 110 + ((this.stageIndex * 37) % 90);
            ctx.beginPath();
            ctx.moveTo(x, WORLD.floorY);
            ctx.lineTo(x + 74, WORLD.height);
            ctx.stroke();
        }
        for (let i = 0; i < 4; i += 1) {
            const y = WORLD.floorY + 22 + i * 28;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(WORLD.width, y + i * 4);
            ctx.stroke();
        }

        ctx.strokeStyle = hexToRgba(colors.glow, 0.36);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(WORLD.width / 2, WORLD.floorY + 28, 230, 38, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = hexToRgba(colors.lantern, 0.22);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(WORLD.width / 2 - 170, WORLD.floorY + 28);
        ctx.lineTo(WORLD.width / 2 + 170, WORLD.floorY + 28);
        ctx.moveTo(WORLD.width / 2, WORLD.floorY - 6);
        ctx.lineTo(WORLD.width / 2, WORLD.floorY + 66);
        ctx.stroke();

        const floorGradient = ctx.createLinearGradient(0, WORLD.floorY, 0, WORLD.height);
        floorGradient.addColorStop(0, hexToRgba(colors.glow, 0.16));
        floorGradient.addColorStop(1, hexToRgba("#000000", 0));
        ctx.fillStyle = floorGradient;
        ctx.fillRect(0, WORLD.floorY, WORLD.width, WORLD.height - WORLD.floorY);

        const vignette = ctx.createRadialGradient(WORLD.width / 2, 360, 240, WORLD.width / 2, 360, 780);
        vignette.addColorStop(0, hexToRgba("#000000", 0));
        vignette.addColorStop(1, hexToRgba("#000000", 0.42));
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    }

    drawEffects() {
        for (const ghost of this.afterimages) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha;
            ctx.translate(ghost.x + ghost.width / 2, ghost.y + ghost.height);
            if (ghost.facing === -1) {
                ctx.scale(-1, 1);
            }
            ctx.fillStyle = hexToRgba(ghost.color, 0.3);
            ctx.beginPath();
            ctx.ellipse(4, -70, 36, 78, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = ghost.color;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(0, -124, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -108);
            ctx.lineTo(0, -42);
            ctx.lineTo(18, -6);
            ctx.stroke();
            ctx.restore();
        }

        for (const particle of this.particles) {
            const alpha = clamp(particle.life / 22, 0.08, 1);
            ctx.save();
            ctx.globalAlpha = alpha;

            if (particle.spriteFrames) {
                const progress = 1 - clamp(particle.life / particle.maxLife, 0, 1);
                const frameIndex = clamp(Math.floor(progress * particle.spriteFrames.length), 0, particle.spriteFrames.length - 1);
                const frame = particle.spriteFrames[frameIndex];
                if (imageReady(frame)) {
                    ctx.translate(particle.x, particle.y);
                    if (particle.facing === -1) {
                        ctx.scale(-1, 1);
                    }
                    ctx.drawImage(frame, -particle.size / 2, -particle.size / 2, particle.size, particle.size);
                }
                ctx.restore();
                continue;
            }

            ctx.fillStyle = particle.color;
            if (particle.ribbon) {
                ctx.translate(particle.x, particle.y);
                ctx.rotate(Math.sin((particle.x + this.frameCount) * 0.02) * 0.08);
                ctx.fillRect(0, 0, particle.size, 3);
            } else {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    drawForeground() {
        this.drawMapLayer(art.mapLayers.front, 1);

        if (this.stage.phase && (this.phaseActive || this.phaseFlash > 0)) {
            const flash = clamp(this.phaseFlash / 72, 0, 1);
            const sweep = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
            sweep.addColorStop(0, hexToRgba(this.stage.phase.color, 0.08 + flash * 0.12));
            sweep.addColorStop(0.5, hexToRgba("#000000", 0));
            sweep.addColorStop(1, hexToRgba(this.stage.colors.glow, 0.08 + flash * 0.1));
            ctx.fillStyle = sweep;
            ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        }

        const vignette = ctx.createRadialGradient(VIEW.width / 2, 360, 280, VIEW.width / 2, 360, 820);
        vignette.addColorStop(0, hexToRgba("#000000", 0));
        vignette.addColorStop(1, hexToRgba("#000000", this.phaseActive ? 0.3 : 0.38));
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    draw() {
        ctx.save();
        const shakeX = random(-this.shake, this.shake);
        const shakeY = random(-this.shake * 0.5, this.shake * 0.5);
        ctx.translate(shakeX, shakeY);

        this.drawBackground();
        ctx.save();
        ctx.translate(-this.cameraX, 0);
        this.drawEffects();
        this.player.draw(ctx);
        this.enemy.draw(ctx);
        ctx.restore();
        this.drawForeground();

        ctx.restore();
    }
}

const game = new Game();
window.game = game;
