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
    shop: "Broker Niche",
    boss: "Boss Lair"
};

export const ROOM_TINTS = {
    start: ["#102230", "#0a1017"],
    combat: ["#17131f", "#090d13"],
    treasure: ["#1d2315", "#0b110c"],
    shop: ["#132328", "#081115"],
    boss: ["#2a1219", "#0d0810"],
    elite: ["#2b1d11", "#120d09"]
};

export const FLOOR_THEMES = [
    {
        id: "ember",
        name: "Cinder Approach",
        accent: "#f97316",
        glow: "rgba(249, 115, 22, 0.14)",
        boss: { id: "sentinel", name: "Ashen Sentinel", color: "#fb7185", shotColor: "#f97316" },
        roomTints: {
            start: ["#2b1a16", "#100c0c"],
            combat: ["#261515", "#0d0910"],
            treasure: ["#2b2412", "#0d100a"],
            shop: ["#17262a", "#081114"],
            boss: ["#3a1716", "#12080b"],
            elite: ["#322013", "#120d08"]
        }
    },
    {
        id: "tide",
        name: "Drowned Archive",
        accent: "#22d3ee",
        glow: "rgba(34, 211, 238, 0.14)",
        boss: { id: "hydra", name: "Tide Hydra", color: "#38bdf8", shotColor: "#22d3ee" },
        roomTints: {
            start: ["#122633", "#081018"],
            combat: ["#132430", "#080e15"],
            treasure: ["#123026", "#09120f"],
            shop: ["#10282d", "#081114"],
            boss: ["#102b39", "#071017"],
            elite: ["#1f2d1c", "#0b120a"]
        }
    },
    {
        id: "thorn",
        name: "Rootbound Warrens",
        accent: "#84cc16",
        glow: "rgba(132, 204, 22, 0.14)",
        boss: { id: "matron", name: "Briar Matron", color: "#a3e635", shotColor: "#bef264" },
        roomTints: {
            start: ["#1c2616", "#0b1009"],
            combat: ["#1a2213", "#090d09"],
            treasure: ["#232610", "#111108"],
            shop: ["#16241b", "#08110b"],
            boss: ["#243113", "#0c1208"],
            elite: ["#30280f", "#141107"]
        }
    },
    {
        id: "astral",
        name: "Starforged Vault",
        accent: "#a78bfa",
        glow: "rgba(167, 139, 250, 0.16)",
        boss: { id: "warden", name: "Star Warden", color: "#c4b5fd", shotColor: "#ddd6fe" },
        roomTints: {
            start: ["#1a1730", "#0a0913"],
            combat: ["#19142a", "#090811"],
            treasure: ["#20182c", "#0d0911"],
            shop: ["#17222f", "#091018"],
            boss: ["#241635", "#0b0714"],
            elite: ["#2c1e24", "#0f0910"]
        }
    }
];

export const ITEM_POOL = [
    { id: "iron-slug", rarity: "common", minFloor: 1, weight: 3, shopCost: 6, name: "Iron Slug", label: "+DMG", color: "#f59e0b", text: "Damage up.", damage: 1.1 },
    { id: "quick-wick", rarity: "common", minFloor: 1, weight: 3, shopCost: 7, name: "Quick Wick", label: "RUSH", color: "#f97316", text: "Faster attacks.", fireRate: -45 },
    { id: "phantom-soles", rarity: "common", minFloor: 1, weight: 2, shopCost: 6, name: "Phantom Soles", label: "STEP", color: "#38bdf8", text: "Movement speed up.", speed: 0.45 },
    { id: "heart-vessel", rarity: "common", minFloor: 1, weight: 2, shopCost: 7, name: "Heart Vessel", label: "HP", color: "#fb7185", text: "Max health up.", maxHp: 1, heal: 1 },
    { id: "ember-resin", rarity: "common", minFloor: 2, weight: 2, shopCost: 8, name: "Ember Resin", label: "BURN", color: "#f97316", text: "Damage and attack speed up.", damage: 0.6, fireRate: -20 },
    { id: "gilded-hilt", rarity: "common", minFloor: 2, weight: 2, shopCost: 8, name: "Gilded Hilt", label: "EDGE", color: "#facc15", text: "Solid damage with a little life.", damage: 0.8, heal: 0.5 },
    { id: "prism-core", rarity: "rare", minFloor: 2, weight: 2, shopCost: 11, name: "Prism Core", label: "PIERCE", color: "#22d3ee", text: "Shots pierce foes.", pierce: 1 },
    { id: "twin-fang", rarity: "rare", minFloor: 2, weight: 2, shopCost: 12, name: "Twin Fang", label: "SPREAD", color: "#fda4af", text: "Adds side shots.", spreadPairs: 1, damage: 0.3 },
    { id: "blood-charm", rarity: "rare", minFloor: 3, weight: 1, shopCost: 12, name: "Blood Charm", label: "MEND", color: "#ef4444", text: "Heal a little after each room.", clearHeal: 0.5 },
    { id: "abyss-lens", rarity: "rare", minFloor: 3, weight: 1, shopCost: 12, name: "Abyss Lens", label: "FOCUS", color: "#a78bfa", text: "More damage, slightly slower feet.", damage: 1.7, speed: -0.25 },
    { id: "mirror-mail", rarity: "rare", minFloor: 4, weight: 1, shopCost: 13, name: "Mirror Mail", label: "GUARD", color: "#cbd5e1", text: "Bulk up with a slight weight penalty.", maxHp: 2, heal: 1, speed: -0.2 },
    { id: "storm-gyro", rarity: "rare", minFloor: 4, weight: 1, shopCost: 14, name: "Storm Gyro", label: "VOLLEY", color: "#67e8f9", text: "More spread and a faster trigger.", spreadPairs: 1, fireRate: -18 }
];
