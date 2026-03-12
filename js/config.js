export const CONFIG = {
  INTERNAL_WIDTH: 320,
  INTERNAL_HEIGHT: 180,
  TARGET_FPS: 60,
  SAVE_INTERVAL: 30,
  BASE_STEP_LENGTH: 1,
  ITEM_DROP_BASE_CHANCE: 0.005,
  PRESTIGE_THRESHOLD: 35000,

  ZONES: [
    { id: 0, name: "The Threshold", startDist: 0, endDist: 500, sanityDecay: 0.3, encounterChance: 0, horrorLevel: 0.1, color: "#1a1a2e" },
    { id: 1, name: "The Whispering Path", startDist: 500, endDist: 1500, sanityDecay: 0.5, encounterChance: 0.002, horrorLevel: 0.25, color: "#16213e" },
    { id: 2, name: "The Rotting Hall", startDist: 1500, endDist: 3500, sanityDecay: 0.8, encounterChance: 0.003, horrorLevel: 0.4, color: "#1a1a1a" },
    { id: 3, name: "The Hollow", startDist: 3500, endDist: 7000, sanityDecay: 1.2, encounterChance: 0.004, horrorLevel: 0.55, color: "#0d1117" },
    { id: 4, name: "The Mirror Depths", startDist: 7000, endDist: 12000, sanityDecay: 1.5, encounterChance: 0.005, horrorLevel: 0.7, color: "#0a0a14" },
    { id: 5, name: "The Bleeding Dark", startDist: 12000, endDist: 20000, sanityDecay: 2.0, encounterChance: 0.006, horrorLevel: 0.85, color: "#140a0a" },
    { id: 6, name: "The Maw", startDist: 20000, endDist: 35000, sanityDecay: 2.5, encounterChance: 0.008, horrorLevel: 0.95, color: "#050505" },
    { id: 7, name: "???", startDist: 35000, endDist: Infinity, sanityDecay: 3.0, encounterChance: 0.01, horrorLevel: 1.0, color: "#000000" }
  ],

  UPGRADES: [
    { id: "sturdyBoots", name: "Sturdy Boots", desc: "+1 step per click", baseCost: 25, costScale: 1.5, maxLevel: 10, effect: { type: "stepsPerClick", value: 1 } },
    { id: "longerStride", name: "Longer Stride", desc: "+15% distance per step", baseCost: 75, costScale: 1.6, maxLevel: 8, effect: { type: "distanceMulti", value: 0.15 } },
    { id: "dimLantern", name: "Dim Lantern", desc: "-10% sanity decay", baseCost: 50, costScale: 1.5, maxLevel: 10, effect: { type: "sanityDecayReduction", value: 0.10 } },
    { id: "autoShuffle", name: "Auto-Shuffle", desc: "+1 auto-steps/sec", baseCost: 100, costScale: 1.8, maxLevel: 10, effect: { type: "autoSteps", value: 1.0 } },
    { id: "doubleStep", name: "Double Step", desc: "+8% chance for 2x click", baseCost: 75, costScale: 1.7, maxLevel: 10, effect: { type: "doubleChance", value: 0.08 } },
    { id: "momentum", name: "Momentum", desc: "+10% bonus at 5+ clicks/sec", baseCost: 100, costScale: 1.6, maxLevel: 5, effect: { type: "momentumBonus", value: 0.10 } },
    { id: "secondWind", name: "Second Wind", desc: "Auto-restore to 30 sanity once/zone", baseCost: 300, costScale: 2.0, maxLevel: 3, effect: { type: "secondWind", value: 1 } },
    { id: "thickSoles", name: "Thick Soles", desc: "+2 steps per click", baseCost: 500, costScale: 1.8, maxLevel: 5, effect: { type: "stepsPerClick", value: 2 } },
    { id: "nightVision", name: "Night Vision", desc: "Reduce horror effects 10%", baseCost: 250, costScale: 1.6, maxLevel: 5, effect: { type: "horrorReduction", value: 0.10 } },
    { id: "ironWill", name: "Iron Will", desc: "+10 max sanity", baseCost: 175, costScale: 1.5, maxLevel: 10, effect: { type: "maxSanity", value: 10 } },
    { id: "echoStep", name: "Echo Step", desc: "+2 auto-steps/sec", baseCost: 600, costScale: 2.0, maxLevel: 5, effect: { type: "autoSteps", value: 2.0 } },
    { id: "shadowCloak", name: "Shadow Cloak", desc: "-15% encounter chance", baseCost: 400, costScale: 1.7, maxLevel: 5, effect: { type: "encounterReduction", value: 0.15 } },
    { id: "adrenalineRush", name: "Adrenaline Rush", desc: "+20% steps during encounters", baseCost: 350, costScale: 1.8, maxLevel: 3, effect: { type: "encounterStepBonus", value: 0.20 } },
    { id: "focusedMind", name: "Focused Mind", desc: "+1 sanity regen/sec", baseCost: 450, costScale: 1.9, maxLevel: 5, effect: { type: "sanityRegen", value: 1 } },
    { id: "swiftFeet", name: "Swift Feet", desc: "+25% distance multiplier", baseCost: 800, costScale: 2.0, maxLevel: 3, effect: { type: "distanceMulti", value: 0.25 } },
    { id: "voidWalker", name: "Void Walker", desc: "Sanity can't drop below 5 per level", baseCost: 1000, costScale: 2.5, maxLevel: 3, effect: { type: "sanityFloor", value: 5 } },
    { id: "darkPact", name: "Dark Pact", desc: "+50% steps, +25% sanity decay", baseCost: 750, costScale: 2.0, maxLevel: 3, effect: { type: "darkPact", value: 1 } },
    { id: "finalPush", name: "Final Push", desc: "+100% distance in last zone", baseCost: 2000, costScale: 3.0, maxLevel: 1, effect: { type: "finalZoneBonus", value: 1.0 } }
  ],

  PRESTIGE_UPGRADES: [
    { id: "echoMemory", name: "Echo Memory", desc: "+10 starting sanity", cost: 1, maxLevel: 5, effect: { type: "startSanity", value: 10 } },
    { id: "phantomSteps", name: "Phantom Steps", desc: "+10% global steps", cost: 2, maxLevel: 5, effect: { type: "globalStepBonus", value: 0.10 } },
    { id: "zoneSkip", name: "Zone Skip", desc: "Start at zone N", cost: 5, maxLevel: 3, effect: { type: "startZone", value: 1 } },
    { id: "innerPeace", name: "Inner Peace", desc: "Sanity floor of 10 per level", cost: 4, maxLevel: 3, effect: { type: "prestigeSanityFloor", value: 10 } },
    { id: "darkResonance", name: "Dark Resonance", desc: "+25% all upgrade effects", cost: 8, maxLevel: 3, effect: { type: "upgradeEfficiency", value: 0.25 } }
  ],

  ITEMS: [
    { id: "staleRations", name: "Stale Rations", desc: "Restore 20 sanity", rarity: 0.3, effect: { type: "restoreSanity", value: 20 } },
    { id: "calmingHerbs", name: "Calming Herbs", desc: "Halt decay for 15s", rarity: 0.2, effect: { type: "haltDecay", duration: 15 } },
    { id: "flickeringTorch", name: "Flickering Torch", desc: "Reduce events for 20s", rarity: 0.2, effect: { type: "reduceEvents", duration: 20 } },
    { id: "adrenalineShot", name: "Adrenaline Shot", desc: "2x steps for 10s", rarity: 0.15, effect: { type: "doubleSteps", duration: 10 } },
    { id: "oldMap", name: "Old Map", desc: "Skip next encounter", rarity: 0.1, effect: { type: "skipEncounter", value: 1 } },
    { id: "wardingCharm", name: "Warding Charm", desc: "Sanity immunity 20s", rarity: 0.08, effect: { type: "sanityImmunity", duration: 20 } },
    { id: "mirrorShard", name: "Mirror Shard", desc: "Restore 40 sanity + hallucinate", rarity: 0.05, effect: { type: "mirrorRestore", value: 40 } },
    { id: "voidLantern", name: "Void Lantern", desc: "3x all upgrades for 15s", rarity: 0.03, effect: { type: "upgradeBoost", duration: 15 } }
  ],

  ENCOUNTERS: {
    stealth: { name: "Stealth Zone", duration: 8, maxClickRate: 2, failSanityLoss: 15, failDistanceLoss: 100 },
    bridge: { name: "Crumbling Bridge", duration: 5, requiredClicks: 15, failSanityLoss: 20, failDistanceLoss: 200 },
    doppelganger: { name: "Doppelganger", duration: 10, patterns: 3, failSanityLoss: 25, failDistanceLoss: 150 },
    horde: { name: "Horde Chase", duration: 6, requiredClickRate: 4, failSanityLoss: 30, failDistanceLoss: 300 },
    reversed: { name: "Reversed Controls", duration: 8, failSanityLoss: 10, failDistanceLoss: 50 }
  },

  ACHIEVEMENTS: [
    { id: "firstSteps", name: "First Steps", desc: "Take 100 steps", check: (s) => s.totalSteps >= 100 },
    { id: "marathon", name: "Marathon", desc: "Take 10,000 steps", check: (s) => s.totalSteps >= 10000 },
    { id: "ultramarathon", name: "Ultramarathon", desc: "Take 100,000 steps", check: (s) => s.totalSteps >= 100000 },
    { id: "zone2", name: "Into Whispers", desc: "Reach The Whispering Path", check: (s) => s.currentZone >= 1 },
    { id: "zone4", name: "Hollow Ground", desc: "Reach The Hollow", check: (s) => s.currentZone >= 3 },
    { id: "zone6", name: "Bleeding Through", desc: "Reach The Bleeding Dark", check: (s) => s.currentZone >= 5 },
    { id: "zone8", name: "Beyond The Maw", desc: "Reach ???", check: (s) => s.currentZone >= 7 },
    { id: "firstPrestige", name: "Echo", desc: "Prestige for the first time", check: (s) => s.prestigeCount >= 1 },
    { id: "prestige5", name: "Resonance", desc: "Prestige 5 times", check: (s) => s.prestigeCount >= 5 },
    { id: "surviveLow", name: "On The Edge", desc: "Survive below 10 sanity for 30s", check: (s) => s.lowSanityTime >= 30 },
    { id: "stealthMaster", name: "Stealth Master", desc: "Complete 10 stealth encounters", check: (s) => s.stealthCompleted >= 10 },
    { id: "bridgeRunner", name: "Bridge Runner", desc: "Complete 10 bridge encounters", check: (s) => s.bridgeCompleted >= 10 },
    { id: "clickFrenzy", name: "Click Frenzy", desc: "Reach 10 clicks/sec", check: (s) => s.maxClickRate >= 10 },
    { id: "hoarder", name: "Hoarder", desc: "Use 50 items", check: (s) => s.itemsUsed >= 50 },
    { id: "upgradeAll", name: "Fully Equipped", desc: "Max out 5 upgrades", check: (s) => s.maxedUpgrades >= 5 }
  ]
};
