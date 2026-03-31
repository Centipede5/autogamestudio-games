const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudRefs = {
    playerHB: document.getElementById("player-hb"),
    enemyHB: document.getElementById("enemy-hb"),
    playerEnergy: document.getElementById("player-energy"),
    enemyEnergy: document.getElementById("enemy-energy"),
    timer: document.getElementById("timer"),
    stageLabel: document.getElementById("stage-label"),
    playerStyle: document.getElementById("player-style"),
    enemyName: document.getElementById("enemy-name"),
    enemyStyle: document.getElementById("enemy-style"),
    roundTip: document.getElementById("round-tip"),
    progressDots: document.getElementById("progress-dots"),
    messageBox: document.getElementById("message-box"),
    startScreen: document.getElementById("start-screen"),
    endScreen: document.getElementById("end-screen"),
    startButton: document.getElementById("start-btn"),
    endButton: document.getElementById("end-btn"),
    endKicker: document.getElementById("end-kicker"),
    endTitle: document.getElementById("end-title"),
    endSubtitle: document.getElementById("end-subtitle"),
    endDetail: document.getElementById("end-detail")
};

const touchRefs = {
    left: document.getElementById("btn-left"),
    right: document.getElementById("btn-right"),
    up: document.getElementById("btn-up"),
    attack: document.getElementById("btn-attack"),
    block: document.getElementById("btn-block"),
    surge: document.getElementById("btn-surge")
};

const ARENA = {
    width: 1024,
    height: 576,
    floorY: 476,
    gravity: 0.92
};

const LIGHT_ATTACK = {
    key: "light",
    duration: 16,
    activeStart: 4,
    activeEnd: 10,
    range: 82,
    width: 92,
    height: 82,
    damage: 11,
    knockback: 8,
    launch: 5,
    color: "#ffd36f",
    energyGain: 14
};

const SURGE_ATTACK = {
    key: "surge",
    duration: 24,
    activeStart: 6,
    activeEnd: 16,
    range: 126,
    width: 136,
    height: 98,
    damage: 20,
    knockback: 13,
    launch: 7,
    color: "#7be8ff",
    energyCost: 45,
    energyGain: 0
};

const PLAYER_PROFILE = {
    name: "Player",
    style: "Shadow Vanguard",
    color: "#7be8ff",
    speed: 5.7,
    jump: 17.5,
    maxHealth: 128,
    scale: 1
};

const STAGES = [
    {
        arena: "Ash Dojo",
        foeName: "Ash Scout",
        foeStyle: "Patient opener",
        tip: "Stay close enough to threaten. Build meter with clean hits and do not spend Surge early.",
        accent: "#7be8ff",
        glow: "rgba(123, 232, 255, 0.42)",
        skyTop: "#091326",
        skyBottom: "#1d304f",
        sun: "#9ce8ff",
        floor: "#1c1f2c",
        haze: "#5e7aa8",
        weather: "dust",
        timeLimit: 75,
        enemy: {
            color: "#c2ccd9",
            speed: 4.2,
            jump: 15,
            maxHealth: 104,
            scale: 0.96,
            aggression: 0.54,
            blockChance: 0.16,
            jumpChance: 0.01,
            surgeChance: 0.02,
            preferredRange: 118,
            retreatHealthThreshold: 0.22
        }
    },
    {
        arena: "Neon Roof",
        foeName: "Rail Warden",
        foeStyle: "Pressure fighter",
        tip: "The warden chases fast. Make it whiff, then answer with one strike or a Surge punish.",
        accent: "#ff8d6d",
        glow: "rgba(255, 141, 109, 0.38)",
        skyTop: "#190d1a",
        skyBottom: "#45203d",
        sun: "#ffb76d",
        floor: "#261523",
        haze: "#8e4f5d",
        weather: "sparks",
        timeLimit: 72,
        enemy: {
            color: "#ff8d6d",
            speed: 5.3,
            jump: 16.5,
            maxHealth: 116,
            scale: 1,
            aggression: 0.78,
            blockChance: 0.12,
            jumpChance: 0.018,
            surgeChance: 0.06,
            preferredRange: 96,
            retreatHealthThreshold: 0.15
        }
    },
    {
        arena: "Moonwell Garden",
        foeName: "Mist Dancer",
        foeStyle: "Jump-and-counter",
        tip: "Mist Dancer wants you swinging at air. Block late, track the landing, and Surge through hesitation.",
        accent: "#92ffd8",
        glow: "rgba(146, 255, 216, 0.34)",
        skyTop: "#071d1d",
        skyBottom: "#19403e",
        sun: "#baf7d0",
        floor: "#14312e",
        haze: "#48756c",
        weather: "mist",
        timeLimit: 70,
        enemy: {
            color: "#92ffd8",
            speed: 4.8,
            jump: 18.5,
            maxHealth: 118,
            scale: 0.98,
            aggression: 0.66,
            blockChance: 0.24,
            jumpChance: 0.036,
            surgeChance: 0.08,
            preferredRange: 124,
            retreatHealthThreshold: 0.25
        }
    },
    {
        arena: "Forge Bridge",
        foeName: "Titan Breaker",
        foeStyle: "Heavy armor bruiser",
        tip: "Titan Breaker trades on purpose. Move more, keep your health lead, and only brawl after a block or jump read.",
        accent: "#ffbe55",
        glow: "rgba(255, 190, 85, 0.36)",
        skyTop: "#211109",
        skyBottom: "#5a2b12",
        sun: "#ffd486",
        floor: "#332014",
        haze: "#8d5c2d",
        weather: "embers",
        timeLimit: 68,
        enemy: {
            color: "#ffbe55",
            speed: 4.4,
            jump: 14.4,
            maxHealth: 140,
            scale: 1.12,
            aggression: 0.7,
            blockChance: 0.2,
            jumpChance: 0.008,
            surgeChance: 0.11,
            preferredRange: 108,
            retreatHealthThreshold: 0.12
        }
    },
    {
        arena: "Eclipse Gate",
        foeName: "Circuit Sovereign",
        foeStyle: "Adaptive finisher",
        tip: "The Sovereign spends Surge often. Preserve yours for swing turns, and perfect guard if you need space.",
        accent: "#f66f85",
        glow: "rgba(246, 111, 133, 0.36)",
        skyTop: "#110a19",
        skyBottom: "#301328",
        sun: "#fff0c6",
        floor: "#24131f",
        haze: "#77314f",
        weather: "eclipse",
        timeLimit: 66,
        enemy: {
            color: "#fff0c6",
            speed: 5.1,
            jump: 17.6,
            maxHealth: 132,
            scale: 1.04,
            aggression: 0.82,
            blockChance: 0.28,
            jumpChance: 0.022,
            surgeChance: 0.16,
            preferredRange: 114,
            retreatHealthThreshold: 0.18
        }
    }
];

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function overlaps(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

class Particle {
    constructor(options) {
        this.x = options.x;
        this.y = options.y;
        this.vx = options.vx;
        this.vy = options.vy;
        this.life = options.life;
        this.maxLife = options.life;
        this.radius = options.radius;
        this.color = options.color;
        this.kind = options.kind || "spark";
    }

    update(delta) {
        this.x += this.vx * delta;
        this.y += this.vy * delta;
        this.life -= delta;
        if (this.kind !== "mist") {
            this.vy += 0.14 * delta;
        }
        this.vx *= 0.992;
    }

    draw(context) {
        const alpha = clamp(this.life / this.maxLife, 0, 1);
        context.save();
        context.globalAlpha = alpha;
        if (this.kind === "mist") {
            const gradient = context.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius * 3);
            gradient.addColorStop(0, this.color);
            gradient.addColorStop(1, "rgba(255,255,255,0)");
            context.fillStyle = gradient;
            context.beginPath();
            context.arc(this.x, this.y, this.radius * 3, 0, Math.PI * 2);
            context.fill();
        } else {
            context.fillStyle = this.color;
            context.beginPath();
            context.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            context.fill();
        }
        context.restore();
    }
}

class FloatingText {
    constructor(text, x, y, color) {
        this.text = text;
        this.x = x;
        this.y = y;
        this.color = color;
        this.life = 48;
    }

    update(delta) {
        this.life -= delta;
        this.y -= 0.7 * delta;
    }

    draw(context) {
        const alpha = clamp(this.life / 48, 0, 1);
        context.save();
        context.globalAlpha = alpha;
        context.fillStyle = this.color;
        context.font = "700 18px Trebuchet MS";
        context.textAlign = "center";
        context.fillText(this.text, this.x, this.y);
        context.restore();
    }
}

class Fighter {
    constructor(profile, x, isPlayer) {
        this.isPlayer = isPlayer;
        this.name = profile.name;
        this.style = profile.style;
        this.color = profile.color;
        this.speed = profile.speed;
        this.jump = profile.jump;
        this.maxHealth = profile.maxHealth;
        this.scale = profile.scale || 1;
        this.width = 58 * this.scale;
        this.height = 136 * this.scale;
        this.resetPosition(x);
    }

    resetPosition(x) {
        this.x = x;
        this.y = ARENA.floorY - this.height;
        this.vx = 0;
        this.vy = 0;
        this.facing = this.isPlayer ? 1 : -1;
        this.health = this.maxHealth;
        this.energy = 0;
        this.moveIntent = 0;
        this.isBlocking = false;
        this.blockFrames = 999;
        this.attack = null;
        this.attackFrame = 0;
        this.attackConnected = false;
        this.stunFrames = 0;
        this.hitFlash = 0;
    }

    get onGround() {
        return this.y + this.height >= ARENA.floorY - 0.5;
    }

    get centerX() {
        return this.x + this.width / 2;
    }

    get bodyRect() {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
    }

    get attackRect() {
        if (!this.attack) {
            return null;
        }
        return {
            x: this.facing === 1 ? this.x + this.width - 8 : this.x - this.attack.width + 8,
            y: this.y + 24,
            width: this.attack.width,
            height: this.attack.height
        };
    }

    setFacing(opponentX) {
        this.facing = opponentX >= this.centerX ? 1 : -1;
    }

    startBlock() {
        if (!this.isBlocking) {
            this.blockFrames = 0;
        }
        this.isBlocking = true;
    }

    stopBlock() {
        this.isBlocking = false;
        this.blockFrames = 999;
    }

    spendEnergy(amount) {
        this.energy = clamp(this.energy - amount, 0, 100);
    }

    gainEnergy(amount) {
        this.energy = clamp(this.energy + amount, 0, 100);
    }

    tryAttack(kind) {
        if (this.stunFrames > 0 || this.attack) {
            return false;
        }
        if (kind === "surge") {
            if (this.energy < SURGE_ATTACK.energyCost) {
                return false;
            }
            this.stopBlock();
            this.spendEnergy(SURGE_ATTACK.energyCost);
            this.attack = { ...SURGE_ATTACK };
        } else {
            this.stopBlock();
            this.attack = { ...LIGHT_ATTACK };
        }
        this.attackFrame = 0;
        this.attackConnected = false;
        return true;
    }

    update(delta) {
        if (this.stunFrames > 0) {
            this.stunFrames = Math.max(0, this.stunFrames - delta);
        }
        if (this.hitFlash > 0) {
            this.hitFlash = Math.max(0, this.hitFlash - delta);
        }

        if (this.attack) {
            this.attackFrame += delta;
            if (this.attackFrame >= this.attack.duration) {
                this.attack = null;
                this.attackFrame = 0;
                this.attackConnected = false;
            }
        }

        if (this.isBlocking) {
            this.blockFrames += delta;
        } else {
            this.blockFrames = 999;
        }

        let desiredVx = 0;
        if (this.stunFrames <= 0) {
            desiredVx = this.moveIntent * this.speed;
            if (this.isBlocking) {
                desiredVx *= 0.4;
            }
            if (this.attack) {
                desiredVx *= this.attack.key === "surge" ? 0.42 : 0.2;
            }
        }

        this.vx = lerp(this.vx, desiredVx, 0.38);
        this.x += this.vx * delta;
        this.vy += ARENA.gravity * delta;
        this.y += this.vy * delta;

        if (this.y + this.height >= ARENA.floorY) {
            this.y = ARENA.floorY - this.height;
            this.vy = 0;
        }

        this.x = clamp(this.x, 20, ARENA.width - this.width - 20);
    }

    jump() {
        if (!this.onGround || this.stunFrames > 0) {
            return;
        }
        this.vy = -this.jump;
    }

    isAttackActive() {
        return (
            this.attack &&
            this.attackFrame >= this.attack.activeStart &&
            this.attackFrame <= this.attack.activeEnd
        );
    }
}

class Game {
    constructor() {
        this.state = "menu";
        this.stageIndex = 0;
        this.clearedStages = 0;
        this.currentStage = STAGES[0];
        this.messageTimer = 0;
        this.effects = [];
        this.floatingTexts = [];
        this.cameraShake = 0;
        this.hitStop = 0;
        this.timeLeft = this.currentStage.timeLimit;
        this.lastFrame = 0;
        this.previewTime = 0;
        this.endMode = "next";
        this.ambientTimer = 0;
        this.enemyDecisionTimer = 0;

        this.input = {
            left: false,
            right: false,
            block: false
        };

        this.player = new Fighter({ ...PLAYER_PROFILE }, 140, true);
        this.enemy = this.createEnemy(this.currentStage);
        this.syncHud();
        this.renderProgress();
        this.showMessage("Night Circuit");
        this.bindEvents();
    }

    createEnemy(stage) {
        return new Fighter(
            {
                ...stage.enemy,
                name: stage.foeName,
                style: stage.foeStyle
            },
            800,
            false
        );
    }

    bindEvents() {
        hudRefs.startButton.addEventListener("click", () => this.startRun());
        hudRefs.endButton.addEventListener("click", () => this.continueFromEnd());

        window.addEventListener("keydown", (event) => {
            if (event.repeat) {
                return;
            }

            if (event.code === "KeyA" || event.code === "ArrowLeft") {
                this.input.left = true;
                return;
            }
            if (event.code === "KeyD" || event.code === "ArrowRight") {
                this.input.right = true;
                return;
            }
            if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
                this.input.block = true;
                return;
            }
            if (this.state !== "playing") {
                return;
            }
            if (event.code === "KeyW" || event.code === "ArrowUp") {
                event.preventDefault();
                this.player.jump();
            } else if (event.code === "Space") {
                event.preventDefault();
                this.playerStrike();
            } else if (event.code === "KeyE") {
                event.preventDefault();
                this.playerSurge();
            }
        });

        window.addEventListener("keyup", (event) => {
            if (event.code === "KeyA" || event.code === "ArrowLeft") {
                this.input.left = false;
            } else if (event.code === "KeyD" || event.code === "ArrowRight") {
                this.input.right = false;
            } else if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
                this.input.block = false;
            }
        });

        window.addEventListener("blur", () => {
            this.input.left = false;
            this.input.right = false;
            this.input.block = false;
        });

        this.bindHoldButton(touchRefs.left, () => {
            this.input.left = true;
        }, () => {
            this.input.left = false;
        });

        this.bindHoldButton(touchRefs.right, () => {
            this.input.right = true;
        }, () => {
            this.input.right = false;
        });

        this.bindHoldButton(touchRefs.block, () => {
            this.input.block = true;
        }, () => {
            this.input.block = false;
        });

        this.bindTapButton(touchRefs.up, () => {
            if (this.state === "playing") {
                this.player.jump();
            }
        });

        this.bindTapButton(touchRefs.attack, () => this.playerStrike());
        this.bindTapButton(touchRefs.surge, () => this.playerSurge());

        document.addEventListener("touchmove", (event) => {
            if (event.target.closest(".controls")) {
                event.preventDefault();
            }
        }, { passive: false });
    }

    bindHoldButton(element, onPress, onRelease) {
        const stop = (event) => {
            event.preventDefault();
            onRelease();
        };

        element.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            element.setPointerCapture(event.pointerId);
            onPress();
        });
        element.addEventListener("pointerup", stop);
        element.addEventListener("pointercancel", stop);
        element.addEventListener("lostpointercapture", onRelease);
    }

    bindTapButton(element, onTap) {
        element.addEventListener("pointerdown", (event) => {
            event.preventDefault();
            onTap();
        });
    }

    startRun() {
        this.clearedStages = 0;
        this.stageIndex = 0;
        hudRefs.startScreen.classList.add("hidden");
        hudRefs.endScreen.classList.add("hidden");
        this.beginStage(this.stageIndex);
    }

    continueFromEnd() {
        hudRefs.endScreen.classList.add("hidden");
        if (this.endMode === "restart-run") {
            this.startRun();
            return;
        }
        if (this.endMode === "retry") {
            this.beginStage(this.stageIndex);
            return;
        }
        this.stageIndex += 1;
        this.beginStage(this.stageIndex);
    }

    beginStage(index) {
        this.currentStage = STAGES[index];
        this.player = new Fighter({ ...PLAYER_PROFILE }, 140, true);
        this.enemy = this.createEnemy(this.currentStage);
        this.timeLeft = this.currentStage.timeLimit;
        this.state = "playing";
        this.enemyDecisionTimer = 0;
        this.ambientTimer = 0;
        this.effects.length = 0;
        this.floatingTexts.length = 0;
        this.cameraShake = 0;
        this.hitStop = 0;
        this.applyStageTheme();
        this.renderProgress();
        this.syncHud();
        this.showMessage(`Stage ${index + 1}: ${this.currentStage.arena}`);
    }

    applyStageTheme() {
        const container = document.getElementById("game-container");
        container.style.setProperty("--stage-accent", this.currentStage.accent);
        container.style.setProperty("--stage-glow", this.currentStage.glow);
        document.documentElement.style.setProperty("--stage-accent", this.currentStage.accent);
        document.documentElement.style.setProperty("--stage-glow", this.currentStage.glow);
    }

    renderProgress() {
        hudRefs.progressDots.innerHTML = "";
        STAGES.forEach((_, index) => {
            const dot = document.createElement("span");
            dot.className = "progress-dot";
            if (index < this.clearedStages) {
                dot.classList.add("is-cleared");
            } else if (index === this.stageIndex && this.state === "playing") {
                dot.classList.add("is-current");
            }
            hudRefs.progressDots.appendChild(dot);
        });
    }

    showMessage(text) {
        this.messageTimer = 120;
        hudRefs.messageBox.textContent = text;
        hudRefs.messageBox.classList.add("is-visible");
    }

    clearMessage() {
        hudRefs.messageBox.classList.remove("is-visible");
    }

    playerStrike() {
        if (this.state !== "playing") {
            return;
        }
        if (this.player.tryAttack("light")) {
            this.spawnSwing(this.player, LIGHT_ATTACK.color);
        }
    }

    playerSurge() {
        if (this.state !== "playing") {
            return;
        }
        if (this.player.tryAttack("surge")) {
            this.showMessage("Surge Strike");
            this.spawnSwing(this.player, SURGE_ATTACK.color);
        } else if (this.player.energy < SURGE_ATTACK.energyCost) {
            this.floatText("Need 45 Surge", this.player.centerX, this.player.y - 12, "#e7f8ff");
        }
    }

    finishRound(outcome) {
        this.state = "ended";
        this.input.left = false;
        this.input.right = false;
        this.input.block = false;
        this.player.stopBlock();
        this.enemy.stopBlock();

        if (outcome === "win") {
            this.clearedStages = Math.max(this.clearedStages, this.stageIndex + 1);
            this.renderProgress();
            if (this.stageIndex === STAGES.length - 1) {
                this.endMode = "restart-run";
                hudRefs.endKicker.textContent = "Circuit cleared";
                hudRefs.endTitle.textContent = "Champion";
                hudRefs.endSubtitle.textContent = "You took the Night Circuit from start to finish.";
                hudRefs.endDetail.textContent = "Run it again for a cleaner climb or a faster final clear.";
                hudRefs.endButton.textContent = "Start New Run";
            } else {
                this.endMode = "next";
                hudRefs.endKicker.textContent = "Stage clear";
                hudRefs.endTitle.textContent = "Victory";
                hudRefs.endSubtitle.textContent = `${this.currentStage.foeName} is down. The next arena gets sharper.`;
                hudRefs.endDetail.textContent = STAGES[this.stageIndex + 1].tip;
                hudRefs.endButton.textContent = "Next Stage";
            }
        } else if (outcome === "time") {
            this.endMode = "retry";
            hudRefs.endKicker.textContent = "Clock expired";
            hudRefs.endTitle.textContent = "Draw";
            hudRefs.endSubtitle.textContent = "Neither fighter found the finish before time ran out.";
            hudRefs.endDetail.textContent = "Retry the stage and use Surge earlier to avoid a stalemate.";
            hudRefs.endButton.textContent = "Retry Stage";
        } else {
            this.endMode = "retry";
            hudRefs.endKicker.textContent = "Circuit pushback";
            hudRefs.endTitle.textContent = "Defeat";
            hudRefs.endSubtitle.textContent = `${this.currentStage.foeName} held the arena.`;
            hudRefs.endDetail.textContent = this.currentStage.tip;
            hudRefs.endButton.textContent = "Retry Stage";
        }

        hudRefs.endScreen.classList.remove("hidden");
    }

    spawnSwing(fighter, color) {
        for (let index = 0; index < 5; index += 1) {
            this.effects.push(
                new Particle({
                    x: fighter.centerX + fighter.facing * rand(12, 30),
                    y: fighter.y + rand(34, 84),
                    vx: fighter.facing * rand(1.5, 4.8),
                    vy: rand(-1.2, 1.2),
                    life: rand(10, 18),
                    radius: rand(1.6, 3.2),
                    color,
                    kind: "spark"
                })
            );
        }
    }

    spawnImpact(target, attack, blocked, perfect) {
        const color = perfect ? "#ffffff" : blocked ? "#8bc2ff" : attack.color;
        const count = blocked ? 9 : attack.key === "surge" ? 20 : 14;
        for (let index = 0; index < count; index += 1) {
            this.effects.push(
                new Particle({
                    x: target.centerX + rand(-16, 16),
                    y: target.y + rand(32, target.height - 22),
                    vx: rand(-4.8, 4.8),
                    vy: rand(-4.4, -0.4),
                    life: rand(14, 24),
                    radius: rand(1.8, blocked ? 3.2 : 4.2),
                    color,
                    kind: "spark"
                })
            );
        }
        if (!blocked) {
            this.cameraShake = Math.max(this.cameraShake, attack.key === "surge" ? 11 : 6);
            this.hitStop = Math.max(this.hitStop, attack.key === "surge" ? 7 : 4);
        }
    }

    floatText(text, x, y, color) {
        this.floatingTexts.push(new FloatingText(text, x, y, color));
    }

    resolveHit(attacker, defender) {
        if (!attacker.attack || attacker.attackConnected || !attacker.isAttackActive()) {
            return;
        }
        if (!overlaps(attacker.attackRect, defender.bodyRect)) {
            return;
        }

        attacker.attackConnected = true;
        const facingMatch = defender.facing !== attacker.facing;
        const blocked = defender.isBlocking && facingMatch;
        const perfect = blocked && defender.blockFrames <= 7;
        const attack = attacker.attack;

        if (blocked) {
            const damage = perfect ? 0 : Math.ceil(attack.damage * 0.22);
            defender.health = clamp(defender.health - damage, 0, defender.maxHealth);
            defender.gainEnergy(perfect ? 18 : 10);
            attacker.gainEnergy(attack.key === "surge" ? 4 : 6);
            defender.vx += attacker.facing * 1.1;
            this.spawnImpact(defender, attack, true, perfect);
            if (perfect) {
                attacker.stunFrames = Math.max(attacker.stunFrames, attack.key === "surge" ? 18 : 13);
                attacker.vx = -attacker.facing * 4.4;
                this.showMessage("Perfect Guard");
                this.floatText("Perfect", defender.centerX, defender.y - 8, "#ffffff");
            } else {
                this.floatText("Guard", defender.centerX, defender.y - 8, "#b9dbff");
            }
        } else {
            defender.health = clamp(defender.health - attack.damage, 0, defender.maxHealth);
            defender.stunFrames = Math.max(defender.stunFrames, attack.key === "surge" ? 18 : 11);
            defender.hitFlash = 8;
            defender.vx = attacker.facing * attack.knockback;
            if (defender.onGround) {
                defender.vy = -attack.launch;
            }
            defender.gainEnergy(attack.key === "surge" ? 8 : 5);
            attacker.gainEnergy(attack.energyGain || 0);
            this.spawnImpact(defender, attack, false, false);
            this.floatText(`-${attack.damage}`, defender.centerX, defender.y - 8, "#ffe7aa");
        }

        this.syncHud();
        if (defender.health <= 0) {
            this.finishRound(defender.isPlayer ? "loss" : "win");
        }
    }

    updatePlayerInput() {
        if (this.state !== "playing") {
            this.player.moveIntent = 0;
            this.player.stopBlock();
            return;
        }

        this.player.moveIntent = 0;
        if (this.input.left && !this.input.right) {
            this.player.moveIntent = -1;
        } else if (this.input.right && !this.input.left) {
            this.player.moveIntent = 1;
        }

        if (this.input.block) {
            this.player.startBlock();
        } else {
            this.player.stopBlock();
        }
    }

    updateEnemyAI(delta) {
        if (this.state !== "playing") {
            return;
        }

        const profile = this.currentStage.enemy;
        const distance = this.player.centerX - this.enemy.centerX;
        const absDistance = Math.abs(distance);
        const retreating = this.enemy.health / this.enemy.maxHealth < profile.retreatHealthThreshold;

        this.enemy.moveIntent = 0;
        this.enemy.stopBlock();

        if (this.enemy.stunFrames > 0) {
            return;
        }

        if (
            this.player.attack &&
            this.player.isAttackActive() &&
            absDistance < LIGHT_ATTACK.range + 44 &&
            Math.random() < profile.blockChance
        ) {
            this.enemy.startBlock();
        }

        if (this.enemy.attack) {
            return;
        }

        this.enemyDecisionTimer -= delta;
        if (this.enemyDecisionTimer > 0) {
            if (absDistance > profile.preferredRange + 12) {
                this.enemy.moveIntent = distance > 0 ? 1 : -1;
            }
            if (retreating && absDistance < profile.preferredRange - 12) {
                this.enemy.moveIntent = distance > 0 ? -1 : 1;
            }
            return;
        }

        this.enemyDecisionTimer = rand(5, 10);

        if (absDistance > profile.preferredRange + 18) {
            this.enemy.moveIntent = distance > 0 ? 1 : -1;
            return;
        }

        if (retreating && absDistance < profile.preferredRange - 8) {
            this.enemy.moveIntent = distance > 0 ? -1 : 1;
            return;
        }

        const attackBias = profile.aggression + (1 - this.enemy.health / this.enemy.maxHealth) * 0.18;

        if (
            this.enemy.energy >= SURGE_ATTACK.energyCost &&
            Math.random() < profile.surgeChance &&
            absDistance < SURGE_ATTACK.range + 30
        ) {
            if (this.enemy.tryAttack("surge")) {
                this.showMessage(`${this.currentStage.foeName} Surge`);
                this.spawnSwing(this.enemy, SURGE_ATTACK.color);
            }
            return;
        }

        if (absDistance < LIGHT_ATTACK.range + 26 && Math.random() < attackBias) {
            if (this.enemy.tryAttack("light")) {
                this.spawnSwing(this.enemy, LIGHT_ATTACK.color);
            }
            return;
        }

        if (Math.random() < profile.jumpChance) {
            this.enemy.jump();
            return;
        }

        this.enemy.moveIntent = distance > 0 ? 1 : -1;
    }

    updateAmbient(delta) {
        this.ambientTimer -= delta;
        if (this.ambientTimer > 0) {
            return;
        }

        const stage = this.currentStage;
        if (stage.weather === "dust") {
            this.ambientTimer = 3;
            this.effects.push(
                new Particle({
                    x: rand(0, ARENA.width),
                    y: rand(210, ARENA.floorY - 40),
                    vx: rand(-0.5, 0.5),
                    vy: rand(-0.2, 0.2),
                    life: rand(34, 56),
                    radius: rand(1.2, 2.6),
                    color: "rgba(220, 236, 255, 0.6)",
                    kind: "mist"
                })
            );
        } else if (stage.weather === "sparks") {
            this.ambientTimer = 1.2;
            this.effects.push(
                new Particle({
                    x: rand(0, ARENA.width),
                    y: ARENA.floorY - rand(70, 140),
                    vx: rand(-1.2, 1.2),
                    vy: rand(-2.4, -0.8),
                    life: rand(12, 18),
                    radius: rand(1.2, 2.6),
                    color: "#ffb37e",
                    kind: "spark"
                })
            );
        } else if (stage.weather === "mist") {
            this.ambientTimer = 2.5;
            this.effects.push(
                new Particle({
                    x: rand(0, ARENA.width),
                    y: rand(120, ARENA.floorY - 24),
                    vx: rand(-0.25, 0.25),
                    vy: rand(-0.08, 0.08),
                    life: rand(52, 72),
                    radius: rand(3.2, 5.2),
                    color: "rgba(186, 247, 208, 0.3)",
                    kind: "mist"
                })
            );
        } else if (stage.weather === "embers") {
            this.ambientTimer = 0.8;
            this.effects.push(
                new Particle({
                    x: rand(0, ARENA.width),
                    y: ARENA.floorY - rand(40, 120),
                    vx: rand(-0.8, 0.8),
                    vy: rand(-2.6, -1.2),
                    life: rand(14, 20),
                    radius: rand(1.2, 2.8),
                    color: "#ffcb73",
                    kind: "spark"
                })
            );
        } else {
            this.ambientTimer = 1.8;
            this.effects.push(
                new Particle({
                    x: rand(0, ARENA.width),
                    y: rand(60, ARENA.floorY - 80),
                    vx: rand(-0.4, 0.4),
                    vy: rand(-0.35, 0.35),
                    life: rand(20, 34),
                    radius: rand(1.2, 2.2),
                    color: "rgba(255, 240, 198, 0.7)",
                    kind: "spark"
                })
            );
        }
    }

    syncHud() {
        hudRefs.playerHB.style.width = `${(this.player.health / this.player.maxHealth) * 100}%`;
        hudRefs.enemyHB.style.width = `${(this.enemy.health / this.enemy.maxHealth) * 100}%`;
        hudRefs.playerEnergy.style.width = `${this.player.energy}%`;
        hudRefs.enemyEnergy.style.width = `${this.enemy.energy}%`;
        hudRefs.timer.textContent = Math.max(0, Math.ceil(this.timeLeft));
        hudRefs.stageLabel.textContent = `Stage ${this.stageIndex + 1}: ${this.currentStage.arena}`;
        hudRefs.playerStyle.textContent = PLAYER_PROFILE.style;
        hudRefs.enemyName.textContent = this.currentStage.foeName;
        hudRefs.enemyStyle.textContent = this.currentStage.foeStyle;
        hudRefs.roundTip.textContent = this.currentStage.tip;
    }

    update(delta) {
        this.previewTime += delta;

        if (this.messageTimer > 0) {
            this.messageTimer -= delta;
            if (this.messageTimer <= 0) {
                this.clearMessage();
            }
        }

        if (this.hitStop > 0) {
            this.hitStop = Math.max(0, this.hitStop - delta);
            return;
        }

        this.updateAmbient(delta);

        this.effects = this.effects.filter((effect) => {
            effect.update(delta);
            return effect.life > 0;
        });

        this.floatingTexts = this.floatingTexts.filter((item) => {
            item.update(delta);
            return item.life > 0;
        });

        if (this.state !== "playing") {
            return;
        }

        this.timeLeft = Math.max(0, this.timeLeft - delta / 60);
        if (this.timeLeft === 0) {
            if (this.player.health === this.enemy.health) {
                this.finishRound("time");
            } else {
                this.finishRound(this.player.health > this.enemy.health ? "win" : "loss");
            }
            return;
        }

        this.player.setFacing(this.enemy.centerX);
        this.enemy.setFacing(this.player.centerX);

        this.updatePlayerInput();
        this.updateEnemyAI(delta);

        this.player.update(delta);
        this.enemy.update(delta);

        this.resolveHit(this.player, this.enemy);
        this.resolveHit(this.enemy, this.player);

        if (this.player.health <= 0) {
            this.finishRound("loss");
        } else if (this.enemy.health <= 0) {
            this.finishRound("win");
        }

        this.syncHud();
    }

    drawBackdrop() {
        const stage = this.currentStage;
        const gradient = ctx.createLinearGradient(0, 0, 0, ARENA.height);
        gradient.addColorStop(0, stage.skyTop);
        gradient.addColorStop(1, stage.skyBottom);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, ARENA.width, ARENA.height);

        const moon = ctx.createRadialGradient(760, 110, 12, 760, 110, 90);
        moon.addColorStop(0, stage.sun);
        moon.addColorStop(0.35, `${stage.sun}cc`);
        moon.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = moon;
        ctx.beginPath();
        ctx.arc(760, 110, 86, 0, Math.PI * 2);
        ctx.fill();

        for (let index = 0; index < 7; index += 1) {
            const x = index * 160 + ((this.previewTime * (0.1 + index * 0.01)) % 30);
            const width = 100 + (index % 3) * 26;
            const height = 140 + (index % 4) * 36;
            ctx.fillStyle = stage.haze;
            ctx.globalAlpha = 0.22 + (index % 2) * 0.08;
            ctx.fillRect(x, ARENA.floorY - height - 30, width, height);
            ctx.beginPath();
            ctx.moveTo(x - 20, ARENA.floorY - height - 30);
            ctx.lineTo(x + width / 2, ARENA.floorY - height - 90 - (index % 3) * 18);
            ctx.lineTo(x + width + 20, ARENA.floorY - height - 30);
            ctx.closePath();
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = "rgba(255,255,255,0.05)";
        for (let index = 0; index < 18; index += 1) {
            const width = 36 + (index % 4) * 12;
            const x = index * 70 + ((this.previewTime * 0.22 * (index % 2 ? -1 : 1)) % 18);
            const y = 54 + (index % 3) * 32;
            ctx.fillRect(x, y, width, 2);
        }
    }

    drawGround() {
        const stage = this.currentStage;
        const floorGradient = ctx.createLinearGradient(0, ARENA.floorY - 20, 0, ARENA.height);
        floorGradient.addColorStop(0, stage.floor);
        floorGradient.addColorStop(1, "#08090f");
        ctx.fillStyle = floorGradient;
        ctx.fillRect(0, ARENA.floorY - 14, ARENA.width, ARENA.height - ARENA.floorY + 14);

        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.fillRect(0, ARENA.floorY - 16, ARENA.width, 4);

        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 2;
        for (let index = 0; index < 10; index += 1) {
            const y = ARENA.floorY + index * 14;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(ARENA.width, y + index * 1.3);
            ctx.stroke();
        }
    }

    drawFighter(fighter) {
        const centerX = fighter.x + fighter.width / 2;
        const baseY = fighter.y + fighter.height;
        const scale = fighter.scale;
        const pose = fighter.attack
            ? fighter.attack.key === "surge"
                ? 0.9
                : 0.55
            : fighter.isBlocking
                ? -0.5
                : clamp(fighter.vx / fighter.speed, -1, 1);

        ctx.save();
        ctx.translate(centerX, baseY - 8);
        ctx.scale(fighter.facing, 1);

        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.ellipse(0, 10, 34 * scale, 10 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        if (fighter.energy >= 45) {
            ctx.strokeStyle = `${fighter.color}66`;
            ctx.lineWidth = 10 * scale;
            ctx.beginPath();
            ctx.arc(0, -64 * scale, 34 * scale, -0.6, Math.PI + 0.6);
            ctx.stroke();
        }

        if (fighter.attack && fighter.isAttackActive()) {
            ctx.save();
            ctx.strokeStyle = fighter.attack.color;
            ctx.lineWidth = fighter.attack.key === "surge" ? 12 * scale : 7 * scale;
            ctx.lineCap = "round";
            ctx.globalAlpha = 0.68;
            ctx.beginPath();
            ctx.arc(22 * scale, -76 * scale, fighter.attack.key === "surge" ? 48 * scale : 36 * scale, -1.35, 0.55);
            ctx.stroke();
            ctx.restore();
        }

        const bodyColor = fighter.hitFlash > 0 ? "#ffffff" : "#10141c";
        ctx.strokeStyle = fighter.color;
        ctx.lineWidth = 7 * scale;
        ctx.lineCap = "round";

        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        ctx.arc(0, -104 * scale, 16 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = fighter.color;
        ctx.beginPath();
        ctx.arc(-6 * scale, -108 * scale, 2.6 * scale, 0, Math.PI * 2);
        ctx.arc(6 * scale, -108 * scale, 2.6 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, -88 * scale);
        ctx.lineTo(0, -36 * scale);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -70 * scale);
        ctx.lineTo(-22 * scale, -38 * scale + pose * 10 * scale);
        ctx.moveTo(0, -70 * scale);
        ctx.lineTo(28 * scale, -48 * scale - pose * 18 * scale);
        ctx.stroke();

        if (fighter.isBlocking) {
            ctx.strokeStyle = "#dbeaff";
            ctx.lineWidth = 6 * scale;
            ctx.beginPath();
            ctx.arc(30 * scale, -64 * scale, 22 * scale, -1.1, 1.1);
            ctx.stroke();
            ctx.strokeStyle = fighter.color;
            ctx.lineWidth = 7 * scale;
        }

        ctx.beginPath();
        ctx.moveTo(0, -36 * scale);
        ctx.lineTo(-18 * scale, 2 * scale);
        ctx.moveTo(0, -36 * scale);
        ctx.lineTo(18 * scale, 2 * scale + Math.abs(pose) * 8 * scale);
        ctx.stroke();

        ctx.fillStyle = fighter.color;
        ctx.beginPath();
        ctx.moveTo(-8 * scale, -84 * scale);
        ctx.lineTo(18 * scale, -76 * scale);
        ctx.lineTo(2 * scale, -54 * scale);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    render() {
        const shakeX = this.cameraShake > 0 ? rand(-this.cameraShake, this.cameraShake) : 0;
        const shakeY = this.cameraShake > 0 ? rand(-this.cameraShake * 0.5, this.cameraShake * 0.5) : 0;
        this.cameraShake = Math.max(0, this.cameraShake - 0.45);

        ctx.save();
        ctx.translate(shakeX, shakeY);
        this.drawBackdrop();
        this.drawGround();
        this.effects.forEach((effect) => effect.draw(ctx));
        this.drawFighter(this.player);
        this.drawFighter(this.enemy);
        this.floatingTexts.forEach((item) => item.draw(ctx));
        ctx.restore();
    }

    loop = (timestamp) => {
        if (!this.lastFrame) {
            this.lastFrame = timestamp;
        }
        const delta = Math.min(2.2, (timestamp - this.lastFrame) / 16.6667);
        this.lastFrame = timestamp;
        this.update(delta);
        this.render();
        requestAnimationFrame(this.loop);
    };
}

const game = new Game();
requestAnimationFrame(game.loop);
