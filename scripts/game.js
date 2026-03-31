const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("start-screen");
const resultScreen = document.getElementById("result-screen");
const retryButton = document.getElementById("retry-button");
const gameUI = document.getElementById("game-ui");
const scoreEl = document.getElementById("score-val");
const comboEl = document.getElementById("combo-val");
const accuracyEl = document.getElementById("accuracy-val");
const flowFillEl = document.getElementById("flow-fill");
const progressFillEl = document.getElementById("progress-fill");
const sectionLabelEl = document.getElementById("section-label");
const feedbackEl = document.getElementById("feedback");
const sectionBannerEl = document.getElementById("section-banner");
const finalScoreEl = document.getElementById("final-score");
const finalAccuracyEl = document.getElementById("final-accuracy");
const finalComboEl = document.getElementById("final-combo");
const finalBreakdownEl = document.getElementById("final-breakdown");
const rankDisplayEl = document.getElementById("rank-display");
const resultTipEl = document.getElementById("result-tip");
const touchControls = document.getElementById("touch-controls");
const laneButtons = Array.from(document.querySelectorAll(".lane-button"));
const difficultyButtons = Array.from(document.querySelectorAll(".difficulty-card"));

const LANE_COUNT = 4;
const KEY_MAP = { d: 0, f: 1, j: 2, k: 3 };
const LANE_KEYS = ["D", "F", "J", "K"];
const HIT_LINE_RATIO = 0.82;
const COLOR_BY_LANE = ["#62d6ff", "#9d7dff", "#ffd36b", "#ff7b9c"];

const DIFFICULTIES = {
    easy: {
        beatMs: 520,
        scrollMs: 1750,
        hitWindow: 138,
        perfectWindow: 58,
        chordChance: 0.08,
        burstChance: 0.12
    },
    normal: {
        beatMs: 420,
        scrollMs: 1500,
        hitWindow: 124,
        perfectWindow: 48,
        chordChance: 0.16,
        burstChance: 0.18
    },
    hard: {
        beatMs: 340,
        scrollMs: 1260,
        hitWindow: 106,
        perfectWindow: 42,
        chordChance: 0.28,
        burstChance: 0.26
    }
};

const SECTION_DEFS = [
    { name: "Intro Drift", beats: 20, color: "#62d6ff", patternSet: "intro" },
    { name: "Neon Glide", beats: 24, color: "#9d7dff", patternSet: "glide" },
    { name: "Pulse Break", beats: 24, color: "#ffd36b", patternSet: "rush" },
    { name: "Finale Sprint", beats: 28, color: "#ff7b9c", patternSet: "finale" }
];

const PATTERNS = {
    intro: [
        [0, 1, 2, 3],
        [0, 2, 1, 3],
        [1, 2, 3, 2],
        [0, 1, 0, 2]
    ],
    glide: [
        [0, 1, 0, 2],
        [3, 2, 3, 1],
        [0, 2, 1, 3],
        [1, 3, 2, 0]
    ],
    rush: [
        [0, 2, 1, 3],
        [3, 1, 2, 0],
        [0, 3, 1, 2],
        [2, 0, 3, 1]
    ],
    finale: [
        [0, 1, 2, 1],
        [2, 3, 2, 1],
        [3, 2, 1, 0],
        [1, 2, 3, 2]
    ]
};

const state = {
    active: false,
    difficulty: "normal",
    config: DIFFICULTIES.normal,
    notes: [],
    sections: [],
    particles: [],
    pulses: [],
    laneFlash: [0, 0, 0, 0],
    lanePressed: [false, false, false, false],
    activeKeys: new Set(),
    score: 0,
    combo: 0,
    bestCombo: 0,
    hitNotes: 0,
    judgedNotes: 0,
    perfectHits: 0,
    goodHits: 0,
    misses: 0,
    totalNotes: 0,
    flow: 0,
    trackDuration: 0,
    startTime: 0,
    width: 0,
    height: 0,
    laneWidth: 0,
    currentSectionIndex: -1,
    rngSeed: 1
};

let audioCtx = null;

function resizeCanvas() {
    const stage = canvas.parentElement;
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.width = rect.width;
    state.height = rect.height;
    state.laneWidth = rect.width / LANE_COUNT;
}

function seededRandom() {
    state.rngSeed = (state.rngSeed * 1664525 + 1013904223) >>> 0;
    return state.rngSeed / 4294967296;
}

function resetState() {
    state.notes = [];
    state.sections = [];
    state.particles = [];
    state.pulses = [];
    state.laneFlash = [0, 0, 0, 0];
    state.lanePressed = [false, false, false, false];
    state.activeKeys.clear();
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.hitNotes = 0;
    state.judgedNotes = 0;
    state.perfectHits = 0;
    state.goodHits = 0;
    state.misses = 0;
    state.totalNotes = 0;
    state.flow = 0;
    state.trackDuration = 0;
    state.startTime = 0;
    state.currentSectionIndex = -1;
}

function ensureAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

function playTone(lane, accent = false) {
    if (!audioCtx) {
        return;
    }

    const baseFreqs = [261.63, 329.63, 392.0, 523.25];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    osc.type = accent ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(baseFreqs[lane] * (accent ? 1.25 : 1), now);
    gain.gain.setValueAtTime(accent ? 0.18 : 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (accent ? 0.34 : 0.22));

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + (accent ? 0.34 : 0.22));
}

function getSubdivisionCount(sectionIndex, beat, difficulty) {
    if (sectionIndex === 0) {
        return difficulty === "hard" && beat % 4 === 2 ? 2 : 1;
    }
    if (sectionIndex === 1) {
        return beat % 2 === 0 ? 1 : difficulty === "easy" ? 2 : 3;
    }
    if (sectionIndex === 2) {
        if (difficulty === "easy") {
            return beat % 3 === 0 ? 2 : 1;
        }
        return beat % 4 === 0 ? 3 : 2;
    }

    if (difficulty === "easy") {
        return beat % 3 === 0 ? 2 : 3;
    }
    if (difficulty === "hard") {
        return beat % 4 === 0 ? 4 : 3;
    }
    return beat % 5 === 0 ? 4 : 3;
}

function shouldAccent(sectionIndex, beat, step, subdivisionCount) {
    if (sectionIndex < 2) {
        return false;
    }
    if (sectionIndex === 2) {
        return beat % 4 === 0 && step === 0;
    }
    return beat % 2 === 0 && step === 0 || (subdivisionCount >= 4 && beat % 6 === 3 && step === 1);
}

function shouldAddChord(sectionIndex, beat, step, difficulty) {
    if (step !== 0 || sectionIndex === 0) {
        return false;
    }

    const cfg = DIFFICULTIES[difficulty];
    let chance = cfg.chordChance;
    if (sectionIndex === 1) {
        chance *= 0.75;
    }
    if (sectionIndex === 3) {
        chance *= 1.35;
    }
    if (beat % 4 === 0) {
        chance += 0.08;
    }
    return seededRandom() < chance;
}

function addNote(notes, time, lane, type = "tap") {
    const roundedTime = Math.round(time);
    const duplicate = notes.some((note) => note.lane === lane && Math.abs(note.time - roundedTime) < 8);
    if (!duplicate) {
        notes.push({
            time: roundedTime,
            lane,
            type,
            judged: false
        });
    }
}

function generateBeatmap(difficulty) {
    const cfg = DIFFICULTIES[difficulty];
    const notes = [];
    const sections = [];
    let cursor = 1850;

    SECTION_DEFS.forEach((section, sectionIndex) => {
        const sectionStart = cursor;
        for (let beat = 0; beat < section.beats; beat += 1) {
            const patternBank = PATTERNS[section.patternSet];
            const pattern = patternBank[(beat + sectionIndex) % patternBank.length];
            const subdivisionCount = getSubdivisionCount(sectionIndex, beat, difficulty);

            for (let step = 0; step < subdivisionCount; step += 1) {
                const stepTime = cursor + (cfg.beatMs / subdivisionCount) * step;
                const lane = pattern[(step + beat) % pattern.length];
                const accent = shouldAccent(sectionIndex, beat, step, subdivisionCount);
                addNote(notes, stepTime, lane, accent ? "accent" : "tap");

                if (shouldAddChord(sectionIndex, beat, step, difficulty)) {
                    const laneOffset = sectionIndex % 2 === 0 ? 2 : 1;
                    addNote(notes, stepTime, (lane + laneOffset) % LANE_COUNT, accent ? "accent" : "tap");
                }

                if (sectionIndex === 3 && difficulty !== "easy" && step === subdivisionCount - 1 && seededRandom() < cfg.burstChance) {
                    addNote(notes, stepTime + cfg.beatMs * 0.18, (lane + 1) % LANE_COUNT, "tap");
                }
            }
            cursor += cfg.beatMs;
        }

        sections.push({
            name: section.name,
            color: section.color,
            start: sectionStart,
            end: cursor
        });
    });

    return {
        notes: notes.sort((a, b) => a.time - b.time),
        sections,
        trackDuration: cursor + cfg.scrollMs + 1200
    };
}

function startGame(difficulty) {
    ensureAudio();
    resetState();

    state.difficulty = difficulty;
    state.config = DIFFICULTIES[difficulty];
    state.rngSeed = difficulty.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) + 17;

    const generated = generateBeatmap(difficulty);
    state.notes = generated.notes;
    state.sections = generated.sections;
    state.totalNotes = generated.notes.length;
    state.trackDuration = generated.trackDuration;
    state.active = true;
    state.startTime = performance.now();

    startScreen.classList.add("is-hidden");
    resultScreen.classList.add("is-hidden");
    gameUI.classList.remove("is-hidden");
    sectionLabelEl.textContent = state.sections[0]?.name || "Set Start";
    progressFillEl.style.width = "0%";
    feedbackEl.textContent = "";
    showSectionBanner(sectionLabelEl.textContent, state.sections[0]?.color || "#62d6ff");
    updateUI();
    resizeCanvas();
    requestAnimationFrame(gameLoop);
}

function endGame() {
    state.active = false;

    const accuracy = state.totalNotes > 0 ? Math.round((state.hitNotes / state.totalNotes) * 100) : 0;
    const rank = calculateRank(accuracy);

    finalScoreEl.textContent = Math.floor(state.score).toString().padStart(6, "0");
    finalAccuracyEl.textContent = `${accuracy}%`;
    finalComboEl.textContent = String(state.bestCombo);
    finalBreakdownEl.textContent = `${state.perfectHits} / ${state.goodHits} / ${state.misses}`;
    rankDisplayEl.textContent = rank.letter;
    rankDisplayEl.style.color = rank.color;
    resultTipEl.textContent = getResultTip(accuracy);

    resultScreen.classList.remove("is-hidden");
}

function calculateRank(accuracy) {
    if (accuracy >= 98) {
        return { letter: "S", color: "#ffd36b" };
    }
    if (accuracy >= 90) {
        return { letter: "A", color: "#62d6ff" };
    }
    if (accuracy >= 76) {
        return { letter: "B", color: "#9d7dff" };
    }
    if (accuracy >= 60) {
        return { letter: "C", color: "#7bf2b7" };
    }
    return { letter: "D", color: "#ff7b9c" };
}

function getResultTip(accuracy) {
    if (accuracy >= 95) {
        return "Elite control. Raise the difficulty and chase the finale accents cleanly.";
    }
    if (accuracy >= 82) {
        return "Solid clear. The next gain is holding combo through Pulse Break.";
    }
    if (accuracy >= 65) {
        return "You can clear it, but the late bursts are slipping. Focus on timing, not panic taps.";
    }
    return "The lane pads help, but the chart is outrunning your timing. Drop a difficulty and rebuild accuracy.";
}

function showFeedback(text, color) {
    feedbackEl.textContent = text;
    feedbackEl.style.color = color;
    feedbackEl.classList.remove("pop");
    void feedbackEl.offsetWidth;
    feedbackEl.classList.add("pop");
}

function showSectionBanner(text, color) {
    sectionBannerEl.textContent = text;
    sectionBannerEl.style.color = color;
    sectionBannerEl.style.borderColor = `${color}66`;
    sectionBannerEl.classList.remove("show");
    void sectionBannerEl.offsetWidth;
    sectionBannerEl.classList.add("show");
}

function updateUI() {
    const accuracy = state.totalNotes > 0 ? Math.round((state.hitNotes / state.totalNotes) * 100) : 100;
    scoreEl.textContent = Math.floor(state.score).toString().padStart(6, "0");
    comboEl.textContent = String(state.combo);
    accuracyEl.textContent = `${accuracy}%`;
    flowFillEl.style.width = `${Math.max(0, Math.min(100, state.flow * 100))}%`;
}

function createParticles(x, y, color, burst = 10) {
    for (let i = 0; i < burst; i += 1) {
        state.particles.push({
            x,
            y,
            vx: (seededRandom() - 0.5) * 5.5,
            vy: (seededRandom() - 0.5) * 5.5 - seededRandom() * 2,
            size: 2 + seededRandom() * 4,
            life: 1,
            color
        });
    }
}

function createPulse(color) {
    state.pulses.push({
        radius: 80,
        life: 1,
        color
    });
}

function setLanePressed(lane, pressed) {
    state.lanePressed[lane] = pressed;
    laneButtons[lane].classList.toggle("is-pressed", pressed);
}

function tapLaneOnce(lane) {
    setLanePressed(lane, true);
    window.setTimeout(() => {
        if (!state.activeKeys.has(lane)) {
            setLanePressed(lane, false);
        }
    }, 90);
}

function handleInput(lane) {
    if (!state.active) {
        return;
    }

    const currentTime = performance.now() - state.startTime;
    state.laneFlash[lane] = 1;

    let bestIndex = -1;
    let bestDiff = Number.POSITIVE_INFINITY;

    for (let i = 0; i < state.notes.length; i += 1) {
        const note = state.notes[i];
        if (note.judged || note.lane !== lane) {
            continue;
        }

        const diff = Math.abs(currentTime - note.time);
        if (diff < bestDiff) {
            bestDiff = diff;
            bestIndex = i;
        }

        if (note.time - currentTime > state.config.hitWindow) {
            break;
        }
    }

    if (bestIndex === -1 || bestDiff > state.config.hitWindow) {
        state.combo = 0;
        state.flow = Math.max(0, state.flow - 0.05);
        showFeedback("Offbeat", "#ff7b9c");
        updateUI();
        playTone(lane, false);
        return;
    }

    const note = state.notes[bestIndex];
    note.judged = true;
    state.judgedNotes += 1;
    state.hitNotes += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.flow = Math.min(1, state.flow + (note.type === "accent" ? 0.12 : 0.08));

    const hitLineY = state.height * HIT_LINE_RATIO;
    const x = lane * state.laneWidth + state.laneWidth * 0.5;
    const accent = note.type === "accent";
    const basePoints = accent ? 150 : 100;
    const multiplier = 1 + Math.floor(state.combo / 12) * 0.15;

    if (bestDiff <= state.config.perfectWindow) {
        state.perfectHits += 1;
        state.score += basePoints * multiplier;
        showFeedback(accent ? "Accent Perfect" : "Perfect", accent ? "#ffd36b" : "#62d6ff");
    } else {
        state.goodHits += 1;
        state.score += basePoints * 0.65 * multiplier;
        showFeedback(accent ? "Accent Good" : "Good", accent ? "#ffd36b" : "#9d7dff");
    }

    createParticles(x, hitLineY, accent ? "#ffd36b" : COLOR_BY_LANE[lane], accent ? 18 : 11);
    createPulse(accent ? "#ffd36b" : COLOR_BY_LANE[lane]);
    playTone(lane, accent);
    updateUI();
}

function registerMiss(note) {
    note.judged = true;
    state.judgedNotes += 1;
    state.misses += 1;
    state.combo = 0;
    state.flow = Math.max(0, state.flow - 0.12);
    showFeedback("Miss", "#ff7b9c");
    updateUI();
}

function updateSection(currentTime) {
    if (state.sections.length === 0) {
        return null;
    }

    if (currentTime < state.sections[0].start) {
        return state.sections[0];
    }

    for (let i = 0; i < state.sections.length; i += 1) {
        const section = state.sections[i];
        if (currentTime >= section.start && currentTime < section.end) {
            if (state.currentSectionIndex !== i) {
                state.currentSectionIndex = i;
                sectionLabelEl.textContent = section.name;
                showSectionBanner(section.name, section.color);
            }
            return section;
        }
    }
    return state.sections[state.sections.length - 1] || null;
}

function roundRectPath(x, y, width, height, radius) {
    const r = Math.min(radius, width * 0.5, height * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawBackground(currentTime, section) {
    const gradient = ctx.createLinearGradient(0, 0, 0, state.height);
    gradient.addColorStop(0, "#06070d");
    gradient.addColorStop(0.58, "#10182a");
    gradient.addColorStop(1, "#1c1222");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, state.width, state.height);

    const glowColor = section ? section.color : "#62d6ff";
    ctx.globalAlpha = 0.2 + state.flow * 0.14;
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(state.width * 0.5, state.height * 0.22, 150 + state.flow * 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    for (let i = 0; i < 12; i += 1) {
        const lineY = ((currentTime * 0.08 + i * 68) % (state.height + 68)) - 68;
        ctx.strokeStyle = `rgba(255,255,255,${0.03 + i * 0.002})`;
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(state.width, lineY);
        ctx.stroke();
    }

    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
        const laneX = lane * state.laneWidth;
        const tint = COLOR_BY_LANE[lane];
        ctx.fillStyle = `rgba(${hexToRgb(tint)}, ${0.055 + state.laneFlash[lane] * 0.16})`;
        ctx.fillRect(laneX, 0, state.laneWidth, state.height);
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.beginPath();
        ctx.moveTo(laneX, 0);
        ctx.lineTo(laneX, state.height);
        ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(state.width, 0);
    ctx.lineTo(state.width, state.height);
    ctx.stroke();
}

function hexToRgb(hex) {
    const value = hex.replace("#", "");
    const bigint = Number.parseInt(value, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `${r},${g},${b}`;
}

function drawHitLine() {
    const hitLineY = state.height * HIT_LINE_RATIO;
    const glow = 8 + state.flow * 18;

    ctx.shadowBlur = glow;
    ctx.shadowColor = "#9d7dff";
    ctx.strokeStyle = "#f5f7ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, hitLineY);
    ctx.lineTo(state.width, hitLineY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(0, hitLineY + 2, state.width, 30);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 16px Trebuchet MS";
    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
        ctx.fillStyle = COLOR_BY_LANE[lane];
        ctx.fillText(LANE_KEYS[lane], lane * state.laneWidth + state.laneWidth * 0.5, hitLineY + 18);
    }
}

function drawNotes(currentTime) {
    const hitLineY = state.height * HIT_LINE_RATIO;

    for (const note of state.notes) {
        if (note.judged) {
            continue;
        }

        const progress = (currentTime - note.time) / state.config.scrollMs;
        const noteY = hitLineY + progress * hitLineY;
        if (noteY < -60 || noteY > state.height + 70) {
            continue;
        }

        const x = note.lane * state.laneWidth + 8;
        const width = state.laneWidth - 16;
        const height = note.type === "accent" ? 36 : 28;
        const y = noteY - height * 0.5;
        const laneColor = COLOR_BY_LANE[note.lane];

        ctx.shadowBlur = note.type === "accent" ? 24 : 14;
        ctx.shadowColor = note.type === "accent" ? "#ffd36b" : laneColor;
        ctx.fillStyle = note.type === "accent" ? "#fff5cf" : "#f8fbff";
        roundRectPath(x, y, width, height, 12);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.lineWidth = note.type === "accent" ? 3 : 2;
        ctx.strokeStyle = note.type === "accent" ? "#ffd36b" : laneColor;
        roundRectPath(x, y, width, height, 12);
        ctx.stroke();

        if (note.type === "accent") {
            ctx.strokeStyle = "rgba(255, 211, 107, 0.35)";
            ctx.beginPath();
            ctx.arc(x + width * 0.5, y + height * 0.5, width * 0.33, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

function drawEffects() {
    for (let i = state.pulses.length - 1; i >= 0; i -= 1) {
        const pulse = state.pulses[i];
        pulse.radius += 12;
        pulse.life -= 0.045;

        if (pulse.life <= 0) {
            state.pulses.splice(i, 1);
            continue;
        }

        ctx.globalAlpha = pulse.life * 0.22;
        ctx.strokeStyle = pulse.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(state.width * 0.5, state.height * 0.55, pulse.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const particle = state.particles[i];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.05;
        particle.life -= 0.035;

        if (particle.life <= 0) {
            state.particles.splice(i, 1);
            continue;
        }

        ctx.globalAlpha = particle.life;
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    for (let lane = 0; lane < LANE_COUNT; lane += 1) {
        state.laneFlash[lane] = Math.max(0, state.laneFlash[lane] - 0.05);
    }
}

function checkMisses(currentTime) {
    for (const note of state.notes) {
        if (note.judged) {
            continue;
        }
        if (currentTime - note.time > state.config.hitWindow) {
            registerMiss(note);
        } else {
            break;
        }
    }
}

function gameLoop() {
    if (!state.active) {
        return;
    }

    const currentTime = performance.now() - state.startTime;
    if (currentTime >= state.trackDuration) {
        endGame();
        return;
    }

    const section = updateSection(currentTime);
    drawBackground(currentTime, section);
    checkMisses(currentTime);
    drawNotes(currentTime);
    drawHitLine();
    drawEffects();

    const progress = Math.max(0, Math.min(1, currentTime / state.trackDuration));
    progressFillEl.style.width = `${progress * 100}%`;

    requestAnimationFrame(gameLoop);
}

function laneFromPointerEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const lane = Math.floor((x / rect.width) * LANE_COUNT);
    return Math.max(0, Math.min(LANE_COUNT - 1, lane));
}

window.addEventListener("resize", resizeCanvas);

window.addEventListener("keydown", (event) => {
    const lane = KEY_MAP[event.key.toLowerCase()];
    if (lane === undefined || event.repeat) {
        return;
    }
    state.activeKeys.add(lane);
    setLanePressed(lane, true);
    handleInput(lane);
});

window.addEventListener("keyup", (event) => {
    const lane = KEY_MAP[event.key.toLowerCase()];
    if (lane === undefined) {
        return;
    }
    state.activeKeys.delete(lane);
    setLanePressed(lane, false);
});

canvas.addEventListener("pointerdown", (event) => {
    if (!state.active) {
        return;
    }
    const lane = laneFromPointerEvent(event);
    tapLaneOnce(lane);
    handleInput(lane);
});

for (const button of laneButtons) {
    const lane = Number(button.dataset.lane);

    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        setLanePressed(lane, true);
        handleInput(lane);
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach((eventName) => {
        button.addEventListener(eventName, () => {
            setLanePressed(lane, false);
        });
    });
}

for (const button of difficultyButtons) {
    button.addEventListener("click", () => {
        startGame(button.dataset.difficulty);
    });
}

retryButton.addEventListener("click", () => {
    resultScreen.classList.add("is-hidden");
    startScreen.classList.remove("is-hidden");
    gameUI.classList.add("is-hidden");
    resetState();
    updateUI();
    progressFillEl.style.width = "0%";
    feedbackEl.textContent = "";
    sectionBannerEl.textContent = "";
});

resizeCanvas();
updateUI();
touchControls.setAttribute("data-ready", "true");
