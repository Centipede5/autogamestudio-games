import { CONFIG, ITEM_POOL, ROOM_NAMES, ROOM_TINTS } from "./game-data.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
    hpFill: document.getElementById("hp-fill"),
    hpText: document.getElementById("hp-text"),
    floor: document.getElementById("floor-num"),
    damage: document.getElementById("stat-dmg"),
    speed: document.getElementById("stat-spd"),
    relics: document.getElementById("stat-relics"),
    room: document.getElementById("room-label"),
    objective: document.getElementById("objective-text"),
    minimap: document.getElementById("minimap"),
    banner: document.getElementById("pickup-banner"),
    log: document.getElementById("log"),
    gameOver: document.getElementById("game-over"),
    finalFloor: document.getElementById("final-floor"),
    restart: document.getElementById("restart-button"),
    movePad: document.getElementById("move-pad"),
    moveThumb: document.getElementById("move-thumb"),
    aimPad: document.getElementById("aim-pad"),
    aimThumb: document.getElementById("aim-thumb")
};

canvas.width = CONFIG.roomWidth * CONFIG.tileSize;
canvas.height = CONFIG.roomHeight * CONFIG.tileSize;

const ROOM_CENTER = {
    x: canvas.width / 2,
    y: canvas.height / 2
};

const ELITE_HIGHLIGHT = "#fbbf24";

function createPlayer() {
    return {
        x: ROOM_CENTER.x,
        y: ROOM_CENTER.y,
        radius: 14,
        hp: 4,
        maxHp: 4,
        speed: 3.6,
        damage: 3,
        fireRate: 260,
        shotSpeed: 9,
        shotLife: 56,
        pierce: 0,
        spreadPairs: 0,
        clearHeal: 0,
        relics: 0,
        lastFire: 0,
        invulnUntil: 0
    };
}

function createTouchState() {
    return {
        pointerId: null,
        active: false,
        vectorX: 0,
        vectorY: 0,
        knobX: 0,
        knobY: 0
    };
}

const gameState = {
    active: true,
    floor: 1,
    map: {},
    currentRoom: null,
    keys: {},
    particles: [],
    rings: [],
    pointer: {
        inside: false,
        firing: false,
        x: ROOM_CENTER.x,
        y: ROOM_CENTER.y
    },
    touch: {
        move: createTouchState(),
        aim: createTouchState()
    },
    player: createPlayer(),
    shake: 0,
    bannerTimer: 0,
    lastTick: 0
};

function rand(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
}

function normalize(x, y) {
    const length = Math.hypot(x, y);
    if (!length) {
        return { x: 0, y: 0, length: 0 };
    }
    return { x: x / length, y: y / length, length };
}

function weightedPick(entries) {
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = Math.random() * total;
    for (const entry of entries) {
        roll -= entry.weight;
        if (roll <= 0) {
            return entry;
        }
    }
    return entries[entries.length - 1];
}

function getRoomName(room) {
    if (room.type === "combat" && room.elite) {
        return "Elite Chamber";
    }
    return ROOM_NAMES[room.type] || "Unknown";
}

function getRoomObjective(room) {
    if (room.type === "start") {
        return gameState.floor === 1
            ? "Choose a door, clear rooms, and hunt the boss."
            : "Use the map to route toward treasure or the boss.";
    }

    if (room.type === "treasure") {
        return room.items.length ? "Claim the treasure relic before moving on." : "Treasure secured. Use the open doors to keep routing.";
    }

    if (room.type === "boss") {
        if (!room.cleared) {
            return "Boss room. Dodge the volleys and finish the heart.";
        }
        return room.items.length
            ? "Claim the rare relic, then step into the trapdoor."
            : "Step into the trapdoor to descend.";
    }

    if (!room.cleared) {
        const enemyCount = room.enemies.length;
        if (room.elite) {
            return `Elite chamber: defeat ${enemyCount} empowered foe${enemyCount === 1 ? "" : "s"} for a rare relic.`;
        }
        return `Clear ${enemyCount} foe${enemyCount === 1 ? "" : "s"} to unlock the doors.`;
    }

    return room.items.length ? "Room clear. Grab the relic before you leave." : "Doors open. Push deeper into the floor.";
}

function spawnRing(x, y, color, maxRadius, life, lineWidth, fillAlpha = 0) {
    gameState.rings.push({
        x,
        y,
        color,
        radius: 4,
        maxRadius,
        life,
        maxLife: life,
        lineWidth,
        fillAlpha
    });
}

function findSpawnPoint() {
    for (let attempt = 0; attempt < 30; attempt += 1) {
        const x = rand(CONFIG.wallPadding + 36, canvas.width - CONFIG.wallPadding - 36);
        const y = rand(CONFIG.wallPadding + 36, canvas.height - CONFIG.wallPadding - 36);
        if (distance(x, y, ROOM_CENTER.x, ROOM_CENTER.y) > 150) {
            return { x, y };
        }
    }

    return {
        x: rand(CONFIG.wallPadding + 36, canvas.width - CONFIG.wallPadding - 36),
        y: rand(CONFIG.wallPadding + 36, canvas.height - CONFIG.wallPadding - 36)
    };
}

function createEnemy(kind) {
    const spawn = findSpawnPoint();

    if (kind === "boss") {
        const bossHp = 28 + gameState.floor * 11;
        return {
            kind,
            x: ROOM_CENTER.x,
            y: CONFIG.wallPadding + 110,
            radius: 30,
            hp: bossHp,
            maxHp: bossHp,
            speed: 1.05 + gameState.floor * 0.04,
            contactDamage: 1,
            nextShot: performance.now() + 900,
            orbitDir: 1,
            phase: 0,
            flash: 0
        };
    }

    const base = {
        crawler: { radius: 15, hp: 7 + gameState.floor * 1.2, speed: 1.85 + gameState.floor * 0.08, contactDamage: 0.5, nextShot: Infinity, orbitDir: 1 },
        gunner: { radius: 16, hp: 6 + gameState.floor, speed: 1.2 + gameState.floor * 0.05, contactDamage: 0.5, nextShot: performance.now() + rand(400, 900), orbitDir: 1 },
        skitter: { radius: 14, hp: 6 + gameState.floor * 0.9, speed: 1.55 + gameState.floor * 0.06, contactDamage: 0.5, nextShot: performance.now() + rand(700, 1200), orbitDir: Math.random() < 0.5 ? -1 : 1 },
        brute: { radius: 22, hp: 12 + gameState.floor * 1.8, speed: 1 + gameState.floor * 0.03, contactDamage: 1, nextShot: Infinity, orbitDir: 1 }
    }[kind];

    return {
        kind,
        x: spawn.x,
        y: spawn.y,
        radius: base.radius,
        hp: base.hp,
        maxHp: base.hp,
        speed: base.speed,
        contactDamage: base.contactDamage,
        nextShot: base.nextShot,
        orbitDir: base.orbitDir,
        flash: 0
    };
}

function empowerEnemy(enemy) {
    enemy.elite = true;
    enemy.hp *= 1.4;
    enemy.maxHp *= 1.4;
    enemy.speed *= 1.12;
    enemy.contactDamage += 0.25;
    if (Number.isFinite(enemy.nextShot)) {
        enemy.nextShot -= 140;
    }
    return enemy;
}

function pickEnemyType() {
    const options = [
        { kind: "crawler", weight: 4 },
        { kind: "gunner", weight: 3 }
    ];
    if (gameState.floor >= 2) {
        options.push({ kind: "skitter", weight: 2 });
    }
    if (gameState.floor >= 3) {
        options.push({ kind: "brute", weight: 2 });
    }
    return weightedPick(options).kind;
}

function populateCombatRoom(room) {
    const count = rand(2, 2 + Math.min(3, Math.floor((gameState.floor + 1) / 2)));
    for (let index = 0; index < count; index += 1) {
        room.enemies.push(createEnemy(pickEnemyType()));
    }
}

function makeEliteRoom(room) {
    room.elite = true;
    room.enemies = room.enemies.map((enemy) => empowerEnemy(enemy));
    room.enemies.push(empowerEnemy(createEnemy(pickEnemyType())));
}

function createRoom(x, y, type) {
    const room = {
        x,
        y,
        type,
        elite: false,
        enemies: [],
        items: [],
        bullets: [],
        enemyBullets: [],
        cleared: type === "start" || type === "treasure",
        doors: { top: false, bottom: false, left: false, right: false },
        trapdoor: false,
        visited: false,
        lootDropped: false
    };

    if (type === "combat") {
        populateCombatRoom(room);
    } else if (type === "boss") {
        room.enemies.push(createEnemy("boss"));
    }

    return room;
}

function connectRooms(x1, y1, x2, y2, direction) {
    const first = gameState.map[`${x1},${y1}`];
    const second = gameState.map[`${x2},${y2}`];

    if (direction === "top") {
        first.doors.top = true;
        second.doors.bottom = true;
    }
    if (direction === "bottom") {
        first.doors.bottom = true;
        second.doors.top = true;
    }
    if (direction === "left") {
        first.doors.left = true;
        second.doors.right = true;
    }
    if (direction === "right") {
        first.doors.right = true;
        second.doors.left = true;
    }
}

function createItem(rarity, x, y) {
    const pool = ITEM_POOL.filter((item) => item.minFloor <= gameState.floor && item.rarity === rarity);
    const fallbackPool = ITEM_POOL.filter((item) => item.minFloor <= gameState.floor && item.rarity === "common");
    const sourcePool = pool.length ? pool : fallbackPool;
    const picked = weightedPick(sourcePool);

    return {
        ...picked,
        x,
        y,
        radius: 15,
        phase: Math.random() * Math.PI * 2
    };
}

function dropItem(room, rarity, x, y) {
    room.items.push(createItem(rarity, x, y));
    room.lootDropped = true;
}

function generateFloor() {
    gameState.map = {};
    const roomCount = 6 + gameState.floor * 2;
    const coords = [{ x: 0, y: 0 }];
    gameState.map["0,0"] = createRoom(0, 0, "start");

    while (Object.keys(gameState.map).length < roomCount) {
        const source = coords[rand(0, coords.length - 1)];
        const direction = ["top", "bottom", "left", "right"][rand(0, 3)];
        let nextX = source.x;
        let nextY = source.y;

        if (direction === "top") {
            nextY -= 1;
        } else if (direction === "bottom") {
            nextY += 1;
        } else if (direction === "left") {
            nextX -= 1;
        } else {
            nextX += 1;
        }

        const key = `${nextX},${nextY}`;
        if (!gameState.map[key]) {
            const type = Object.keys(gameState.map).length === roomCount - 1 ? "boss" : "combat";
            gameState.map[key] = createRoom(nextX, nextY, type);
            coords.push({ x: nextX, y: nextY });
            connectRooms(source.x, source.y, nextX, nextY, direction);
        }
    }

    if (gameState.floor >= 2) {
        const treasureCandidates = Object.values(gameState.map).filter(
            (room) => room.type === "combat" && Math.abs(room.x) + Math.abs(room.y) >= 2
        );
        if (treasureCandidates.length) {
            const treasureRoom = treasureCandidates[rand(0, treasureCandidates.length - 1)];
            treasureRoom.type = "treasure";
            treasureRoom.enemies = [];
            treasureRoom.cleared = true;
            treasureRoom.items = [createItem(gameState.floor >= 3 ? "rare" : "common", ROOM_CENTER.x, ROOM_CENTER.y)];
        }
    }

    if (gameState.floor >= 3) {
        const eliteCandidates = Object.values(gameState.map).filter(
            (room) => room.type === "combat" && Math.abs(room.x) + Math.abs(room.y) >= 2
        );
        if (eliteCandidates.length) {
            makeEliteRoom(eliteCandidates[rand(0, eliteCandidates.length - 1)]);
        }
    }

    gameState.currentRoom = gameState.map["0,0"];
    gameState.player.x = ROOM_CENTER.x;
    gameState.player.y = ROOM_CENTER.y;
    gameState.currentRoom.visited = true;
    updateUi();
}

function addLog(message) {
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.textContent = message;
    ui.log.prepend(entry);
    while (ui.log.children.length > CONFIG.maxLogEntries) {
        ui.log.removeChild(ui.log.lastChild);
    }
}

function showBanner(message) {
    ui.banner.textContent = message;
    ui.banner.classList.add("is-visible");
    gameState.bannerTimer = 1600;
}

function renderMinimap() {
    const rooms = Object.values(gameState.map);
    if (!rooms.length) {
        ui.minimap.replaceChildren();
        return;
    }

    const xs = rooms.map((room) => room.x);
    const ys = rooms.map((room) => room.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    ui.minimap.style.gridTemplateColumns = `repeat(${maxX - minX + 1}, 0.8rem)`;
    ui.minimap.replaceChildren();

    for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
            const room = gameState.map[`${x},${y}`];
            const cell = document.createElement("div");
            cell.className = "minimap-cell";

            if (!room) {
                cell.style.visibility = "hidden";
                ui.minimap.appendChild(cell);
                continue;
            }

            cell.classList.add(`is-${room.type}`);
            if (room.elite) {
                cell.classList.add("is-elite");
            }
            if (room === gameState.currentRoom) {
                cell.classList.add("is-current");
            }
            if (room.cleared && room.type === "combat") {
                cell.style.background = "rgba(74, 222, 128, 0.38)";
            }
            if (!room.visited && room !== gameState.currentRoom) {
                cell.style.opacity = "0.55";
            }
            cell.title = getRoomName(room);
            ui.minimap.appendChild(cell);
        }
    }
}

function updateUi() {
    const player = gameState.player;
    const hpPercent = clamp(player.hp / player.maxHp, 0, 1) * 100;
    ui.hpFill.style.width = `${hpPercent}%`;
    ui.hpText.textContent = `${player.hp.toFixed(1).replace(".0", "")} / ${player.maxHp.toFixed(1).replace(".0", "")} HP`;
    ui.floor.textContent = String(gameState.floor);
    ui.damage.textContent = player.damage.toFixed(1);
    ui.speed.textContent = player.speed.toFixed(2);
    ui.relics.textContent = String(player.relics);
    ui.room.textContent = getRoomName(gameState.currentRoom);
    ui.objective.textContent = getRoomObjective(gameState.currentRoom);
    renderMinimap();
}

function applyItem(item) {
    const player = gameState.player;
    player.damage += item.damage || 0;
    player.speed = Math.max(2.4, player.speed + (item.speed || 0));
    player.maxHp += item.maxHp || 0;
    player.hp = Math.min(player.maxHp, player.hp + (item.heal || 0) + (item.maxHp || 0));
    player.fireRate = Math.max(115, player.fireRate + (item.fireRate || 0));
    player.pierce += item.pierce || 0;
    player.spreadPairs += item.spreadPairs || 0;
    player.clearHeal += item.clearHeal || 0;
    player.relics += 1;

    showBanner(`${item.name}: ${item.text}`);
    addLog(`Relic claimed: ${item.name}.`);
    spawnParticles(item.x, item.y, item.color, 16, 3.4);
    gameState.shake = Math.max(gameState.shake, 6);
    updateUi();
}

function bindCanvasPointer() {
    const updatePointer = (event) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        gameState.pointer.x = (event.clientX - rect.left) * scaleX;
        gameState.pointer.y = (event.clientY - rect.top) * scaleY;
    };

    canvas.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
            return;
        }
        updatePointer(event);
        gameState.pointer.inside = true;
    });

    canvas.addEventListener("pointerdown", (event) => {
        if (event.pointerType === "touch") {
            return;
        }
        updatePointer(event);
        gameState.pointer.inside = true;
        gameState.pointer.firing = true;
    });

    window.addEventListener("pointerup", (event) => {
        if (event.pointerType === "touch") {
            return;
        }
        gameState.pointer.firing = false;
    });

    canvas.addEventListener("pointerleave", () => {
        gameState.pointer.inside = false;
        gameState.pointer.firing = false;
    });
}

function bindVirtualPad(element, thumb, targetState) {
    const maxOffset = 34;

    function resetPad() {
        targetState.pointerId = null;
        targetState.active = false;
        targetState.vectorX = 0;
        targetState.vectorY = 0;
        targetState.knobX = 0;
        targetState.knobY = 0;
        thumb.style.transform = "translate(-50%, -50%)";
    }

    function updatePad(clientX, clientY) {
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const dx = clientX - centerX;
        const dy = clientY - centerY;
        const length = Math.hypot(dx, dy);
        const limited = Math.min(maxOffset, length);
        const nx = length ? dx / length : 0;
        const ny = length ? dy / length : 0;
        targetState.active = true;
        targetState.vectorX = nx * (limited / maxOffset);
        targetState.vectorY = ny * (limited / maxOffset);
        targetState.knobX = nx * limited;
        targetState.knobY = ny * limited;
        thumb.style.transform = `translate(calc(-50% + ${targetState.knobX}px), calc(-50% + ${targetState.knobY}px))`;
    }

    element.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        targetState.pointerId = event.pointerId;
        updatePad(event.clientX, event.clientY);
        element.setPointerCapture(event.pointerId);
    });

    element.addEventListener("pointermove", (event) => {
        if (targetState.pointerId !== event.pointerId) {
            return;
        }
        event.preventDefault();
        updatePad(event.clientX, event.clientY);
    });

    const release = (event) => {
        if (targetState.pointerId !== event.pointerId) {
            return;
        }
        resetPad();
    };

    element.addEventListener("pointerup", release);
    element.addEventListener("pointercancel", release);
    element.addEventListener("lostpointercapture", resetPad);
}

function bindInputs() {
    const blocked = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"]);

    window.addEventListener("keydown", (event) => {
        if (blocked.has(event.code)) {
            event.preventDefault();
        }
        gameState.keys[event.code] = true;
    });

    window.addEventListener("keyup", (event) => {
        gameState.keys[event.code] = false;
    });

    bindCanvasPointer();
    bindVirtualPad(ui.movePad, ui.moveThumb, gameState.touch.move);
    bindVirtualPad(ui.aimPad, ui.aimThumb, gameState.touch.aim);
    ui.restart.addEventListener("click", () => window.location.reload());
}

function getMoveVector() {
    let x = 0;
    let y = 0;

    if (gameState.keys.KeyW) {
        y -= 1;
    }
    if (gameState.keys.KeyS) {
        y += 1;
    }
    if (gameState.keys.KeyA) {
        x -= 1;
    }
    if (gameState.keys.KeyD) {
        x += 1;
    }

    x += gameState.touch.move.vectorX;
    y += gameState.touch.move.vectorY;
    return normalize(x, y);
}

function getAimVector() {
    let x = 0;
    let y = 0;
    let firing = false;

    if (gameState.touch.aim.active) {
        x = gameState.touch.aim.vectorX;
        y = gameState.touch.aim.vectorY;
        firing = Math.hypot(x, y) > 0.2;
    } else {
        if (gameState.keys.ArrowUp) {
            y -= 1;
        }
        if (gameState.keys.ArrowDown) {
            y += 1;
        }
        if (gameState.keys.ArrowLeft) {
            x -= 1;
        }
        if (gameState.keys.ArrowRight) {
            x += 1;
        }

        if (x || y) {
            firing = true;
        } else if (gameState.pointer.inside) {
            x = gameState.pointer.x - gameState.player.x;
            y = gameState.pointer.y - gameState.player.y;
            firing = gameState.pointer.firing;
        }
    }

    return {
        ...normalize(x, y),
        firing
    };
}

function spawnParticles(x, y, color, count, speed) {
    for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + Math.random() * 0.6;
        const force = speed * (0.5 + Math.random() * 0.8);
        gameState.particles.push({
            x,
            y,
            vx: Math.cos(angle) * force,
            vy: Math.sin(angle) * force,
            life: 18 + Math.random() * 16,
            size: 2 + Math.random() * 3,
            color
        });
    }
}

function firePlayerShot(direction, now) {
    const player = gameState.player;
    const room = gameState.currentRoom;
    const shots = [{ offset: 0 }];

    for (let pair = 1; pair <= player.spreadPairs; pair += 1) {
        shots.push({ offset: 0.14 * pair });
        shots.push({ offset: -0.14 * pair });
    }

    for (const shot of shots) {
        const angle = Math.atan2(direction.y, direction.x) + shot.offset;
        room.bullets.push({
            x: player.x + Math.cos(angle) * (player.radius + 6),
            y: player.y + Math.sin(angle) * (player.radius + 6),
            vx: Math.cos(angle) * player.shotSpeed,
            vy: Math.sin(angle) * player.shotSpeed,
            life: player.shotLife,
            radius: 5,
            damage: player.damage,
            pierce: player.pierce,
            color: shot.offset === 0 ? "#f8b84e" : "#fde68a"
        });
    }

    player.lastFire = now;
    spawnParticles(player.x + direction.x * 18, player.y + direction.y * 18, "#f59e0b", 4, 1.7);
    spawnRing(player.x + direction.x * 14, player.y + direction.y * 14, "rgba(245, 158, 11, 0.7)", 20, 10, 2);
}

function createEnemyBullet(x, y, angle, speed, radius, color, damage) {
    return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius,
        color,
        damage,
        life: 95
    };
}

function handleEnemyAttack(enemy, angleToPlayer, now, room) {
    if (now < enemy.nextShot) {
        return;
    }

    const speedBonus = enemy.elite ? 0.35 : 0;
    const damageBonus = enemy.elite ? 0.25 : 0;
    const shotColor = enemy.elite ? ELITE_HIGHLIGHT : enemy.kind === "skitter" ? "#c084fc" : "#fb7185";
    spawnRing(enemy.x, enemy.y, shotColor, enemy.elite ? 34 : 24, 14, enemy.elite ? 3 : 2, enemy.elite ? 0.12 : 0.06);

    if (enemy.kind === "gunner") {
        room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer, 4.6 + speedBonus, 6, enemy.elite ? "#fdba74" : "#fb7185", 0.5 + damageBonus));
        enemy.nextShot = now + (enemy.elite ? 1175 : 1350);
        return;
    }

    if (enemy.kind === "skitter") {
        room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer - 0.18, 4.2 + speedBonus, 5, enemy.elite ? "#fcd34d" : "#c084fc", 0.5 + damageBonus));
        room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer, 4.6 + speedBonus, 5, enemy.elite ? "#fde68a" : "#d8b4fe", 0.5 + damageBonus));
        room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer + 0.18, 4.2 + speedBonus, 5, enemy.elite ? "#fcd34d" : "#c084fc", 0.5 + damageBonus));
        enemy.nextShot = now + (enemy.elite ? 1450 : 1650);
        return;
    }

    if (enemy.kind === "boss") {
        if (enemy.phase % 2 === 0) {
            for (let index = 0; index < 8; index += 1) {
                const ringAngle = (Math.PI * 2 * index) / 8 + enemy.phase * 0.15;
                room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, ringAngle, 3.2, 7, "#fb7185", 0.5));
            }
        } else {
            room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer - 0.16, 5.1, 7, "#f97316", 1));
            room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer, 5.5, 7, "#fda4af", 1));
            room.enemyBullets.push(createEnemyBullet(enemy.x, enemy.y, angleToPlayer + 0.16, 5.1, 7, "#f97316", 1));
        }
        enemy.phase += 1;
        enemy.nextShot = now + 1050;
    }
}

function updateEnemy(enemy, player, room, delta, now) {
    const direct = normalize(player.x - enemy.x, player.y - enemy.y);
    const dist = distance(player.x, player.y, enemy.x, enemy.y);
    let moveX = 0;
    let moveY = 0;

    if (enemy.kind === "crawler") {
        moveX = direct.x * enemy.speed;
        moveY = direct.y * enemy.speed;
    } else if (enemy.kind === "gunner") {
        const desired = dist > 210 ? 1 : dist < 150 ? -1 : 0;
        moveX = direct.x * enemy.speed * desired;
        moveY = direct.y * enemy.speed * desired;
        handleEnemyAttack(enemy, Math.atan2(player.y - enemy.y, player.x - enemy.x), now, room);
    } else if (enemy.kind === "skitter") {
        const tangentX = -direct.y * enemy.orbitDir;
        const tangentY = direct.x * enemy.orbitDir;
        const pull = dist > 220 ? 0.7 : dist < 120 ? -0.7 : 0.25;
        moveX = (direct.x * pull + tangentX) * enemy.speed;
        moveY = (direct.y * pull + tangentY) * enemy.speed;
        handleEnemyAttack(enemy, Math.atan2(player.y - enemy.y, player.x - enemy.x), now, room);
    } else if (enemy.kind === "brute") {
        moveX = direct.x * enemy.speed;
        moveY = direct.y * enemy.speed;
    } else if (enemy.kind === "boss") {
        const wobbleX = Math.cos(now / 600) * 1.4;
        const wobbleY = Math.sin(now / 900) * 1.1;
        moveX = direct.x * enemy.speed * 0.35 + wobbleX;
        moveY = direct.y * enemy.speed * 0.55 + wobbleY;
        handleEnemyAttack(enemy, Math.atan2(player.y - enemy.y, player.x - enemy.x), now, room);
    }

    enemy.x = clamp(enemy.x + moveX * delta, CONFIG.wallPadding + enemy.radius, canvas.width - CONFIG.wallPadding - enemy.radius);
    enemy.y = clamp(enemy.y + moveY * delta, CONFIG.wallPadding + enemy.radius, canvas.height - CONFIG.wallPadding - enemy.radius);
    enemy.flash = Math.max(0, enemy.flash - 0.08 * delta);

    if (distance(player.x, player.y, enemy.x, enemy.y) < player.radius + enemy.radius) {
        damagePlayer(enemy.contactDamage, Math.atan2(player.y - enemy.y, player.x - enemy.x));
    }
}

function handleRoomClear(room) {
    room.cleared = true;
    addLog(room.elite ? "Elite chamber cleared. Rare relic secured." : "Room cleared. Doors unlocked.");
    spawnParticles(ROOM_CENTER.x, ROOM_CENTER.y, "#4ade80", 18, 3);
    spawnRing(ROOM_CENTER.x, ROOM_CENTER.y, room.elite ? "rgba(251, 191, 36, 0.85)" : "rgba(74, 222, 128, 0.8)", room.elite ? 86 : 72, 24, 4, 0.08);
    gameState.shake = Math.max(gameState.shake, 8);

    if (room.type === "boss") {
        room.trapdoor = true;
        dropItem(room, "rare", ROOM_CENTER.x, ROOM_CENTER.y - 72);
        addLog("The floor breaks open. Claim the relic and descend.");
    } else if (room.type === "combat" && !room.lootDropped) {
        if (room.elite) {
            dropItem(room, "rare", ROOM_CENTER.x, ROOM_CENTER.y);
            showBanner("Elite relic secured.");
        } else if (Math.random() < 0.55) {
            dropItem(room, Math.random() < 0.2 && gameState.floor >= 2 ? "rare" : "common", ROOM_CENTER.x, ROOM_CENTER.y);
            addLog("A relic spills from the dust.");
        } else if (gameState.player.clearHeal > 0) {
            gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + gameState.player.clearHeal);
            addLog("Blood Charm mends your wounds.");
        } else {
            addLog("Nothing dropped. Press deeper.");
        }
    }

    updateUi();
}

function damagePlayer(amount, angleFromEnemy) {
    const player = gameState.player;
    const now = performance.now();
    if (now < player.invulnUntil || !gameState.active) {
        return;
    }

    player.hp = Math.max(0, player.hp - amount);
    player.invulnUntil = now + 850;
    player.x = clamp(player.x + Math.cos(angleFromEnemy) * 14, CONFIG.wallPadding + player.radius, canvas.width - CONFIG.wallPadding - player.radius);
    player.y = clamp(player.y + Math.sin(angleFromEnemy) * 14, CONFIG.wallPadding + player.radius, canvas.height - CONFIG.wallPadding - player.radius);
    gameState.shake = Math.max(gameState.shake, 10);
    spawnParticles(player.x, player.y, "#fb7185", 12, 2.8);
    spawnRing(player.x, player.y, "rgba(251, 113, 133, 0.75)", 38, 16, 3, 0.12);
    updateUi();

    if (player.hp <= 0) {
        gameState.active = false;
        ui.finalFloor.textContent = `You reached floor ${gameState.floor} with ${player.relics} relics.`;
        ui.gameOver.classList.remove("hidden");
        addLog("The abyss closes in.");
    }
}

function changeRoom(dx, dy, enterSide) {
    const nextRoom = gameState.map[`${gameState.currentRoom.x + dx},${gameState.currentRoom.y + dy}`];
    if (!nextRoom) {
        return;
    }

    gameState.currentRoom = nextRoom;
    gameState.currentRoom.bullets = [];
    gameState.currentRoom.enemyBullets = [];

    if (enterSide === "left") {
        gameState.player.x = CONFIG.wallPadding + 16;
    } else if (enterSide === "right") {
        gameState.player.x = canvas.width - CONFIG.wallPadding - 16;
    } else if (enterSide === "top") {
        gameState.player.y = CONFIG.wallPadding + 16;
    } else if (enterSide === "bottom") {
        gameState.player.y = canvas.height - CONFIG.wallPadding - 16;
    }

    if (!gameState.currentRoom.visited) {
        gameState.currentRoom.visited = true;
        if (gameState.currentRoom.type === "treasure") {
            addLog("You found a treasure room.");
        } else if (gameState.currentRoom.type === "boss") {
            addLog("Boss room. Stay moving.");
        } else if (gameState.currentRoom.elite) {
            addLog("Elite chamber. Expect heavier pressure, but a rare relic is guaranteed.");
        }
    }

    showBanner(`${getRoomName(gameState.currentRoom)} entered.`);
    updateUi();
}

function tryChangeRoom() {
    const room = gameState.currentRoom;
    const player = gameState.player;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    if (player.x <= CONFIG.wallPadding && room.doors.left && room.cleared && Math.abs(player.y - centerY) < 42) {
        changeRoom(-1, 0, "right");
        return true;
    }
    if (player.x >= canvas.width - CONFIG.wallPadding && room.doors.right && room.cleared && Math.abs(player.y - centerY) < 42) {
        changeRoom(1, 0, "left");
        return true;
    }
    if (player.y <= CONFIG.wallPadding && room.doors.top && room.cleared && Math.abs(player.x - centerX) < 42) {
        changeRoom(0, -1, "bottom");
        return true;
    }
    if (player.y >= canvas.height - CONFIG.wallPadding && room.doors.bottom && room.cleared && Math.abs(player.x - centerX) < 42) {
        changeRoom(0, 1, "top");
        return true;
    }

    return false;
}

function nextFloor() {
    gameState.floor += 1;
    gameState.player.x = ROOM_CENTER.x;
    gameState.player.y = ROOM_CENTER.y;
    generateFloor();
    addLog(`Descending to floor ${gameState.floor}.`);
    showBanner(`Floor ${gameState.floor}`);
}

function update(delta, now) {
    if (gameState.bannerTimer > 0) {
        gameState.bannerTimer -= delta * 16.6667;
        if (gameState.bannerTimer <= 0) {
            ui.banner.classList.remove("is-visible");
        }
    }

    for (let index = gameState.particles.length - 1; index >= 0; index -= 1) {
        const particle = gameState.particles[index];
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vx *= 0.96;
        particle.vy *= 0.96;
        particle.life -= delta;
        if (particle.life <= 0) {
            gameState.particles.splice(index, 1);
        }
    }

    for (let index = gameState.rings.length - 1; index >= 0; index -= 1) {
        const ring = gameState.rings[index];
        ring.life -= delta;
        ring.radius = ring.maxRadius * (1 - ring.life / ring.maxLife);
        if (ring.life <= 0) {
            gameState.rings.splice(index, 1);
        }
    }

    gameState.shake = Math.max(0, gameState.shake - 0.35 * delta);

    if (!gameState.active) {
        return;
    }

    const player = gameState.player;
    let room = gameState.currentRoom;
    let roomDirty = false;
    const move = getMoveVector();
    player.x += move.x * player.speed * delta;
    player.y += move.y * player.speed * delta;
    player.x = clamp(player.x, CONFIG.wallPadding, canvas.width - CONFIG.wallPadding);
    player.y = clamp(player.y, CONFIG.wallPadding, canvas.height - CONFIG.wallPadding);
    if (tryChangeRoom()) {
        room = gameState.currentRoom;
    }

    const aim = getAimVector();
    if (aim.firing && aim.length > 0.2 && now - player.lastFire >= player.fireRate) {
        firePlayerShot(aim, now);
    }

    for (let index = room.bullets.length - 1; index >= 0; index -= 1) {
        const bullet = room.bullets[index];
        bullet.x += bullet.vx * delta;
        bullet.y += bullet.vy * delta;
        bullet.life -= delta;

        if (
            bullet.life <= 0 ||
            bullet.x < CONFIG.wallPadding - 12 ||
            bullet.x > canvas.width - CONFIG.wallPadding + 12 ||
            bullet.y < CONFIG.wallPadding - 12 ||
            bullet.y > canvas.height - CONFIG.wallPadding + 12
        ) {
            room.bullets.splice(index, 1);
        }
    }

    for (let index = room.enemyBullets.length - 1; index >= 0; index -= 1) {
        const bullet = room.enemyBullets[index];
        bullet.x += bullet.vx * delta;
        bullet.y += bullet.vy * delta;
        bullet.life -= delta;

        if (distance(bullet.x, bullet.y, player.x, player.y) < player.radius + bullet.radius) {
            damagePlayer(bullet.damage, Math.atan2(player.y - bullet.y, player.x - bullet.x));
            room.enemyBullets.splice(index, 1);
            continue;
        }

        if (
            bullet.life <= 0 ||
            bullet.x < CONFIG.wallPadding - 16 ||
            bullet.x > canvas.width - CONFIG.wallPadding + 16 ||
            bullet.y < CONFIG.wallPadding - 16 ||
            bullet.y > canvas.height - CONFIG.wallPadding + 16
        ) {
            room.enemyBullets.splice(index, 1);
        }
    }

    for (let enemyIndex = room.enemies.length - 1; enemyIndex >= 0; enemyIndex -= 1) {
        const enemy = room.enemies[enemyIndex];
        updateEnemy(enemy, player, room, delta, now);

        for (let bulletIndex = room.bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
            const bullet = room.bullets[bulletIndex];
            if (distance(bullet.x, bullet.y, enemy.x, enemy.y) < enemy.radius + bullet.radius) {
                enemy.hp -= bullet.damage;
                enemy.flash = 1;
                spawnParticles(bullet.x, bullet.y, bullet.color, 6, 2.2);
                spawnRing(bullet.x, bullet.y, "rgba(255, 255, 255, 0.55)", 18, 10, 2);
                if (bullet.pierce > 0) {
                    bullet.pierce -= 1;
                } else {
                    room.bullets.splice(bulletIndex, 1);
                }
                break;
            }
        }

        if (enemy.hp <= 0) {
            spawnParticles(enemy.x, enemy.y, enemy.kind === "boss" ? "#fb7185" : "#f97316", enemy.kind === "boss" ? 24 : 12, 3.4);
            spawnRing(enemy.x, enemy.y, enemy.elite ? "rgba(251, 191, 36, 0.85)" : "rgba(249, 115, 22, 0.8)", enemy.kind === "boss" ? 58 : 34, 18, 3, enemy.elite ? 0.12 : 0.06);
            room.enemies.splice(enemyIndex, 1);
            roomDirty = true;
        }
    }

    if (!room.enemies.length && !room.cleared) {
        handleRoomClear(room);
    }

    for (let index = room.items.length - 1; index >= 0; index -= 1) {
        const item = room.items[index];
        item.phase += 0.05 * delta;
        if (distance(player.x, player.y, item.x, item.y) < player.radius + item.radius + 4) {
            applyItem(item);
            room.items.splice(index, 1);
            roomDirty = true;
        }
    }

    if (room.trapdoor && distance(player.x, player.y, ROOM_CENTER.x, ROOM_CENTER.y) < 22) {
        nextFloor();
    }

    if (roomDirty) {
        updateUi();
    }
}

function drawGrid() {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let x = CONFIG.wallPadding; x <= canvas.width - CONFIG.wallPadding; x += CONFIG.tileSize) {
        ctx.beginPath();
        ctx.moveTo(x, CONFIG.wallPadding);
        ctx.lineTo(x, canvas.height - CONFIG.wallPadding);
        ctx.stroke();
    }
    for (let y = CONFIG.wallPadding; y <= canvas.height - CONFIG.wallPadding; y += CONFIG.tileSize) {
        ctx.beginPath();
        ctx.moveTo(CONFIG.wallPadding, y);
        ctx.lineTo(canvas.width - CONFIG.wallPadding, y);
        ctx.stroke();
    }
}

function drawWalls(room) {
    ctx.fillStyle = "#05080f";
    ctx.fillRect(0, 0, canvas.width, CONFIG.wallPadding);
    ctx.fillRect(0, canvas.height - CONFIG.wallPadding, canvas.width, CONFIG.wallPadding);
    ctx.fillRect(0, 0, CONFIG.wallPadding, canvas.height);
    ctx.fillRect(canvas.width - CONFIG.wallPadding, 0, CONFIG.wallPadding, canvas.height);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
    for (let step = 0; step < canvas.width; step += 24) {
        ctx.beginPath();
        ctx.moveTo(step, CONFIG.wallPadding);
        ctx.lineTo(step + 12, CONFIG.wallPadding);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(step, canvas.height - CONFIG.wallPadding);
        ctx.lineTo(step + 12, canvas.height - CONFIG.wallPadding);
        ctx.stroke();
    }

    for (let step = 0; step < canvas.height; step += 24) {
        ctx.beginPath();
        ctx.moveTo(CONFIG.wallPadding, step);
        ctx.lineTo(CONFIG.wallPadding, step + 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(canvas.width - CONFIG.wallPadding, step);
        ctx.lineTo(canvas.width - CONFIG.wallPadding, step + 12);
        ctx.stroke();
    }

    const doorColor = room.cleared ? "#4ade80" : room.elite ? "#b45309" : "#475569";
    ctx.fillStyle = doorColor;
    if (room.doors.top) {
        ctx.fillRect(canvas.width / 2 - 32, 0, 64, CONFIG.wallPadding);
    }
    if (room.doors.bottom) {
        ctx.fillRect(canvas.width / 2 - 32, canvas.height - CONFIG.wallPadding, 64, CONFIG.wallPadding);
    }
    if (room.doors.left) {
        ctx.fillRect(0, canvas.height / 2 - 32, CONFIG.wallPadding, 64);
    }
    if (room.doors.right) {
        ctx.fillRect(canvas.width - CONFIG.wallPadding, canvas.height / 2 - 32, CONFIG.wallPadding, 64);
    }
}

function drawItem(item) {
    const bob = Math.sin(item.phase) * 4;
    ctx.save();
    ctx.translate(item.x, item.y + bob);
    ctx.rotate(item.phase * 0.4);
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(16, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "rgba(9, 11, 18, 0.8)";
    ctx.fillRect(item.x - 22, item.y + 18 + bob, 44, 14);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "10px Courier New";
    ctx.textAlign = "center";
    ctx.fillText(item.label, item.x, item.y + 28 + bob);
}

function drawEnemy(enemy) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.globalAlpha = enemy.flash > 0 ? 0.7 : 1;

    if (enemy.elite) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.95)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
    }

    if (enemy.kind === "crawler") {
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.arc(4, -2, 4, 0, Math.PI * 2);
        ctx.fill();
    } else if (enemy.kind === "gunner") {
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#f97316";
        ctx.fillRect(-enemy.radius, -enemy.radius, enemy.radius * 2, enemy.radius * 2);
        ctx.fillStyle = "#111827";
        ctx.fillRect(-4, -enemy.radius - 4, 8, enemy.radius + 6);
    } else if (enemy.kind === "skitter") {
        ctx.fillStyle = "#c084fc";
        ctx.beginPath();
        ctx.moveTo(0, -enemy.radius);
        ctx.lineTo(enemy.radius, enemy.radius);
        ctx.lineTo(-enemy.radius, enemy.radius);
        ctx.closePath();
        ctx.fill();
    } else if (enemy.kind === "brute") {
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        for (let index = 0; index < 8; index += 1) {
            const angle = (Math.PI * 2 * index) / 8;
            const radius = index % 2 === 0 ? enemy.radius : enemy.radius - 6;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.fill();
    } else {
        ctx.fillStyle = "#be123c";
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius - 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
    ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
    ctx.fillRect(enemy.x - 22, enemy.y - enemy.radius - 13, 44, 6);
    ctx.fillStyle = enemy.kind === "boss" ? "#fb7185" : "#4ade80";
    ctx.fillRect(enemy.x - 22, enemy.y - enemy.radius - 13, 44 * (enemy.hp / enemy.maxHp), 6);
}

function drawPlayer(aim) {
    const player = gameState.player;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.globalAlpha = performance.now() < player.invulnUntil ? 0.6 : 1;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(4, -3, 4, 0, Math.PI * 2);
    ctx.fill();

    if (aim.length > 0.05) {
        ctx.rotate(Math.atan2(aim.y, aim.x));
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(player.radius + 2, 0);
        ctx.lineTo(player.radius - 7, -5);
        ctx.lineTo(player.radius - 7, 5);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
}

function drawTrapdoor(now) {
    const pulse = 1 + Math.sin(now / 180) * 0.08;
    ctx.save();
    ctx.translate(ROOM_CENTER.x, ROOM_CENTER.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#020617";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

function draw(now) {
    const room = gameState.currentRoom;
    const shakeX = gameState.shake ? (Math.random() - 0.5) * gameState.shake : 0;
    const shakeY = gameState.shake ? (Math.random() - 0.5) * gameState.shake : 0;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(shakeX, shakeY);

    const roomTint = room.elite ? ROOM_TINTS.elite : ROOM_TINTS[room.type];
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, roomTint[0]);
    gradient.addColorStop(1, roomTint[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
    ctx.fillRect(CONFIG.wallPadding, CONFIG.wallPadding, canvas.width - CONFIG.wallPadding * 2, canvas.height - CONFIG.wallPadding * 2);
    if (room.elite) {
        ctx.fillStyle = "rgba(251, 191, 36, 0.05)";
        ctx.fillRect(CONFIG.wallPadding, CONFIG.wallPadding, canvas.width - CONFIG.wallPadding * 2, canvas.height - CONFIG.wallPadding * 2);
    }
    drawGrid();
    drawWalls(room);

    if (room.trapdoor) {
        drawTrapdoor(now);
    }

    for (const ring of gameState.rings) {
        ctx.globalAlpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        if (ring.fillAlpha > 0) {
            ctx.globalAlpha *= ring.fillAlpha;
            ctx.fillStyle = ring.color;
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1;

    for (const item of room.items) {
        drawItem(item);
    }

    for (const bullet of room.bullets) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    for (const bullet of room.enemyBullets) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
    }

    for (const enemy of room.enemies) {
        drawEnemy(enemy);
    }

    const aim = getAimVector();
    if (aim.length > 0.05) {
        ctx.strokeStyle = "rgba(248, 250, 252, 0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gameState.player.x, gameState.player.y);
        ctx.lineTo(gameState.player.x + aim.x * 42, gameState.player.y + aim.y * 42);
        ctx.stroke();
    }
    drawPlayer(aim);

    for (const particle of gameState.particles) {
        ctx.globalAlpha = clamp(particle.life / 22, 0, 1);
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
    ctx.globalAlpha = 1;
}

function frame(now) {
    if (!gameState.lastTick) {
        gameState.lastTick = now;
    }

    const delta = Math.min((now - gameState.lastTick) / 16.6667, 1.5);
    gameState.lastTick = now;

    update(delta, now);
    draw(now);
    window.requestAnimationFrame(frame);
}

function startGame() {
    bindInputs();
    generateFloor();
    addLog("Enter the abyss. Clear rooms to unlock the doors.");
    addLog("Use the floor map to route toward treasure, then cash in elite chambers for rare relics.");
    addLog("Mouse aim is live. Arrow keys still fire if you prefer keyboard-only.");
    window.requestAnimationFrame(frame);
}

startGame();
