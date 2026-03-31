const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("start-btn");
const restartBtn = document.getElementById("restart-btn");
const startScreen = document.getElementById("start-screen");
const endScreen = document.getElementById("end-screen");
const endTitle = document.getElementById("end-title");
const endMsg = document.getElementById("end-msg");
const finalScore = document.getElementById("final-score");
const scoreVal = document.getElementById("score-val");
const livesVal = document.getElementById("lives-val");
const stageVal = document.getElementById("stage-val");
const statusChip = document.getElementById("status-chip");

const WORLD = {
    width: 5400,
    floorY: 460,
    gravity: 0.72,
    maxFall: 16,
};

const STAGES = [
    { until: 1200, name: "Fern Trail", tip: "Learn the pace, scoop berries, and clear the first thorn beds." },
    { until: 2500, name: "Thorn Bridges", tip: "Use the upper route and watch for snakes guarding the narrow landings." },
    { until: 3950, name: "Canopy Run", tip: "Spring lilies launch you over gaps. Falling coconuts punish hesitation." },
    { until: WORLD.width + 1, name: "Sun Shrine", tip: "The finale chains pits, spikes, and patrols together. Stay composed." },
];

const input = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
};

const state = {
    mode: "start",
    score: 0,
    lives: 3,
    cameraX: 0,
    renderCameraX: 0,
    cameraShake: 0,
    invulnerable: 0,
    messageTimer: 0,
    statusText: "Reach the sun shrine.",
    particles: [],
    solids: [],
    hazards: [],
    bouncePads: [],
    pickups: [],
    checkpoints: [],
    enemies: [],
    coconuts: [],
    decor: { canopies: [], trunks: [], fireflies: [] },
    goal: null,
};

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function rand(seed) {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
}

function setStatus(text, timer = 180) {
    state.statusText = text;
    state.messageTimer = timer;
    statusChip.textContent = text;
}

function addParticles(x, y, count, options = {}) {
    const {
        color = "#ffe7aa",
        colorAlt = "#8ad065",
        speed = 3,
        size = 4,
        spreadX = 14,
        spreadY = 10,
        gravity = 0.18,
        life = 24,
    } = options;

    for (let i = 0; i < count; i += 1) {
        state.particles.push({
            x: x + (Math.random() - 0.5) * spreadX,
            y: y + (Math.random() - 0.5) * spreadY,
            vx: (Math.random() - 0.5) * speed * 2,
            vy: (Math.random() - 0.8) * speed,
            gravity,
            life: life + Math.random() * 12,
            maxLife: life + 12,
            size: size + Math.random() * 2,
            color: Math.random() > 0.35 ? color : colorAlt,
        });
    }
}

class Player {
    constructor() {
        this.w = 40;
        this.h = 48;
        this.spawn({ x: 70, y: 320 });
    }

    spawn(point) {
        this.x = point.x;
        this.y = point.y;
        this.prevX = this.x;
        this.prevY = this.y;
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;
        this.coyoteFrames = 0;
        this.jumpBufferFrames = 0;
        this.airJumpAvailable = true;
        this.facing = 1;
        this.rotation = 0;
        this.landDustLock = 0;
    }

    jump(power = 1) {
        this.vy = -13.5 * power;
        this.jumpBufferFrames = 0;
        this.onGround = false;
        this.coyoteFrames = 0;
        addParticles(this.x + this.w / 2, this.y + this.h, 8, {
            color: "#ffe8b0",
            colorAlt: "#8ad065",
            speed: 2.4,
            life: 18,
            spreadX: 22,
            spreadY: 4,
        });
    }

    update() {
        this.prevX = this.x;
        this.prevY = this.y;

        if (this.onGround) {
            this.coyoteFrames = 8;
        } else {
            this.coyoteFrames = Math.max(0, this.coyoteFrames - 1);
        }

        if (input.jumpPressed) {
            this.jumpBufferFrames = 8;
        } else {
            this.jumpBufferFrames = Math.max(0, this.jumpBufferFrames - 1);
        }

        const movingLeft = input.left && !input.right;
        const movingRight = input.right && !input.left;
        const accel = this.onGround ? 0.9 : 0.5;
        const friction = this.onGround ? 0.76 : 0.92;
        const maxSpeed = this.onGround ? 6.2 : 5.7;

        if (movingLeft) {
            this.vx -= accel;
            this.facing = -1;
        } else if (movingRight) {
            this.vx += accel;
            this.facing = 1;
        } else {
            this.vx *= friction;
        }

        this.vx = clamp(this.vx, -maxSpeed, maxSpeed);
        if (Math.abs(this.vx) < 0.08) {
            this.vx = 0;
        }

        if (this.jumpBufferFrames > 0) {
            if (this.onGround || this.coyoteFrames > 0) {
                this.jump(1);
                this.airJumpAvailable = true;
            } else if (this.airJumpAvailable) {
                this.airJumpAvailable = false;
                this.rotation = 0.32 * this.facing;
                this.jump(0.92);
                addParticles(this.x + this.w / 2, this.y + this.h / 2, 10, {
                    color: "#ffcc7a",
                    colorAlt: "#fff8dd",
                    speed: 3.2,
                    gravity: 0.08,
                    life: 22,
                });
            }
        }

        if (!input.jumpHeld && this.vy < -4.5) {
            this.vy += 0.38;
        }

        this.vy = Math.min(this.vy + WORLD.gravity, WORLD.maxFall);

        this.x += this.vx;
        this.resolveHorizontal();

        this.y += this.vy;
        this.resolveVertical();

        this.x = clamp(this.x, 0, WORLD.width - this.w);
        this.rotation *= 0.88;

        if (this.onGround && Math.abs(this.vx) > 2 && this.landDustLock <= 0) {
            addParticles(this.x + this.w / 2, this.y + this.h - 2, 1, {
                color: "#e2d89a",
                colorAlt: "#8ec96e",
                speed: 0.8,
                size: 2,
                spreadX: 12,
                spreadY: 2,
                life: 12,
            });
            this.landDustLock = 2;
        }

        this.landDustLock = Math.max(0, this.landDustLock - 1);
    }

    resolveHorizontal() {
        for (const solid of state.solids) {
            if (!rectsOverlap(this, solid)) {
                continue;
            }
            const verticalOverlap = Math.min(this.y + this.h, solid.y + solid.h) - Math.max(this.y, solid.y);
            if (verticalOverlap < 8) {
                continue;
            }
            if (this.vx > 0) {
                this.x = solid.x - this.w;
            } else if (this.vx < 0) {
                this.x = solid.x + solid.w;
            }
            this.vx = 0;
        }
    }

    resolveVertical() {
        this.onGround = false;
        for (const solid of state.solids) {
            if (!rectsOverlap(this, solid)) {
                continue;
            }

            const prevBottom = this.prevY + this.h;
            const prevTop = this.prevY;

            if (this.vy >= 0 && prevBottom <= solid.y + 12) {
                this.y = solid.y - this.h;
                this.vy = 0;
                if (!this.onGround) {
                    addParticles(this.x + this.w / 2, this.y + this.h, 5, {
                        color: solid.topColor || "#ffe8b0",
                        colorAlt: "#7dbc5b",
                        speed: 1.7,
                        life: 14,
                    });
                }
                this.onGround = true;
                this.airJumpAvailable = true;
                this.rotation = 0;
            } else if (this.vy < 0 && prevTop >= solid.y + solid.h - 12) {
                this.y = solid.y + solid.h;
                this.vy = 0.8;
            }
        }
    }

    draw(cameraX, time) {
        if (state.invulnerable > 0 && Math.floor(time / 70) % 2 === 0) {
            return;
        }

        const px = this.x - cameraX + this.w / 2;
        const py = this.y + this.h / 2;

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(this.rotation);
        ctx.scale(this.facing, 1);

        const bob = this.onGround ? Math.sin(time / 95) * 1.6 : 0;

        ctx.fillStyle = "#f3952d";
        ctx.beginPath();
        ctx.ellipse(0, 8 + bob, 17, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(12, -4 + bob, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffcf8a";
        ctx.beginPath();
        ctx.ellipse(4, 8 + bob, 9, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(14, -2 + bob, 6.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#f3952d";
        ctx.beginPath();
        ctx.moveTo(7, -14 + bob);
        ctx.lineTo(12, -28 + bob);
        ctx.lineTo(18, -15 + bob);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(1, -13 + bob);
        ctx.lineTo(-5, -25 + bob);
        ctx.lineTo(-10, -12 + bob);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(16, -6 + bob, 3.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#2f2110";
        ctx.beginPath();
        ctx.arc(17, -6 + bob, 1.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "#d26a16";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-15, 7 + bob);
        ctx.quadraticCurveTo(-30, -4 + bob, -20, -20 + bob);
        ctx.stroke();

        ctx.strokeStyle = "#2f2110";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(22, 0 + bob);
        ctx.lineTo(27, 2 + bob);
        ctx.stroke();

        ctx.restore();
    }
}

class Snake {
    constructor(x, y, minX, maxX) {
        this.x = x;
        this.y = y;
        this.w = 54;
        this.h = 28;
        this.minX = minX;
        this.maxX = maxX;
        this.vx = 1.7;
        this.phase = Math.random() * Math.PI * 2;
        this.alive = true;
    }

    update() {
        if (!this.alive) {
            return;
        }
        this.x += this.vx;
        if (this.x < this.minX || this.x + this.w > this.maxX) {
            this.vx *= -1;
            this.x = clamp(this.x, this.minX, this.maxX - this.w);
        }
        this.phase += 0.12;
    }

    draw(cameraX) {
        if (!this.alive) {
            return;
        }
        const sx = this.x - cameraX;
        if (sx < -100 || sx > canvas.width + 100) {
            return;
        }

        ctx.save();
        ctx.translate(sx + this.w / 2, this.y + this.h / 2);
        ctx.scale(this.vx < 0 ? -1 : 1, 1);

        for (let i = 0; i < 5; i += 1) {
            const segmentX = -i * 10;
            const segmentY = Math.sin(this.phase - i * 0.55) * 6;
            ctx.fillStyle = i === 0 ? "#6eaf3e" : "#36743a";
            ctx.beginPath();
            ctx.arc(segmentX, segmentY, i === 0 ? 10 : 8 - i * 0.7, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = "#f5f2df";
        ctx.beginPath();
        ctx.arc(5, -3, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ca4833";
        ctx.beginPath();
        ctx.arc(9, 1, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

class CoconutTrap {
    constructor(x, anchorY) {
        this.x = x;
        this.anchorY = anchorY;
        this.y = anchorY;
        this.w = 28;
        this.h = 28;
        this.vy = 0;
        this.triggered = false;
        this.active = true;
    }

    update() {
        if (!this.active) {
            return;
        }

        if (!this.triggered && Math.abs(player.x + player.w / 2 - (this.x + this.w / 2)) < 180) {
            this.triggered = true;
            addParticles(this.x + this.w / 2, this.anchorY, 8, {
                color: "#c5ef8d",
                colorAlt: "#ffe79b",
                gravity: 0.02,
                speed: 2.2,
                life: 20,
            });
        }

        if (this.triggered) {
            this.vy = Math.min(this.vy + WORLD.gravity * 0.9, 13);
            this.y += this.vy;
            if (this.y > WORLD.floorY + 120) {
                this.active = false;
            }
        }
    }

    draw(cameraX, time) {
        if (!this.active) {
            return;
        }
        const sx = this.x - cameraX;
        if (sx < -60 || sx > canvas.width + 60) {
            return;
        }

        const sway = !this.triggered ? Math.sin(time / 180 + this.x * 0.04) * 4 : 0;
        ctx.strokeStyle = "rgba(213, 246, 173, 0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 14, 78);
        ctx.lineTo(sx + 14 + sway * 0.35, this.y + 14);
        ctx.stroke();

        ctx.fillStyle = "#6b472d";
        ctx.beginPath();
        ctx.arc(sx + 14 + sway, this.y + 14, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#4a2d1f";
        ctx.beginPath();
        ctx.arc(sx + 9 + sway, this.y + 9, 2.5, 0, Math.PI * 2);
        ctx.arc(sx + 15 + sway, this.y + 13, 2.5, 0, Math.PI * 2);
        ctx.arc(sx + 19 + sway, this.y + 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

const player = new Player();

function makeSolid(x, y, w, h, kind = "platform") {
    return {
        x,
        y,
        w,
        h,
        kind,
        topColor: kind === "ground" ? "#6fae45" : "#ffd67a",
        bodyColor: kind === "ground" ? "#314d26" : "#6e4d32",
    };
}

function makeHazard(x, y, w, h) {
    return { x, y, w, h };
}

function makePickup(x, y, value = 1) {
    return { x, y, r: value > 1 ? 14 : 11, collected: false, value };
}

function makeCheckpoint(x, y, label) {
    return { x, y, w: 34, h: 88, active: false, label };
}

function makeBouncePad(x, y, power = -17) {
    return { x, y, w: 44, h: 20, power, pulse: Math.random() * Math.PI * 2 };
}

function buildDecor() {
    state.decor.canopies = [];
    state.decor.trunks = [];
    state.decor.fireflies = [];

    for (let i = 0; i < 22; i += 1) {
        state.decor.canopies.push({
            x: i * 260 + rand(i + 2) * 120,
            y: 70 + rand(i + 20) * 140,
            radius: 90 + rand(i + 7) * 80,
            speed: 0.08 + rand(i + 11) * 0.1,
            alpha: 0.08 + rand(i + 4) * 0.08,
        });
    }

    for (let i = 0; i < 34; i += 1) {
        state.decor.trunks.push({
            x: i * 170 + rand(i + 30) * 90,
            h: 120 + rand(i + 31) * 110,
            w: 26 + rand(i + 32) * 16,
            tone: rand(i + 33),
        });
    }

    for (let i = 0; i < 30; i += 1) {
        state.decor.fireflies.push({
            x: i * 180 + rand(i + 50) * 110,
            y: 100 + rand(i + 51) * 180,
            phase: rand(i + 52) * Math.PI * 2,
            drift: 18 + rand(i + 53) * 18,
            speed: 0.8 + rand(i + 54) * 1.4,
        });
    }
}

function buildLevel() {
    state.solids = [
        makeSolid(0, 460, 840, 100, "ground"),
        makeSolid(960, 460, 940, 100, "ground"),
        makeSolid(2060, 460, 940, 100, "ground"),
        makeSolid(3150, 460, 720, 100, "ground"),
        makeSolid(4000, 460, 1400, 100, "ground"),

        makeSolid(240, 370, 120, 20),
        makeSolid(430, 310, 150, 20),
        makeSolid(680, 340, 140, 20),
        makeSolid(1050, 370, 130, 20),
        makeSolid(1240, 310, 140, 20),
        makeSolid(1460, 250, 150, 20),
        makeSolid(1730, 295, 150, 20),
        makeSolid(2190, 360, 150, 20),
        makeSolid(2390, 300, 130, 20),
        makeSolid(2600, 240, 150, 20),
        makeSolid(2830, 320, 170, 20),
        makeSolid(3290, 350, 120, 20),
        makeSolid(3490, 285, 120, 20),
        makeSolid(3680, 220, 170, 20),
        makeSolid(4130, 340, 150, 20),
        makeSolid(4400, 275, 120, 20),
        makeSolid(4630, 220, 140, 20),
        makeSolid(4880, 300, 160, 20),
    ];

    state.hazards = [
        makeHazard(548, 426, 68, 34),
        makeHazard(708, 426, 68, 34),
        makeHazard(1120, 426, 70, 34),
        makeHazard(1540, 426, 70, 34),
        makeHazard(2230, 426, 76, 34),
        makeHazard(2718, 426, 76, 34),
        makeHazard(3330, 426, 76, 34),
        makeHazard(4230, 426, 76, 34),
        makeHazard(4488, 426, 76, 34),
        makeHazard(4730, 426, 76, 34),
    ];

    state.bouncePads = [
        makeBouncePad(1782, 275, -18),
        makeBouncePad(2940, 440, -17),
        makeBouncePad(4932, 280, -16.5),
    ];

    state.pickups = [
        makePickup(285, 330),
        makePickup(505, 270),
        makePickup(735, 300),
        makePickup(1095, 332),
        makePickup(1305, 270),
        makePickup(1518, 208, 2),
        makePickup(1770, 254),
        makePickup(2240, 320),
        makePickup(2452, 260),
        makePickup(2672, 198, 2),
        makePickup(2888, 280),
        makePickup(3342, 312),
        makePickup(3542, 246),
        makePickup(3760, 180, 2),
        makePickup(4186, 302),
        makePickup(4460, 238),
        makePickup(4685, 182),
        makePickup(4956, 262, 2),
    ];

    state.checkpoints = [
        makeCheckpoint(1670, 372, "Fern Camp"),
        makeCheckpoint(3600, 372, "Canopy Gate"),
    ];

    state.enemies = [
        new Snake(1160, 432, 1020, 1360),
        new Snake(2430, 432, 2320, 2710),
        new Snake(3410, 432, 3240, 3610),
        new Snake(4560, 432, 4400, 4750),
    ];

    state.coconuts = [
        new CoconutTrap(1490, 126),
        new CoconutTrap(2860, 122),
        new CoconutTrap(4380, 120),
    ];

    state.goal = { x: 5220, y: 300, w: 96, h: 160 };
    buildDecor();
}

function resetRun() {
    buildLevel();
    state.score = 0;
    state.lives = 3;
    state.cameraX = 0;
    state.cameraShake = 0;
    state.invulnerable = 0;
    state.particles = [];
    state.spawnPoint = { x: 70, y: 320 };
    player.spawn(state.spawnPoint);
    updateHud();
    setStatus("Reach the sun shrine.", 240);
}

function startGame() {
    resetRun();
    state.mode = "playing";
    startScreen.classList.add("hidden");
    endScreen.classList.add("hidden");
    endTitle.classList.remove("win-text");
}

function endGame(victory) {
    state.mode = victory ? "win" : "gameover";
    endTitle.textContent = victory ? "Shrine Reached" : "Game Over";
    endMsg.textContent = victory
        ? "You crossed the jungle and claimed the sun shrine."
        : "The jungle pushed you back before the shrine.";
    endTitle.classList.toggle("win-text", victory);
    finalScore.textContent = String(state.score);
    endScreen.classList.remove("hidden");
    setStatus(victory ? "Victory run complete." : "The run is over.", 9999);
}

function updateHud() {
    scoreVal.textContent = String(state.score);
    livesVal.textContent = String(state.lives);
    stageVal.textContent = getStageData(player.x).name;
}

function getStageData(x) {
    return STAGES.find((stage) => x < stage.until) || STAGES[STAGES.length - 1];
}

function collectPickup(pickup) {
    pickup.collected = true;
    state.score += pickup.value * 10;
    updateHud();
    addParticles(pickup.x, pickup.y, pickup.value > 1 ? 14 : 8, {
        color: "#ffd56d",
        colorAlt: "#fff1c8",
        gravity: 0.08,
        speed: 2.2,
        life: 24,
    });
    if (pickup.value > 1) {
        setStatus("Golden berry found. Score boosted.", 120);
    }
}

function hitPlayer(reason) {
    if (state.mode !== "playing" || state.invulnerable > 0) {
        return;
    }

    state.lives -= 1;
    updateHud();
    state.cameraShake = 16;
    state.invulnerable = 120;
    addParticles(player.x + player.w / 2, player.y + player.h / 2, 18, {
        color: "#ff8f76",
        colorAlt: "#ffd1a8",
        gravity: 0.12,
        speed: 3.8,
        life: 26,
    });

    if (state.lives <= 0) {
        endGame(false);
        return;
    }

    player.spawn(state.spawnPoint);
    setStatus(reason, 150);
}

function updateGame() {
    if (state.mode !== "playing") {
        return;
    }

    player.update();

    if (player.y > canvas.height + 180) {
        hitPlayer("You fell. Respawning at the last checkpoint.");
        return;
    }

    for (const enemy of state.enemies) {
        enemy.update();
        if (!enemy.alive) {
            continue;
        }
        if (rectsOverlap(player, enemy)) {
            const playerBottom = player.y + player.h;
            if (player.vy > 0 && player.prevY + player.h <= enemy.y + 10) {
                enemy.alive = false;
                player.vy = -9.2;
                player.airJumpAvailable = true;
                state.score += 20;
                updateHud();
                addParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 12, {
                    color: "#6ad564",
                    colorAlt: "#ffe7a0",
                    speed: 2.8,
                    gravity: 0.08,
                    life: 24,
                });
            } else if (playerBottom > enemy.y + 4) {
                hitPlayer("Snake bite. Respawning at the last checkpoint.");
                return;
            }
        }
    }

    for (const coconut of state.coconuts) {
        coconut.update();
        if (coconut.active && rectsOverlap(player, coconut)) {
            hitPlayer("Falling coconut. Respawning at the last checkpoint.");
            return;
        }
    }

    for (const hazard of state.hazards) {
        if (rectsOverlap(player, hazard)) {
            hitPlayer("Thorns hurt. Respawning at the last checkpoint.");
            return;
        }
    }

    for (const pad of state.bouncePads) {
        const wasAbove = player.prevY + player.h <= pad.y + 8;
        if (rectsOverlap(player, pad) && player.vy >= 0 && wasAbove) {
            player.y = pad.y - player.h;
            player.vy = pad.power;
            player.onGround = false;
            player.airJumpAvailable = true;
            addParticles(pad.x + pad.w / 2, pad.y + 8, 16, {
                color: "#fff4b0",
                colorAlt: "#98e86a",
                gravity: 0.05,
                speed: 3.2,
                life: 28,
            });
            setStatus("Spring lily boost.", 50);
        }
    }

    for (const pickup of state.pickups) {
        if (!pickup.collected && rectsOverlap(player, { x: pickup.x - pickup.r, y: pickup.y - pickup.r, w: pickup.r * 2, h: pickup.r * 2 })) {
            collectPickup(pickup);
        }
    }

    for (const checkpoint of state.checkpoints) {
        const trigger = { x: checkpoint.x - 12, y: checkpoint.y, w: checkpoint.w + 24, h: checkpoint.h };
        if (!checkpoint.active && rectsOverlap(player, trigger)) {
            checkpoint.active = true;
            state.spawnPoint = { x: checkpoint.x + 18, y: checkpoint.y - 52 };
            addParticles(checkpoint.x + 18, checkpoint.y + 18, 18, {
                color: "#ffe9a0",
                colorAlt: "#7bd95d",
                gravity: 0.02,
                speed: 3.1,
                life: 30,
            });
            setStatus(`Checkpoint reached: ${checkpoint.label}.`, 180);
        }
    }

    if (rectsOverlap(player, state.goal)) {
        endGame(true);
    }

    if (state.invulnerable > 0) {
        state.invulnerable -= 1;
    }
    if (state.messageTimer > 0) {
        state.messageTimer -= 1;
        if (state.messageTimer === 0 && state.mode === "playing") {
            setStatus(getStageData(player.x).tip, 150);
        }
    }

    const stage = getStageData(player.x);
    if (stage.name !== stageVal.textContent && state.messageTimer < 45) {
        setStatus(stage.tip, 160);
    }

    const targetCamera = clamp(player.x - canvas.width * 0.36, 0, WORLD.width - canvas.width);
    state.cameraX += (targetCamera - state.cameraX) * 0.1;
    state.cameraShake *= 0.78;
    updateHud();
}

function updateParticles() {
    state.particles = state.particles.filter((particle) => particle.life > 0);
    for (const particle of state.particles) {
        particle.life -= 1;
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += particle.gravity;
        particle.vx *= 0.99;
    }
}

function drawBackground(time, cameraX) {
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, "#0f2f2f");
    sky.addColorStop(0.5, "#21514d");
    sky.addColorStop(1, "#11251d");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const glow = ctx.createRadialGradient(740, 90, 20, 740, 90, 180);
    glow.addColorStop(0, "rgba(255, 218, 113, 0.9)");
    glow.addColorStop(0.5, "rgba(255, 218, 113, 0.15)");
    glow.addColorStop(1, "rgba(255, 218, 113, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(560, -40, 360, 320);

    for (const canopy of state.decor.canopies) {
        const x = canopy.x - cameraX * canopy.speed;
        ctx.fillStyle = `rgba(16, 48, 33, ${canopy.alpha})`;
        ctx.beginPath();
        ctx.arc(x, canopy.y, canopy.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    for (const firefly of state.decor.fireflies) {
        const x = firefly.x - cameraX * 0.18 + Math.sin(time / 320 + firefly.phase) * firefly.drift;
        const y = firefly.y + Math.cos((time / 270) * firefly.speed + firefly.phase) * 14;
        const alpha = 0.35 + Math.sin(time / 140 + firefly.phase) * 0.25;
        ctx.fillStyle = `rgba(255, 241, 165, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#173923";
    ctx.fillRect(0, WORLD.floorY, canvas.width, canvas.height - WORLD.floorY);

    for (const trunk of state.decor.trunks) {
        const x = trunk.x - cameraX * 0.35;
        ctx.fillStyle = trunk.tone > 0.5 ? "rgba(31, 60, 33, 0.42)" : "rgba(24, 45, 25, 0.36)";
        ctx.fillRect(x, WORLD.floorY - trunk.h, trunk.w, trunk.h + 80);
        ctx.fillStyle = "rgba(80, 130, 67, 0.18)";
        ctx.beginPath();
        ctx.arc(x + trunk.w / 2, WORLD.floorY - trunk.h, trunk.w * 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawSolid(solid) {
    const sx = solid.x - state.renderCameraX;
    if (sx > canvas.width || sx + solid.w < -10) {
        return;
    }

    ctx.fillStyle = solid.bodyColor;
    ctx.fillRect(sx, solid.y, solid.w, solid.h);
    ctx.fillStyle = solid.topColor;
    ctx.fillRect(sx, solid.y, solid.w, Math.min(12, solid.h));

    if (solid.kind === "ground") {
        ctx.fillStyle = "rgba(171, 220, 112, 0.35)";
        for (let i = 0; i < solid.w; i += 18) {
            const height = 6 + Math.sin((solid.x + i) * 0.05) * 4;
            ctx.fillRect(sx + i, solid.y - 2, 2, height);
        }
    } else {
        ctx.fillStyle = "#845f3a";
        for (let i = 12; i < solid.w; i += 26) {
            ctx.fillRect(sx + i, solid.y + 6, 4, solid.h - 10);
        }
    }
}

function drawHazard(hazard, time) {
    const sx = hazard.x - state.renderCameraX;
    if (sx > canvas.width || sx + hazard.w < -10) {
        return;
    }

    const spikes = Math.max(4, Math.floor(hazard.w / 16));
    ctx.fillStyle = "#dce98a";
    for (let i = 0; i < spikes; i += 1) {
        const px = sx + (i * hazard.w) / spikes;
        const sway = Math.sin(time / 180 + hazard.x * 0.04 + i) * 2;
        ctx.beginPath();
        ctx.moveTo(px, hazard.y + hazard.h);
        ctx.lineTo(px + hazard.w / spikes / 2, hazard.y + sway);
        ctx.lineTo(px + hazard.w / spikes, hazard.y + hazard.h);
        ctx.closePath();
        ctx.fill();
    }
}

function drawPickup(pickup, time) {
    if (pickup.collected) {
        return;
    }

    const bob = Math.sin(time / 180 + pickup.x * 0.08) * 5;
    const sx = pickup.x - state.renderCameraX;
    const sy = pickup.y + bob;

    ctx.fillStyle = pickup.value > 1 ? "#ffd35a" : "#d9483b";
    ctx.beginPath();
    ctx.arc(sx, sy, pickup.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fff2b6";
    ctx.beginPath();
    ctx.arc(sx - pickup.r * 0.3, sy - pickup.r * 0.25, pickup.r * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8fd56d";
    ctx.beginPath();
    ctx.ellipse(sx + pickup.r * 0.35, sy - pickup.r * 0.85, pickup.r * 0.55, pickup.r * 0.25, -0.35, 0, Math.PI * 2);
    ctx.fill();
}

function drawCheckpoint(checkpoint, time) {
    const sx = checkpoint.x - state.renderCameraX;
    if (sx > canvas.width + 40 || sx + checkpoint.w < -40) {
        return;
    }

    ctx.fillStyle = "#5c442c";
    ctx.fillRect(sx, checkpoint.y, 10, checkpoint.h);

    ctx.fillStyle = checkpoint.active ? "#ffe06e" : "#3d6f4d";
    ctx.beginPath();
    ctx.moveTo(sx + 10, checkpoint.y + 10);
    ctx.lineTo(sx + checkpoint.w, checkpoint.y + 22);
    ctx.lineTo(sx + 10, checkpoint.y + 34);
    ctx.closePath();
    ctx.fill();

    if (checkpoint.active) {
        ctx.fillStyle = "rgba(255, 232, 130, 0.24)";
        ctx.beginPath();
        ctx.arc(sx + 18, checkpoint.y + 18 + Math.sin(time / 120) * 2, 26, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawBouncePad(pad, time) {
    const sx = pad.x - state.renderCameraX;
    if (sx > canvas.width + 50 || sx + pad.w < -50) {
        return;
    }

    const pulse = 0.92 + Math.sin(time / 120 + pad.pulse) * 0.08;
    ctx.save();
    ctx.translate(sx + pad.w / 2, pad.y + pad.h / 2);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#f2cd5a";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#85d95f";
    for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI * 2 * i) / 6;
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.ellipse(0, -12, 7, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}

function drawGoal(goal) {
    const sx = goal.x - state.renderCameraX;
    if (sx > canvas.width + 120 || sx + goal.w < -120) {
        return;
    }

    ctx.fillStyle = "#5c442c";
    ctx.fillRect(sx, goal.y + 42, 16, 118);
    ctx.fillRect(sx + goal.w - 16, goal.y + 42, 16, 118);

    ctx.fillStyle = "#d6b157";
    ctx.fillRect(sx + 18, goal.y + 18, goal.w - 36, 24);
    ctx.beginPath();
    ctx.arc(sx + goal.w / 2, goal.y + 42, goal.w / 2 - 12, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = "#fff1b4";
    ctx.beginPath();
    ctx.arc(sx + goal.w / 2, goal.y + 58, 10, 0, Math.PI * 2);
    ctx.fill();
}

function drawParticles() {
    for (const particle of state.particles) {
        const alpha = clamp(particle.life / particle.maxLife, 0, 1);
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(particle.x - state.renderCameraX, particle.y, particle.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

function draw() {
    const time = performance.now();
    const shakeX = state.cameraShake > 0 ? (Math.random() - 0.5) * state.cameraShake : 0;
    const cameraX = state.cameraX + shakeX;
    state.renderCameraX = cameraX;
    drawBackground(time, cameraX);

    for (const solid of state.solids) {
        drawSolid(solid);
    }

    for (const checkpoint of state.checkpoints) {
        drawCheckpoint(checkpoint, time);
    }

    for (const pad of state.bouncePads) {
        drawBouncePad(pad, time);
    }

    for (const hazard of state.hazards) {
        drawHazard(hazard, time);
    }

    for (const pickup of state.pickups) {
        drawPickup(pickup, time);
    }

    for (const coconut of state.coconuts) {
        coconut.draw(cameraX, time);
    }

    for (const enemy of state.enemies) {
        enemy.draw(cameraX);
    }

    drawGoal(state.goal);
    player.draw(cameraX, time);
    drawParticles();
}

function gameLoop() {
    updateGame();
    updateParticles();
    draw();
    input.jumpPressed = false;
    requestAnimationFrame(gameLoop);
}

function setKeyState(code, isDown) {
    if (code === "ArrowLeft" || code === "KeyA") {
        input.left = isDown;
    }
    if (code === "ArrowRight" || code === "KeyD") {
        input.right = isDown;
    }
    if (code === "ArrowUp" || code === "KeyW" || code === "Space") {
        input.jumpHeld = isDown;
        if (isDown) {
            input.jumpPressed = true;
        }
    }
}

window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
        event.preventDefault();
    }
    setKeyState(event.code, true);
});

window.addEventListener("keyup", (event) => {
    setKeyState(event.code, false);
});

function setupTouchButton(id, handlers) {
    const element = document.getElementById(id);
    const stop = (event) => {
        event.preventDefault();
        event.stopPropagation();
    };

    element.addEventListener("pointerdown", (event) => {
        stop(event);
        handlers(true);
    });
    element.addEventListener("pointerup", (event) => {
        stop(event);
        handlers(false);
    });
    element.addEventListener("pointerleave", (event) => {
        stop(event);
        handlers(false);
    });
    element.addEventListener("pointercancel", (event) => {
        stop(event);
        handlers(false);
    });
}

setupTouchButton("left-btn", (isDown) => {
    input.left = isDown;
});

setupTouchButton("right-btn", (isDown) => {
    input.right = isDown;
});

setupTouchButton("jump-btn", (isDown) => {
    input.jumpHeld = isDown;
    if (isDown) {
        input.jumpPressed = true;
    }
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);

buildLevel();
updateHud();
setStatus("Reach the sun shrine.", 9999);
gameLoop();
