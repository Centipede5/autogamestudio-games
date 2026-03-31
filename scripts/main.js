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
    width: 1280,
    height: 720,
    floorY: 620
};

canvas.width = WORLD.width;
canvas.height = WORLD.height;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (start, end, amount) => start + (end - start) * amount;
const random = (min, max) => Math.random() * (max - min) + min;
const chance = (probability, dt = 1) => Math.random() < probability * dt;
const asPercent = (value, max) => `${clamp((value / max) * 100, 0, 100)}%`;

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
        enemyName: "Ash Initiate",
        descriptor: "Open Court",
        description: "A measured opener. Land quick cuts to learn the cadence before the circuit escalates.",
        enemyTitle: "Shadow novice with balanced pacing.",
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
        if (!this.grounded || this.hurtTimer > 0) {
            return false;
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

    draw(ctx) {
        const centerX = this.x + this.width / 2;
        const feetY = this.y + this.height;
        const speedSwing = Math.sin(this.game.frameCount / 6 + this.x * 0.01);
        const armSwing = Math.sin(this.game.frameCount / 5 + this.y * 0.01);
        const movement = clamp(Math.abs(this.vx) / 6.2, 0, 1);
        const legOffset = movement * 18 * speedSwing;
        const idleBob = Math.sin(this.game.frameCount / 18 + centerX * 0.01) * 2.2;

        ctx.save();
        ctx.translate(centerX, feetY + idleBob);
        if (this.facing === -1) {
            ctx.scale(-1, 1);
        }

        ctx.fillStyle = hexToRgba("#000000", 0.32);
        ctx.beginPath();
        ctx.ellipse(0, 2, 42, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        if (this.attack && this.attack.key === "heavy" && this.attack.timer >= 8) {
            ctx.strokeStyle = hexToRgba(this.accent, 0.28);
            ctx.lineWidth = 16;
            ctx.beginPath();
            ctx.arc(22, -62, 48, -0.7, 0.8);
            ctx.stroke();
        }

        if (this.blocking) {
            ctx.fillStyle = hexToRgba("#dff4ff", 0.14);
            ctx.beginPath();
            ctx.arc(10, -62, 38, -0.9, 0.9);
            ctx.fill();
        }

        ctx.fillStyle = hexToRgba(this.baseColor, 0.3);
        ctx.beginPath();
        ctx.moveTo(-8, -120);
        ctx.lineTo(16, -116);
        ctx.lineTo(28, -72);
        ctx.lineTo(8, -14);
        ctx.lineTo(-28, -10);
        ctx.lineTo(-22, -78);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = this.hitFlash > 0 ? "#ffffff" : this.baseColor;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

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
            ctx.lineTo(38, -68);
            ctx.lineTo(54, -54);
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
            x: 220,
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
            x: 980,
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
            x: 220,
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
            x: 980,
            startFocus: startingFocus
        });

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

        this.updateParticles(dt);
        this.updateMessages(dt);
        this.draw();
        requestAnimationFrame((nextTimestamp) => this.loop(nextTimestamp));
    }

    update(dt) {
        this.roundFrames += dt;
        this.timeRemaining = clamp(this.stage.timeLimit - this.roundFrames / 60, 0, this.stage.timeLimit);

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

    applyStageEffects(dt) {
        this.player.speedMultiplier = 1;
        this.enemy.speedMultiplier = 1;
        this.player.focusRegen = this.stage.effect === "surge" ? 0.11 : 0.09;
        this.enemy.focusRegen = this.stage.enemyStats.focusRegen;
        this.windStrength = 0;

        if (this.stage.effect === "gust") {
            const wave = Math.sin(this.roundFrames / 28);
            if (Math.abs(wave) > 0.72) {
                this.windStrength = wave * 0.08;
                if (this.frameCount % 5 === 0) {
                    this.spawnWindRibbon(random(160, WORLD.width - 160), random(120, 360), this.stage.colors.mist);
                }
            }
        }

        if (this.stage.effect === "rage" && this.enemy.health <= this.enemy.maxHealth * 0.5) {
            this.enemy.speedMultiplier = 1.18;
            this.enemy.focusRegen = 0.16;
            if (this.frameCount % 9 === 0) {
                this.spawnSparkRing(this.enemy.centerX, this.enemy.y + 54, this.stage.colors.glow, 1.5);
            }
        }

        if (this.stage.effect === "eclipse" && (this.player.health < 34 || this.enemy.health < 34)) {
            this.player.speedMultiplier = 1.08;
            this.enemy.speedMultiplier = 1.08;
            this.player.focusRegen = 0.14;
            this.enemy.focusRegen = 0.16;
            if (this.frameCount % 8 === 0) {
                this.spawnSparkRing(random(120, WORLD.width - 120), random(80, 320), this.stage.colors.glow, 1.2);
            }
        }

        this.shake *= Math.pow(0.8, dt);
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
        const dx = this.player.centerX - this.enemy.centerX;
        const distance = Math.abs(dx);
        const direction = Math.sign(dx) || 1;
        let move = 0;

        if (distance > stats.preferredRange + 18) {
            move = direction;
        } else if (distance < stats.preferredRange - 48) {
            move = -direction * 0.55;
        }

        if (this.player.attack && distance < 136 && chance(stats.blockChance * 0.05, dt)) {
            this.enemy.setBlocking(true);
        } else {
            this.enemy.setBlocking(false);
        }

        this.enemy.setMove(move);

        if (!this.enemy.attack && this.enemy.recovery <= 0 && this.enemy.hurtTimer <= 0) {
            if (chance(stats.jumpChance, dt) && this.enemy.grounded) {
                this.enemy.jump();
            }

            if (distance < stats.preferredRange + 24 && chance(stats.aggression * 0.045, dt)) {
                const heavyAllowed = this.enemy.focus >= (ATTACKS.heavy.cost || 0) && distance < stats.preferredRange + 10;
                const heavyChosen = heavyAllowed && chance(stats.heavyChance, dt);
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
            particle.vx *= particle.ribbon ? 1 : 0.96;
            particle.vy = particle.ribbon ? particle.vy : particle.vy + 0.08 * dt;
        }

        this.particles = this.particles.filter((particle) => particle.life > 0);
    }

    drawBackground() {
        const colors = this.stage.colors;
        const sky = ctx.createLinearGradient(0, 0, 0, WORLD.height);
        sky.addColorStop(0, colors.skyTop);
        sky.addColorStop(0.58, colors.skyBottom);
        sky.addColorStop(1, "#05060b");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, WORLD.width, WORLD.height);

        ctx.fillStyle = hexToRgba(colors.moon, 0.13);
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.76, 124, 114, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = colors.moon;
        ctx.beginPath();
        ctx.arc(WORLD.width * 0.76, 124, 88, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(colors.mist, 0.08);
        ctx.fillRect(0, 256, WORLD.width, 160);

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

        for (let i = 0; i < 5; i += 1) {
            const pillarX = 120 + i * 250;
            ctx.fillStyle = hexToRgba("#111726", 0.9);
            ctx.fillRect(pillarX, 220, 24, WORLD.floorY - 220);
            ctx.fillStyle = hexToRgba(colors.lantern, 0.26);
            ctx.fillRect(pillarX - 14, 252, 52, 12);
            ctx.fillStyle = colors.lantern;
            ctx.beginPath();
            ctx.arc(pillarX + 12, 268, 10, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = colors.floor;
        ctx.fillRect(0, WORLD.floorY, WORLD.width, WORLD.height - WORLD.floorY);
        ctx.fillStyle = hexToRgba("#ffffff", 0.05);
        ctx.fillRect(0, WORLD.floorY, WORLD.width, 8);

        const floorGradient = ctx.createLinearGradient(0, WORLD.floorY, 0, WORLD.height);
        floorGradient.addColorStop(0, hexToRgba(colors.glow, 0.16));
        floorGradient.addColorStop(1, hexToRgba("#000000", 0));
        ctx.fillStyle = floorGradient;
        ctx.fillRect(0, WORLD.floorY, WORLD.width, WORLD.height - WORLD.floorY);
    }

    drawEffects() {
        for (const ghost of this.afterimages) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha;
            ctx.translate(ghost.x + ghost.width / 2, ghost.y + ghost.height);
            if (ghost.facing === -1) {
                ctx.scale(-1, 1);
            }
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
            ctx.fillStyle = particle.color;
            if (particle.ribbon) {
                ctx.fillRect(particle.x, particle.y, particle.size, 3);
            } else {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    draw() {
        ctx.save();
        const shakeX = random(-this.shake, this.shake);
        const shakeY = random(-this.shake * 0.5, this.shake * 0.5);
        ctx.translate(shakeX, shakeY);

        this.drawBackground();
        this.drawEffects();
        this.player.draw(ctx);
        this.enemy.draw(ctx);

        ctx.restore();
    }
}

const game = new Game();
window.game = game;
