const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("start-screen");
const resultScreen = document.getElementById("result-screen");
const hud = document.getElementById("hud");
const meterBar = document.getElementById("meter-bar");
const scoreValue = document.getElementById("score-value");
const comboValue = document.getElementById("combo-value");
const accuracyValue = document.getElementById("accuracy-value");
const timeRemaining = document.getElementById("time-remaining");
const sectionName = document.getElementById("section-name");
const burstState = document.getElementById("burst-state");
const burstFill = document.getElementById("burst-fill");
const feedback = document.getElementById("feedback");
const sectionBanner = document.getElementById("section-banner");
const rankDisplay = document.getElementById("rank-display");
const finalScore = document.getElementById("final-score");
const finalAccuracy = document.getElementById("final-accuracy");
const finalStreak = document.getElementById("final-streak");
const finalSections = document.getElementById("final-sections");
const burstButton = document.getElementById("burst-button");
const restartButton = document.getElementById("restart-button");

const LANE_COUNT = 4;
const LANE_KEYS = ["D", "F", "J", "K"];
const KEY_MAP = { d: 0, f: 1, j: 2, k: 3 };
const LANE_COLORS = ["#22d3ee", "#2dd4bf", "#f97316", "#f43f5e"];

const DIFFICULTIES = {
    easy: {
        label: "Easy",
        level: 0,
        perfectWindow: 58,
        greatWindow: 96,
        goodWindow: 132,
        leadTime: 1880,
        scoreScale: 1,
        burstGain: 1
    },
    normal: {
        label: "Normal",
        level: 1,
        perfectWindow: 48,
        greatWindow: 84,
        goodWindow: 116,
        leadTime: 1700,
        scoreScale: 1.12,
        burstGain: 1.06
    },
    hard: {
        label: "Hard",
        level: 2,
        perfectWindow: 40,
        greatWindow: 70,
        goodWindow: 100,
        leadTime: 1540,
        scoreScale: 1.24,
        burstGain: 1.12
    }
};

const state = {
    active: false,
    difficultyKey: "normal",
    notes: [],
    sections: [],
    totalDuration: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    judgedNotes: 0,
    accuracySum: 0,
    groove: 0,
    burstUntil: 0,
    currentSectionIndex: -1,
    sectionEntries: 0,
    laneFlash: [0, 0, 0, 0],
    pressedLanes: [false, false, false, false],
    particles: [],
    feedbackTimeout: null,
    bannerTimeout: null,
    startStamp: 0,
    lastFrameTime: 0
};

const view = {
    width: 0,
    height: 0,
    laneWidth: 0,
    hitLineY: 0,
    noteWidth: 0
};

let audioCtx = null;

function ensureAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

function playTone(frequency, duration, type, gainLevel) {
    if (!audioCtx) {
        return;
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, audioCtx.currentTime);
    gain.gain.setValueAtTime(gainLevel, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function playLaneHit(lane, burstActive) {
    ensureAudio();
    const freqs = [261.63, 329.63, 392.0, 523.25];
    playTone(freqs[lane], burstActive ? 0.28 : 0.2, burstActive ? "sawtooth" : "triangle", burstActive ? 0.16 : 0.12);
}

function playBurstCue() {
    ensureAudio();
    playTone(196.0, 0.18, "square", 0.16);
    setTimeout(() => playTone(392.0, 0.32, "sawtooth", 0.14), 70);
}

function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    view.width = rect.width;
    view.height = rect.height;
    view.laneWidth = view.width / LANE_COUNT;
    view.hitLineY = view.height * 0.82;
    view.noteWidth = Math.max(28, view.laneWidth - 18);

    canvas.width = Math.floor(rect.width * ratio);
    canvas.height = Math.floor(rect.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function padScore(value) {
    return Math.floor(value).toString().padStart(6, "0");
}

function formatTime(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function addTap(notes, time, lane, minLevel = 0) {
    notes.push({ time, lane, minLevel, judged: false, hit: false, missed: false });
}

function addChord(notes, time, lanes, minLevel = 1) {
    lanes.forEach((lane) => addTap(notes, time, lane, minLevel));
}

function buildChart(level) {
    const notes = [];
    const sections = [];
    let cursor = 1800;

    function beginSection(name, color) {
        sections.push({ name, color, start: cursor, end: cursor });
        return sections[sections.length - 1];
    }

    function closeSection(section) {
        section.end = cursor;
    }

    const intro = beginSection("Pulse Check", "#22d3ee");
    {
        const beat = 60000 / 114;
        for (let i = 0; i < 16; i += 1) {
            addTap(notes, cursor + i * beat, [0, 1, 2, 3][i % 4]);
            if (i % 4 === 3) {
                addTap(notes, cursor + i * beat + beat * 0.5, [1, 2, 1, 0][Math.floor(i / 4)], 1);
            }
            if (i % 8 === 7) {
                addChord(notes, cursor + i * beat, [1, 2], 2);
            }
        }
        cursor += beat * 18;
    }
    closeSection(intro);

    const crossfire = beginSection("Crossfire", "#2dd4bf");
    {
        const beat = 60000 / 126;
        const step = beat * 0.5;
        const phrases = [
            [0, 2, 1, 3, 1, 2, 0, 3],
            [0, 1, 2, 1, 3, 2, 1, 0],
            [3, 1, 2, 0, 2, 1, 3, 0]
        ];
        for (let p = 0; p < 6; p += 1) {
            const phrase = phrases[p % phrases.length];
            phrase.forEach((lane, index) => addTap(notes, cursor + index * step, lane));
            if (p % 2 === 1) {
                addChord(notes, cursor + step * 7, [0, 3], 1);
            }
            if (p === 4) {
                addTap(notes, cursor + step * 2.5, 1, 2);
                addTap(notes, cursor + step * 3.5, 2, 2);
            }
            cursor += beat * 4;
        }
        cursor += beat * 1.5;
    }
    closeSection(crossfire);

    const cascade = beginSection("Cascade Run", "#fb923c");
    {
        const beat = 60000 / 138;
        const triplet = beat / 3;
        const runs = [
            [0, 1, 2, 3, 2, 1],
            [3, 2, 1, 0, 1, 2],
            [0, 2, 1, 3, 2, 0]
        ];
        for (let p = 0; p < 6; p += 1) {
            const run = runs[p % runs.length];
            run.forEach((lane, index) => addTap(notes, cursor + index * triplet, lane));
            addTap(notes, cursor + triplet * 6, p % 2 === 0 ? 1 : 2);
            if (p % 2 === 0) {
                addChord(notes, cursor + beat * 2.5, [0, 2], 1);
            }
            if (p >= 3) {
                addTap(notes, cursor + beat * 1.5, p % 2 === 0 ? 3 : 0, 2);
            }
            cursor += beat * 4;
        }
        cursor += beat;
    }
    closeSection(cascade);

    const finale = beginSection("Afterglow Finale", "#f43f5e");
    {
        const beat = 60000 / 148;
        const step = beat * 0.5;
        const finales = [
            [0, 1, 2, 3, 2, 1, 0, 3],
            [3, 2, 1, 0, 1, 2, 3, 0]
        ];
        for (let p = 0; p < 8; p += 1) {
            const seq = finales[p % finales.length];
            seq.forEach((lane, index) => addTap(notes, cursor + index * step, lane));
            addChord(notes, cursor + step * 3, [1, 2], 1);
            addChord(notes, cursor + step * 7, p % 2 === 0 ? [0, 2] : [1, 3], 1);
            addTap(notes, cursor + step * 1.5, seq[1], 2);
            addTap(notes, cursor + step * 5.5, seq[5], 2);
            cursor += beat * 4;
        }
    }
    closeSection(finale);

    const filteredNotes = notes
        .filter((note) => note.minLevel <= level)
        .sort((a, b) => a.time - b.time)
        .map((note) => ({ ...note, minLevel: undefined }));

    return {
        notes: filteredNotes,
        sections,
        totalDuration: cursor + 2600
    };
}

function resetRun() {
    state.notes = [];
    state.sections = [];
    state.totalDuration = 0;
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.judgedNotes = 0;
    state.accuracySum = 0;
    state.groove = 0;
    state.burstUntil = 0;
    state.currentSectionIndex = -1;
    state.sectionEntries = 0;
    state.laneFlash = [0, 0, 0, 0];
    state.pressedLanes = [false, false, false, false];
    state.particles = [];
    state.startStamp = 0;
    state.lastFrameTime = 0;
    setFeedback("", "");
    hideSectionBanner();
    updateLaneButtonVisuals();
    updateHud(0);
}

function startGame(difficultyKey) {
    state.difficultyKey = difficultyKey;
    resetRun();

    const difficulty = DIFFICULTIES[difficultyKey];
    const chart = buildChart(difficulty.level);
    state.notes = chart.notes;
    state.sections = chart.sections;
    state.totalDuration = chart.totalDuration;
    state.active = true;
    state.startStamp = performance.now();
    state.lastFrameTime = state.startStamp;

    startScreen.classList.add("hidden");
    resultScreen.classList.add("hidden");
    hud.classList.remove("hidden");
    meterBar.classList.remove("hidden");
    updateHud(0);
    showSectionBanner(chart.sections[0].name, chart.sections[0].color);
    requestAnimationFrame(frame);
}

function endGame() {
    state.active = false;
    const accuracy = getAccuracyPercent();
    const rank = getRank(accuracy);

    finalScore.textContent = padScore(state.score);
    finalAccuracy.textContent = `${accuracy}%`;
    finalStreak.textContent = String(state.maxCombo);
    finalSections.textContent = `${state.sectionEntries} / ${state.sections.length}`;
    rankDisplay.textContent = rank.label;
    rankDisplay.style.color = rank.color;

    resultScreen.classList.remove("hidden");
}

function getElapsed(now) {
    return now - state.startStamp;
}

function getBurstActive(elapsed) {
    return elapsed < state.burstUntil;
}

function getAccuracyPercent() {
    if (state.judgedNotes === 0) {
        return 100;
    }
    return Math.round((state.accuracySum / state.judgedNotes) * 100);
}

function getRank(accuracy) {
    if (accuracy >= 98) {
        return { label: "S", color: "#f8e16c" };
    }
    if (accuracy >= 92) {
        return { label: "A", color: "#67e8f9" };
    }
    if (accuracy >= 82) {
        return { label: "B", color: "#2dd4bf" };
    }
    if (accuracy >= 70) {
        return { label: "C", color: "#fb923c" };
    }
    return { label: "D", color: "#f43f5e" };
}

function setFeedback(text, color) {
    feedback.textContent = text;
    feedback.style.color = color || "white";
    if (!text) {
        feedback.classList.remove("visible");
        return;
    }
    feedback.classList.add("visible");
    clearTimeout(state.feedbackTimeout);
    state.feedbackTimeout = window.setTimeout(() => {
        feedback.classList.remove("visible");
    }, 220);
}

function showSectionBanner(text, color) {
    sectionBanner.textContent = text;
    sectionBanner.style.borderColor = `${color}88`;
    sectionBanner.style.boxShadow = `0 0 24px ${color}22`;
    sectionBanner.classList.add("visible");
    clearTimeout(state.bannerTimeout);
    state.bannerTimeout = window.setTimeout(() => hideSectionBanner(), 1800);
}

function hideSectionBanner() {
    sectionBanner.classList.remove("visible");
}

function awardHit(note, lane, elapsed) {
    const difficulty = DIFFICULTIES[state.difficultyKey];
    const diff = Math.abs(elapsed - note.time);
    let judgement = null;
    if (diff <= difficulty.perfectWindow) {
        judgement = { name: "Perfect", color: "#f8e16c", score: 120, accuracy: 1, groove: 12 };
    } else if (diff <= difficulty.greatWindow) {
        judgement = { name: "Great", color: "#7dd3fc", score: 90, accuracy: 0.9, groove: 9 };
    } else if (diff <= difficulty.goodWindow) {
        judgement = { name: "Good", color: "#c4b5fd", score: 60, accuracy: 0.72, groove: 6 };
    }

    if (!judgement) {
        return false;
    }

    note.judged = true;
    note.hit = true;
    state.combo += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.judgedNotes += 1;
    state.accuracySum += judgement.accuracy;

    const burstActive = getBurstActive(elapsed);
    const comboMultiplier = 1 + Math.min(0.45, Math.floor(state.combo / 12) * 0.09);
    const burstMultiplier = burstActive ? 2 : 1;
    state.score += judgement.score * difficulty.scoreScale * comboMultiplier * burstMultiplier;
    state.groove = clamp(state.groove + judgement.groove * difficulty.burstGain, 0, 100);
    state.laneFlash[lane] = 1;
    createBurstParticles(lane, judgement.color, burstActive ? 18 : 11);
    playLaneHit(lane, burstActive);
    setFeedback(judgement.name, judgement.color);
    return true;
}

function registerMiss(lane) {
    state.combo = 0;
    state.judgedNotes += 1;
    state.accuracySum += 0;
    state.groove = clamp(state.groove - 12, 0, 100);
    state.laneFlash[lane] = 0.6;
    createBurstParticles(lane, "#f43f5e", 8);
    setFeedback("Miss", "#f43f5e");
}

function handleLanePress(lane) {
    if (!state.active) {
        return;
    }
    const elapsed = getElapsed(performance.now());
    const difficulty = DIFFICULTIES[state.difficultyKey];

    for (const note of state.notes) {
        if (note.judged || note.lane !== lane) {
            continue;
        }
        if (Math.abs(elapsed - note.time) <= difficulty.goodWindow) {
            if (awardHit(note, lane, elapsed)) {
                updateHud(elapsed);
                return;
            }
        }
        if (note.time > elapsed + difficulty.goodWindow) {
            break;
        }
    }

    registerMiss(lane);
    updateHud(elapsed);
}

function activateBurst() {
    if (!state.active || state.groove < 35) {
        return;
    }
    const elapsed = getElapsed(performance.now());
    if (getBurstActive(elapsed)) {
        return;
    }
    state.groove = clamp(state.groove - 35, 0, 100);
    state.burstUntil = elapsed + 5000;
    playBurstCue();
    setFeedback("Burst!", "#f8e16c");
    updateHud(elapsed);
}

function createBurstParticles(lane, color, amount) {
    const originX = lane * view.laneWidth + view.laneWidth * 0.5;
    for (let i = 0; i < amount; i += 1) {
        state.particles.push({
            x: originX,
            y: view.hitLineY - 10,
            vx: (Math.random() - 0.5) * 6,
            vy: -2 - Math.random() * 4,
            radius: 2 + Math.random() * 4,
            alpha: 1,
            color
        });
    }
}

function updateParticles(delta) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const particle = state.particles[i];
        particle.x += particle.vx * delta * 0.06;
        particle.y += particle.vy * delta * 0.06;
        particle.vy += 0.12 * delta * 0.06;
        particle.alpha -= 0.03 * delta * 0.06;
        if (particle.alpha <= 0) {
            state.particles.splice(i, 1);
        }
    }
}

function updateLaneButtonVisuals() {
    document.querySelectorAll(".lane-button").forEach((button) => {
        const lane = Number(button.dataset.lane);
        button.classList.toggle("active", state.pressedLanes[lane]);
    });
}

function updateSections(elapsed) {
    const nextIndex = state.sections.findIndex((section) => elapsed >= section.start && elapsed < section.end);
    if (nextIndex !== -1 && nextIndex !== state.currentSectionIndex) {
        state.currentSectionIndex = nextIndex;
        state.sectionEntries = Math.max(state.sectionEntries, nextIndex + 1);
        const section = state.sections[nextIndex];
        sectionName.textContent = section.name;
        showSectionBanner(section.name, section.color);
    }
}

function updateMisses(elapsed) {
    const goodWindow = DIFFICULTIES[state.difficultyKey].goodWindow;
    for (const note of state.notes) {
        if (note.judged) {
            continue;
        }
        if (elapsed > note.time + goodWindow) {
            note.judged = true;
            note.missed = true;
            registerMiss(note.lane);
        }
    }
}

function updateHud(elapsed) {
    scoreValue.textContent = padScore(state.score);
    comboValue.textContent = String(state.combo);
    accuracyValue.textContent = `${getAccuracyPercent()}%`;
    timeRemaining.textContent = formatTime(state.totalDuration - elapsed);
    burstFill.style.width = `${state.groove}%`;
    burstFill.classList.toggle("ready", state.groove >= 35);
    burstButton.classList.toggle("ready", state.groove >= 35);

    if (getBurstActive(elapsed)) {
        burstState.textContent = "Burst live: double score and stronger lane glow.";
    } else if (state.groove >= 35) {
        burstState.textContent = "Burst ready. Hit Space or tap Burst to cash in.";
    } else {
        burstState.textContent = "Charge the meter with clean hits.";
    }
}

function drawBackground(elapsed) {
    const burstActive = getBurstActive(elapsed);
    const section = state.sections[state.currentSectionIndex] || state.sections[0];
    const accent = section ? section.color : "#38bdf8";
    const bg = ctx.createLinearGradient(0, 0, 0, view.height);
    bg.addColorStop(0, "#07111d");
    bg.addColorStop(1, "#02050b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, view.width, view.height);

    const beam = ctx.createRadialGradient(view.width * 0.5, view.height * 0.1, 0, view.width * 0.5, view.height * 0.1, view.width * 0.65);
    beam.addColorStop(0, `${accent}33`);
    beam.addColorStop(1, "transparent");
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, view.width, view.height);

    for (let i = 0; i < 12; i += 1) {
        const y = view.height * 0.12 + i * 32 + Math.sin(elapsed * 0.002 + i) * 8;
        ctx.fillStyle = i % 2 === 0 ? "rgba(148, 163, 184, 0.04)" : "rgba(148, 163, 184, 0.02)";
        ctx.fillRect(18, y, view.width - 36, 2);
    }

    if (burstActive) {
        const pulse = 0.16 + Math.sin(elapsed * 0.016) * 0.08;
        ctx.fillStyle = `rgba(248, 225, 108, ${pulse})`;
        ctx.fillRect(0, 0, view.width, view.height);
    }
}

function drawLanes(elapsed) {
    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
        const x = lane * view.laneWidth;
        ctx.fillStyle = `rgba(15, 23, 42, ${lane % 2 === 0 ? 0.56 : 0.4})`;
        ctx.fillRect(x + 2, 0, view.laneWidth - 4, view.height);

        const flashAmount = Math.max(0, state.laneFlash[lane]);
        const burstBoost = getBurstActive(elapsed) ? 0.18 : 0;
        if (flashAmount > 0 || burstBoost > 0) {
            ctx.fillStyle = hexToRgba(LANE_COLORS[lane], flashAmount * 0.22 + burstBoost);
            ctx.fillRect(x + 2, 0, view.laneWidth - 4, view.height);
        }

        ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, view.height);
        ctx.stroke();
    }

    ctx.strokeStyle = getBurstActive(elapsed) ? "#f8e16c" : "#dbeafe";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, view.hitLineY);
    ctx.lineTo(view.width, view.hitLineY);
    ctx.stroke();

    ctx.font = "700 16px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    LANE_KEYS.forEach((key, lane) => {
        ctx.fillStyle = LANE_COLORS[lane];
        ctx.fillText(key, lane * view.laneWidth + view.laneWidth * 0.5, view.hitLineY + 32);
    });
}

function drawNotes(elapsed) {
    const leadTime = DIFFICULTIES[state.difficultyKey].leadTime;
    for (const note of state.notes) {
        if (note.judged && !note.hit) {
            continue;
        }
        const delta = note.time - elapsed;
        if (delta > leadTime || delta < -180) {
            continue;
        }

        const progress = 1 - delta / leadTime;
        const x = note.lane * view.laneWidth + (view.laneWidth - view.noteWidth) * 0.5;
        const y = lerp(-60, view.hitLineY - 18, progress);
        const width = view.noteWidth;
        const height = 34;
        const color = LANE_COLORS[note.lane];
        const tailAlpha = clamp(0.15 + progress * 0.18, 0.1, 0.3);

        ctx.fillStyle = hexToRgba(color, tailAlpha);
        ctx.fillRect(x + 8, y - 46, width - 16, 54);

        ctx.shadowBlur = 18;
        ctx.shadowColor = color;
        ctx.fillStyle = note.hit ? hexToRgba(color, 0.22) : "#f8fafc";
        roundRect(ctx, x, y, width, height, 10);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = note.hit ? hexToRgba(color, 0.4) : hexToRgba(color, 0.8);
        ctx.lineWidth = 2;
        roundRect(ctx, x, y, width, height, 10);
        ctx.stroke();
    }
}

function drawParticles() {
    for (const particle of state.particles) {
        ctx.globalAlpha = particle.alpha;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function hexToRgba(hex, alpha) {
    const safe = hex.replace("#", "");
    const value = parseInt(safe, 16);
    const r = (value >> 16) & 255;
    const g = (value >> 8) & 255;
    const b = value & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(context, x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + radius);
    context.lineTo(x + width, y + height - radius);
    context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    context.lineTo(x + radius, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
}

function frame(now) {
    if (!state.active) {
        return;
    }
    const elapsed = getElapsed(now);
    const delta = now - state.lastFrameTime;
    state.lastFrameTime = now;

    if (elapsed >= state.totalDuration) {
        updateHud(elapsed);
        endGame();
        return;
    }

    updateSections(elapsed);
    updateMisses(elapsed);
    updateParticles(delta);
    state.laneFlash = state.laneFlash.map((value) => Math.max(0, value - delta * 0.0016));
    updateHud(elapsed);

    drawBackground(elapsed);
    drawLanes(elapsed);
    drawNotes(elapsed);
    drawParticles();

    requestAnimationFrame(frame);
}

function setLanePressed(lane, pressed) {
    state.pressedLanes[lane] = pressed;
    updateLaneButtonVisuals();
}

window.addEventListener("resize", resizeCanvas);

window.addEventListener("keydown", (event) => {
    const lane = KEY_MAP[event.key.toLowerCase()];
    if (lane !== undefined) {
        if (event.repeat) {
            return;
        }
        setLanePressed(lane, true);
        handleLanePress(lane);
    }
    if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) {
            activateBurst();
        }
    }
});

window.addEventListener("keyup", (event) => {
    const lane = KEY_MAP[event.key.toLowerCase()];
    if (lane !== undefined) {
        setLanePressed(lane, false);
    }
});

canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const lane = clamp(Math.floor(((event.clientX - rect.left) / rect.width) * LANE_COUNT), 0, LANE_COUNT - 1);
    handleLanePress(lane);
});

document.querySelectorAll(".difficulty-button").forEach((button) => {
    button.addEventListener("click", () => {
        ensureAudio();
        startGame(button.dataset.difficulty);
    });
});

document.querySelectorAll(".lane-button").forEach((button) => {
    const lane = Number(button.dataset.lane);
    const release = () => setLanePressed(lane, false);
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        setLanePressed(lane, true);
        handleLanePress(lane);
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
    button.addEventListener("pointercancel", release);
});

burstButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    activateBurst();
});

restartButton.addEventListener("click", () => {
    resultScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    hud.classList.add("hidden");
    meterBar.classList.add("hidden");
    resetRun();
});

resizeCanvas();
updateHud(0);
