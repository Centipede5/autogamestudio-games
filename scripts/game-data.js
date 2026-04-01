export const CONFIG = {
    tileSize: 48,
    roomWidth: 9,
    roomHeight: 13,
    wallPadding: 48,
    maxLogEntries: 6
};

export const ROOM_NAMES = {
    start: "Sanctuary",
    combat: "Combat",
    treasure: "Treasure",
    boss: "Boss Lair"
};

export const ROOM_TINTS = {
    start: ["#102230", "#0a1017"],
    combat: ["#17131f", "#090d13"],
    treasure: ["#1d2315", "#0b110c"],
    boss: ["#2a1219", "#0d0810"],
    elite: ["#2b1d11", "#120d09"]
};

export const ITEM_POOL = [
    { id: "iron-slug", rarity: "common", minFloor: 1, weight: 3, name: "Iron Slug", label: "+DMG", color: "#f59e0b", text: "Damage up.", damage: 1.1 },
    { id: "quick-wick", rarity: "common", minFloor: 1, weight: 3, name: "Quick Wick", label: "RUSH", color: "#f97316", text: "Faster attacks.", fireRate: -45 },
    { id: "phantom-soles", rarity: "common", minFloor: 1, weight: 2, name: "Phantom Soles", label: "STEP", color: "#38bdf8", text: "Movement speed up.", speed: 0.45 },
    { id: "heart-vessel", rarity: "common", minFloor: 1, weight: 2, name: "Heart Vessel", label: "HP", color: "#fb7185", text: "Max health up.", maxHp: 1, heal: 1 },
    { id: "ember-resin", rarity: "common", minFloor: 2, weight: 2, name: "Ember Resin", label: "BURN", color: "#f97316", text: "Damage and attack speed up.", damage: 0.6, fireRate: -20 },
    { id: "prism-core", rarity: "rare", minFloor: 2, weight: 2, name: "Prism Core", label: "PIERCE", color: "#22d3ee", text: "Shots pierce foes.", pierce: 1 },
    { id: "twin-fang", rarity: "rare", minFloor: 2, weight: 2, name: "Twin Fang", label: "SPREAD", color: "#fda4af", text: "Adds side shots.", spreadPairs: 1, damage: 0.3 },
    { id: "blood-charm", rarity: "rare", minFloor: 3, weight: 1, name: "Blood Charm", label: "MEND", color: "#ef4444", text: "Heal a little after each room.", clearHeal: 0.5 },
    { id: "abyss-lens", rarity: "rare", minFloor: 3, weight: 1, name: "Abyss Lens", label: "FOCUS", color: "#a78bfa", text: "More damage, slightly slower feet.", damage: 1.7, speed: -0.25 }
];
